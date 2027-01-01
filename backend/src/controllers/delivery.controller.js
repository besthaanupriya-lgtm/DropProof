const fs = require('fs');
const path = require('path');
const Delivery = require('../models/Delivery');
const Order = require('../models/Order');
const Tank = require('../models/Tank');
const Reading = require('../models/Reading');
const Evidence = require('../models/Evidence');
const { assertRecordAccess } = require('../middleware/auth.middleware');
const {
  calculateVolumeAtDepthLitres,
  evaluateDeliveryMeasurement,
} = require('../services/measurement.service');
const {
  generateOtpCode,
  hashOtp,
  verifyOtpHash,
  getOtpExpiryDate,
  MAX_OTP_ATTEMPTS,
} = require('../services/otp.service');
const { logAudit } = require('../services/audit.service');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listDeliveries = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'apartment_admin') {
    filter.organizationId = req.user.organizationId;
  } else if (req.user.role === 'supplier') {
    filter.supplierId = req.user.supplierId;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.discrepant === 'true') {
    filter['measurementSummary.isDiscrepant'] = true;
  }

  const deliveries = await Delivery.find(filter)
    .populate('orderId', 'orderCode scheduledFor estimatedAmount')
    .populate('organizationId', 'name city')
    .populate('supplierId', 'companyName contactPhone')
    .populate('tankId', 'name shape capacityLitres tolerancePercent')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: deliveries });
});

const getDeliveryById = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findById(req.params.id)
    .populate('orderId', 'orderCode scheduledFor pricePerThousandLitres estimatedAmount notes supplierNotes')
    .populate('organizationId', 'name city address tolerancePercent')
    .populate('supplierId', 'companyName city contactPhone contactEmail')
    .populate('tankId', 'name shape lengthMeters widthMeters radiusMeters maxHeightMeters capacityLitres tolerancePercent location')
    .populate('vehicleId', 'registrationNumber capacityLitres vehicleType driverName driverPhone')
    .lean();

  assertRecordAccess(req.user, delivery);

  const [readings, evidence] = await Promise.all([
    Reading.find({ deliveryId: delivery._id })
      .populate('recordedBy', 'name role')
      .sort({ stage: 1 })
      .lean(),
    Evidence.find({ deliveryId: delivery._id })
      .populate('uploadedBy', 'name role')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      delivery,
      readings,
      evidence,
    },
  });
});

/**
 * Generates (or regenerates) a 6-digit arrival verification OTP.
 * Only the owning apartment admin can generate and view the OTP.
 */
const generateDeliveryOtp = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findById(req.params.id);
  assertRecordAccess(req.user, delivery);

  if (delivery.otpVerified) {
    throw new ApiError(400, 'Delivery arrival has already been verified with OTP.');
  }

  const otp = generateOtpCode();
  delivery.otpHash = await hashOtp(otp);
  delivery.otpExpiresAt = getOtpExpiryDate();
  delivery.otpAttempts = 0;
  await delivery.save();

  await logAudit({
    user: req.user,
    action: 'DELIVERY_OTP_GENERATED',
    entityType: 'Delivery',
    entityId: delivery._id,
    summary: `Generated arrival verification OTP for delivery ${delivery.deliveryCode}`,
  });

  res.json({
    success: true,
    message: 'Arrival OTP generated. Share this code with the driver upon arrival at the gate.',
    data: {
      otp,
      expiresAt: delivery.otpExpiresAt,
    },
  });
});

/**
 * Verifies the 6-digit arrival OTP (hashed comparison with attempt limit & expiry).
 */
