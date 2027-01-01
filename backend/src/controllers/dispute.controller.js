const crypto = require('crypto');
const Dispute = require('../models/Dispute');
const Delivery = require('../models/Delivery');
const Evidence = require('../models/Evidence');
const { assertRecordAccess } = require('../middleware/auth.middleware');
const { logAudit } = require('../services/audit.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function makeDisputeCode() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `DSP-${datePart}-${rand}`;
}

const listDisputes = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'apartment_admin') {
    filter.organizationId = req.user.organizationId;
  } else if (req.user.role === 'supplier') {
    filter.supplierId = req.user.supplierId;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const disputes = await Dispute.find(filter)
    .populate('deliveryId', 'deliveryCode orderedLitres supplierDeclaredLitres estimatedReceivedLitres acceptedLitres measurementSummary')
    .populate('organizationId', 'name city')
    .populate('supplierId', 'companyName contactPhone')
    .populate('raisedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: disputes });
});

const getDisputeById = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id)
    .populate({
      path: 'deliveryId',
      populate: [
        { path: 'tankId', select: 'name shape capacityLitres lengthMeters widthMeters radiusMeters maxHeightMeters' },
        { path: 'orderId', select: 'orderCode scheduledFor estimatedAmount' },
      ],
    })
    .populate('organizationId', 'name city address')
    .populate('supplierId', 'companyName city contactPhone contactEmail')
    .populate('raisedBy', 'name email role')
    .populate('resolvedBy', 'name email role')
    .populate('supplierResponses.respondedBy', 'name email role')
    .lean();

  assertRecordAccess(req.user, dispute);

  const evidence = await Evidence.find({
    $or: [{ disputeId: dispute._id }, { deliveryId: dispute.deliveryId?._id }],
  })
    .populate('uploadedBy', 'name role')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: { dispute, evidence } });
});

const createDispute = asyncHandler(async (req, res) => {
  const { deliveryId, category, title, description, claimedShortageLitres, requestedResolution } = req.body;

  const delivery = await Delivery.findById(deliveryId);
  assertRecordAccess(req.user, delivery);

  const existingOpen = await Dispute.findOne({
    deliveryId: delivery._id,
    status: { $in: ['open', 'supplier_responded', 'under_review'] },
  });
  if (existingOpen) {
    throw new ApiError(409, `An active dispute (${existingOpen.disputeCode}) already exists for this delivery.`);
  }

  const autoShortage =
    delivery.estimatedReceivedLitres !== null
      ? Math.max(0, Math.round((delivery.supplierDeclaredLitres - delivery.estimatedReceivedLitres) * 100) / 100)
      : 0;

  const dispute = await Dispute.create({
    disputeCode: makeDisputeCode(),
    deliveryId: delivery._id,
    orderId: delivery.orderId,
    organizationId: delivery.organizationId,
    supplierId: delivery.supplierId,
    raisedBy: req.user._id,
    category,
    title,
    description,
    claimedShortageLitres: claimedShortageLitres ?? autoShortage,
    supplierDeclaredLitres: delivery.supplierDeclaredLitres,
    estimatedReceivedLitres: delivery.estimatedReceivedLitres || 0,
    requestedResolution,
    status: 'open',
  });

  delivery.status = 'disputed';
  await delivery.save();

  await logAudit({
    user: req.user,
    action: 'DISPUTE_CREATED',
    entityType: 'Dispute',
    entityId: dispute._id,
    supplierId: delivery.supplierId,
    summary: `Raised dispute ${dispute.disputeCode} on delivery ${delivery.deliveryCode}`,
  });

  res.status(201).json({
    success: true,
    message: 'Dispute created and shared with the supplier.',
    data: dispute,
  });
});

const respondToDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id);
  assertRecordAccess(req.user, dispute);

  if (['resolved', 'rejected'].includes(dispute.status)) {
    throw new ApiError(400, `Cannot respond to a dispute that is already ${dispute.status}.`);
  }

  dispute.supplierResponses.push({
    respondedBy: req.user._id,
    message: req.body.message,
    proposedAction: req.body.proposedAction,
    offeredLitres: req.body.offeredLitres ?? null,
    respondedAt: new Date(),
  });
  dispute.status = 'supplier_responded';
  await dispute.save();

  await logAudit({
    user: req.user,
    action: 'DISPUTE_RESPONDED',
    entityType: 'Dispute',
    entityId: dispute._id,
    organizationId: dispute.organizationId,
    summary: `Supplier responded to dispute ${dispute.disputeCode} (${req.body.proposedAction})`,
  });

  res.json({
    success: true,
    message: 'Response submitted successfully.',
    data: dispute,
  });
});

const resolveDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) throw new ApiError(404, 'Dispute not found.');

  // Only platform admin or the owning apartment admin can close a dispute
  if (req.user.role === 'apartment_admin') {
    assertRecordAccess(req.user, dispute);
  } else if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Only an apartment admin or platform admin can resolve disputes.');
  }

  dispute.status = req.body.status;
  dispute.resolutionSummary = req.body.resolutionSummary;
  if (['resolved', 'rejected'].includes(req.body.status)) {
    dispute.resolvedBy = req.user._id;
    dispute.resolvedAt = new Date();
  }
  await dispute.save();

  if (['resolved', 'rejected'].includes(req.body.status)) {
    const update = { status: 'completed' };
    if (req.body.adjustedAcceptedLitres !== undefined) {
      update.acceptedLitres = req.body.adjustedAcceptedLitres;
    }
    await Delivery.findByIdAndUpdate(dispute.deliveryId, update);
  }

  await logAudit({
    user: req.user,
    action: 'DISPUTE_STATUS_UPDATED',
    entityType: 'Dispute',
    entityId: dispute._id,
    organizationId: dispute.organizationId,
    supplierId: dispute.supplierId,
    summary: `Dispute ${dispute.disputeCode} marked as ${req.body.status}`,
  });

  res.json({
    success: true,
    message: `Dispute marked as ${req.body.status.replace('_', ' ')}.`,
    data: dispute,
  });
});

module.exports = {
  listDisputes,
  getDisputeById,
  createDispute,
  respondToDispute,
  resolveDispute,
};