const verifyDeliveryOtp = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findById(req.params.id).select('+otpHash');
  assertRecordAccess(req.user, delivery);

  if (delivery.otpVerified) {
    return res.json({
      success: true,
      message: 'Delivery arrival is already verified.',
      data: { otpVerified: true, otpVerifiedAt: delivery.otpVerifiedAt },
    });
  }

  if (!delivery.otpHash) {
    throw new ApiError(400, 'No active OTP found. Ask the apartment admin to generate one.');
  }

  if (delivery.otpExpiresAt && delivery.otpExpiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'OTP has expired. Please generate a fresh OTP.');
  }

  if (delivery.otpAttempts >= MAX_OTP_ATTEMPTS) {
    throw new ApiError(429, 'Too many invalid OTP attempts. Please regenerate a new OTP.');
  }

  const isValid = await verifyOtpHash(req.body.otp, delivery.otpHash);
  if (!isValid) {
    delivery.otpAttempts += 1;
    await delivery.save();
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - delivery.otpAttempts);
    throw new ApiError(400, `Invalid OTP. ${remaining} attempt(s) remaining.`);
  }

  delivery.otpVerified = true;
  delivery.otpVerifiedAt = new Date();
  delivery.arrivalTime = delivery.arrivalTime || new Date();
  delivery.otpHash = null;
  if (delivery.status === 'scheduled') {
    delivery.status = 'otp_verified';
  }
  await delivery.save();

  await Order.findByIdAndUpdate(delivery.orderId, { status: 'dispatched' });

  await logAudit({
    user: req.user,
    action: 'DELIVERY_OTP_VERIFIED',
    entityType: 'Delivery',
    entityId: delivery._id,
    organizationId: delivery.organizationId,
    supplierId: delivery.supplierId,
    summary: `Arrival OTP verified for delivery ${delivery.deliveryCode}`,
  });

  res.json({
    success: true,
    message: 'Arrival OTP verified successfully. Proceed to record tank readings.',
    data: { otpVerified: true, otpVerifiedAt: delivery.otpVerifiedAt, status: delivery.status },
  });
});

/**
 * Records a BEFORE-delivery manual tank depth reading.
 */
const recordBeforeReading = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findById(req.params.id);
  assertRecordAccess(req.user, delivery);

  const tank = await Tank.findById(req.body.tankId || delivery.tankId);
  if (!tank || String(tank.organizationId) !== String(delivery.organizationId)) {
    throw new ApiError(400, 'Tank not found for this delivery organization.');
  }

  const estimatedLevelLitres = calculateVolumeAtDepthLitres(tank, req.body.depthMeters);

  const reading = await Reading.findOneAndUpdate(
    { deliveryId: delivery._id, stage: 'before' },
    {
      deliveryId: delivery._id,
      tankId: tank._id,
      organizationId: delivery.organizationId,
      recordedBy: req.user._id,
      stage: 'before',
      depthMeters: req.body.depthMeters,
      estimatedLevelLitres,
      readingMethod: req.body.readingMethod,
      notes: req.body.notes || '',
      recordedAt: new Date(),
    },
    { upsert: true, new: true, runValidators: true }
  );

  delivery.beforeReadingId = reading._id;
  delivery.measurementSummary.beforeDepthMeters = reading.depthMeters;
  if (delivery.status === 'scheduled' || delivery.status === 'otp_verified') {
    delivery.status = 'in_progress';
  }

  // If an after reading already exists, recalculate cleanly.
  if (delivery.afterReadingId) {
    const afterReading = await Reading.findById(delivery.afterReadingId);
    if (afterReading && afterReading.depthMeters >= reading.depthMeters) {
      const evaluation = evaluateDeliveryMeasurement({
        tank,
        beforeDepthMeters: reading.depthMeters,
        afterDepthMeters: afterReading.depthMeters,
        supplierDeclaredLitres: delivery.supplierDeclaredLitres,
      });
      delivery.estimatedReceivedLitres = evaluation.estimatedLitres;
      delivery.measurementSummary = {
        tankShape: evaluation.tankShape,
        beforeDepthMeters: evaluation.beforeDepthMeters,
        afterDepthMeters: evaluation.afterDepthMeters,
        depthChangeMeters: evaluation.depthChangeMeters,
        formulaUsed: evaluation.formulaUsed,
        varianceLitres: evaluation.varianceLitres,
        shortageLitres: evaluation.shortageLitres,
        discrepancyPercent: evaluation.discrepancyPercent,
        tolerancePercent: evaluation.tolerancePercent,
        discrepancyLevel: evaluation.discrepancyLevel,
        isDiscrepant: evaluation.isDiscrepant,
        disclaimer: evaluation.disclaimer,
      };
    }
  }

  await delivery.save();

  await logAudit({
    user: req.user,
    action: 'BEFORE_READING_RECORDED',
    entityType: 'Reading',
    entityId: reading._id,
    summary: `Recorded before-delivery depth ${reading.depthMeters} m for ${delivery.deliveryCode}`,
  });

  res.status(201).json({
    success: true,
    message: 'Before-delivery reading recorded.',
    data: { reading, delivery },
  });
});

/**
 * Records an AFTER-delivery reading and runs the automatic volume + discrepancy engine.
 */
const recordAfterReading = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findById(req.params.id);
  assertRecordAccess(req.user, delivery);

  const beforeReading = await Reading.findOne({ deliveryId: delivery._id, stage: 'before' });
  if (!beforeReading) {
    throw new ApiError(400, 'Please record the before-delivery reading first.');
  }

  const tank = await Tank.findById(delivery.tankId);
  if (!tank) throw new ApiError(404, 'Configured tank not found.');

  // Evaluate volume & discrepancy (throws clean 400 if after < before or > maxHeight)
  const evaluation = evaluateDeliveryMeasurement({
    tank,
    beforeDepthMeters: beforeReading.depthMeters,
    afterDepthMeters: req.body.depthMeters,
    supplierDeclaredLitres: delivery.supplierDeclaredLitres,
  });

  const reading = await Reading.findOneAndUpdate(
    { deliveryId: delivery._id, stage: 'after' },
    {
      deliveryId: delivery._id,
      tankId: tank._id,
      organizationId: delivery.organizationId,
      recordedBy: req.user._id,
      stage: 'after',
      depthMeters: req.body.depthMeters,
      estimatedLevelLitres: evaluation.afterVolumeLitres,
      readingMethod: req.body.readingMethod,
      notes: req.body.notes || '',
      recordedAt: new Date(),
    },
    { upsert: true, new: true, runValidators: true }
  );

  delivery.afterReadingId = reading._id;
  delivery.estimatedReceivedLitres = evaluation.estimatedLitres;
  delivery.measurementSummary = {
    tankShape: evaluation.tankShape,
    beforeDepthMeters: evaluation.beforeDepthMeters,
    afterDepthMeters: evaluation.afterDepthMeters,
    depthChangeMeters: evaluation.depthChangeMeters,
    formulaUsed: evaluation.formulaUsed,
    varianceLitres: evaluation.varianceLitres,
    shortageLitres: evaluation.shortageLitres,
    discrepancyPercent: evaluation.discrepancyPercent,
    tolerancePercent: evaluation.tolerancePercent,
    discrepancyLevel: evaluation.discrepancyLevel,
    isDiscrepant: evaluation.isDiscrepant,
    disclaimer: evaluation.disclaimer,
  };
  await delivery.save();

  await logAudit({
    user: req.user,
    action: 'AFTER_READING_RECORDED',
    entityType: 'Reading',
    entityId: reading._id,
    summary: `After reading ${reading.depthMeters} m recorded for ${delivery.deliveryCode}. Estimated: ${evaluation.estimatedLitres} L (${evaluation.discrepancyPercent}% discrepancy)`,
    metadata: {
      estimatedLitres: evaluation.estimatedLitres,
      supplierDeclaredLitres: delivery.supplierDeclaredLitres,
      discrepancyPercent: evaluation.discrepancyPercent,
      isDiscrepant: evaluation.isDiscrepant,
    },
  });

  res.status(201).json({
    success: true,
    message: evaluation.isDiscrepant
      ? `Discrepancy detected (${evaluation.discrepancyPercent}% shortage). You can raise a dispute with attached evidence.`
      : 'After-delivery reading recorded and volume calculated.',
    data: { reading, evaluation, delivery },
  });
});

/**
 * Records customer-accepted quantity and finalizes the delivery.
 */
const completeDelivery = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findById(req.params.id);
  assertRecordAccess(req.user, delivery);

  if (delivery.status === 'completed') {
    throw new ApiError(400, 'Delivery has already been finalized.');
  }

  if (delivery.estimatedReceivedLitres === null || delivery.estimatedReceivedLitres === undefined) {
    throw new ApiError(400, 'Please record both before and after readings before completing delivery.');
  }

  if (!delivery.beforeReadingId || !delivery.afterReadingId) {
    throw new ApiError(400, 'Both before-delivery and after-delivery readings are required before completing.');
  }

  delivery.acceptedLitres = req.body.acceptedLitres;
  delivery.notes = req.body.notes || delivery.notes;
  if (delivery.status !== 'disputed') {
    delivery.status = 'completed';
  }
  delivery.completedAt = new Date();
  await delivery.save();

  await Order.findByIdAndUpdate(delivery.orderId, { status: 'delivered' });

  await logAudit({
    user: req.user,
    action: 'DELIVERY_COMPLETED',
    entityType: 'Delivery',
    entityId: delivery._id,
    summary: `Delivery ${delivery.deliveryCode} finalized. Accepted: ${req.body.acceptedLitres} L`,
  });

  res.json({
    success: true,
    message: 'Delivery finalized and accepted quantity recorded.',
    data: delivery,
  });
});

/**
 * Uploads evidence image(s) linked to a delivery.
 */
const uploadDeliveryEvidence = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findById(req.params.id);
  assertRecordAccess(req.user, delivery);

  const files = req.files || (req.file ? [req.file] : []);
  if (!files.length) {
    throw new ApiError(400, 'Please attach at least one image file (JPEG, PNG, or WEBP).');
  }

  const allowedCategories = [
    'before_reading',
    'after_reading',
    'tanker_plate',
    'delivery_slip',
    'dispute_proof',
    'other',
  ];
  const category = allowedCategories.includes(req.body.category) ? req.body.category : 'other';
  const caption = (req.body.caption || '').toString().trim().slice(0, 240);

  const records = await Evidence.insertMany(
    files.map((file) => ({
      deliveryId: delivery._id,
      organizationId: delivery.organizationId,
      disputeId: req.body.disputeId || null,
      uploadedBy: req.user._id,
      category,
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      caption,
    }))
  );

  await logAudit({
    user: req.user,
    action: 'EVIDENCE_UPLOADED',
    entityType: 'Evidence',
    entityId: records[0]._id,
    summary: `Uploaded ${records.length} evidence image(s) for delivery ${delivery.deliveryCode}`,
  });

  res.status(201).json({
    success: true,
    message: `${records.length} evidence image(s) uploaded.`,
    data: records,
  });
});

/**
 * Serves an uploaded evidence file after verifying JWT + organization ownership.
 */
const getEvidenceFile = asyncHandler(async (req, res) => {
  const evidence = await Evidence.findById(req.params.evidenceId).lean();
  if (!evidence) throw new ApiError(404, 'Evidence file not found.');

  const delivery = await Delivery.findById(evidence.deliveryId).lean();
  assertRecordAccess(req.user, delivery);

  const safeFilename = path.basename(evidence.storedName);
  const fullPath = path.join(env.uploadDir, safeFilename);
  if (!fs.existsSync(fullPath)) {
    throw new ApiError(404, 'Stored evidence file is missing on server.');
  }

  res.setHeader('Content-Type', evidence.mimeType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(fullPath);
});

module.exports = {
  listDeliveries,
  getDeliveryById,
  generateDeliveryOtp,
  verifyDeliveryOtp,
  recordBeforeReading,
  recordAfterReading,
  completeDelivery,
  uploadDeliveryEvidence,
  getEvidenceFile,
};
