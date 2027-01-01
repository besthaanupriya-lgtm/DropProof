const crypto = require('crypto');
const Order = require('../models/Order');
const Delivery = require('../models/Delivery');
const Tank = require('../models/Tank');
const Supplier = require('../models/Supplier');
const Vehicle = require('../models/Vehicle');
const { assertRecordAccess } = require('../middleware/auth.middleware');
const { generateOtpCode, hashOtp, getOtpExpiryDate } = require('../services/otp.service');
const { logAudit } = require('../services/audit.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function makeCode(prefix) {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

const listOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'apartment_admin') {
    filter.organizationId = req.user.organizationId;
  } else if (req.user.role === 'supplier') {
    filter.supplierId = req.user.supplierId;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const orders = await Order.find(filter)
    .populate('organizationId', 'name city address')
    .populate('supplierId', 'companyName city contactPhone ratePerThousandLitres')
    .populate('tankId', 'name shape capacityLitres location')
    .populate('assignedVehicleId', 'registrationNumber capacityLitres driverName driverPhone')
    .populate('deliveryId', 'deliveryCode status otpVerified measurementSummary')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: orders });
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('organizationId', 'name city address contactPhone')
    .populate('supplierId', 'companyName city contactPhone ratePerThousandLitres')
    .populate('tankId', 'name shape capacityLitres lengthMeters widthMeters radiusMeters maxHeightMeters location')
    .populate('assignedVehicleId', 'registrationNumber capacityLitres driverName driverPhone')
    .populate('deliveryId')
    .lean();

  assertRecordAccess(req.user, order);
  res.json({ success: true, data: order });
});

const createOrder = asyncHandler(async (req, res) => {
  const { supplierId, tankId, orderedLitres, pricePerThousandLitres, scheduledFor, notes } = req.body;

  const supplier = await Supplier.findOne({ _id: supplierId, isActive: true });
  if (!supplier) throw new ApiError(404, 'Selected supplier not found or inactive.');

  const tank = await Tank.findOne({ _id: tankId, isActive: true });
  if (!tank) throw new ApiError(404, 'Selected tank not found.');
  if (String(tank.organizationId) !== String(req.user.organizationId)) {
    throw new ApiError(403, 'Selected tank does not belong to your organization.');
  }

  const scheduledDate = new Date(scheduledFor);
  if (Number.isNaN(scheduledDate.getTime())) {
    throw new ApiError(400, 'Please provide a valid scheduled delivery date and time.');
  }

  const rate = pricePerThousandLitres > 0 ? pricePerThousandLitres : supplier.ratePerThousandLitres || 0;
  const estimatedAmount = Math.round(((orderedLitres / 1000) * rate) * 100) / 100;

  const order = await Order.create({
    orderCode: makeCode('ORD'),
    organizationId: req.user.organizationId,
    createdBy: req.user._id,
    supplierId: supplier._id,
    tankId: tank._id,
    orderedLitres,
    pricePerThousandLitres: rate,
    estimatedAmount,
    scheduledFor: scheduledDate,
    notes: notes || '',
    status: 'pending',
  });

  await logAudit({
    user: req.user,
    action: 'ORDER_CREATED',
    entityType: 'Order',
    entityId: order._id,
    supplierId: supplier._id,
    summary: `Created order ${order.orderCode} for ${orderedLitres} L to ${tank.name}`,
  });

  const populated = await Order.findById(order._id)
    .populate('supplierId', 'companyName city contactPhone')
    .populate('tankId', 'name shape capacityLitres')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Water order created successfully.',
    data: populated,
  });
});

const acceptOrder = asyncHandler(async (req, res) => {
  const { vehicleId, driverName, driverPhone, supplierDeclaredLitres, supplierNotes } = req.body;

  const order = await Order.findById(req.params.id);
  assertRecordAccess(req.user, order);

  if (order.status !== 'pending') {
    throw new ApiError(400, `Cannot accept an order with status "${order.status}".`);
  }

  const vehicle = await Vehicle.findOne({ _id: vehicleId, isActive: true });
  if (!vehicle || String(vehicle.supplierId) !== String(req.user.supplierId)) {
    throw new ApiError(400, 'Selected vehicle does not belong to your fleet.');
  }

  const resolvedDriverName = driverName || vehicle.driverName;
  const resolvedDriverPhone = driverPhone || vehicle.driverPhone;

  // Generate an initial hashed OTP for the delivery; apartment can view/regenerate from their portal.
  const initialOtp = generateOtpCode();
  const otpHash = await hashOtp(initialOtp);

  const delivery = await Delivery.create({
    deliveryCode: makeCode('DLV'),
    orderId: order._id,
    organizationId: order.organizationId,
    supplierId: order.supplierId,
    vehicleId: vehicle._id,
    tankId: order.tankId,
    driverName: resolvedDriverName,
    driverPhone: resolvedDriverPhone,
    vehicleRegistration: vehicle.registrationNumber,
    orderedLitres: order.orderedLitres,
    supplierDeclaredLitres,
    otpHash,
    otpExpiresAt: getOtpExpiryDate(),
    status: 'scheduled',
  });

  order.status = 'accepted';
  order.assignedVehicleId = vehicle._id;
  order.driverName = resolvedDriverName;
  order.driverPhone = resolvedDriverPhone;
  order.supplierDeclaredLitres = supplierDeclaredLitres;
  order.supplierNotes = supplierNotes || '';
  order.acceptedAt = new Date();
  order.deliveryId = delivery._id;
  await order.save();

  await logAudit({
    user: req.user,
    action: 'ORDER_ACCEPTED',
    entityType: 'Order',
    entityId: order._id,
    organizationId: order.organizationId,
    summary: `Supplier accepted ${order.orderCode} with vehicle ${vehicle.registrationNumber} (declared ${supplierDeclaredLitres} L)`,
  });

  // Never leak the OTP to the supplier response.
  res.json({
    success: true,
    message: 'Order accepted and delivery scheduled. The apartment admin can share the arrival OTP on arrival.',
    data: {
      order,
      delivery: {
        _id: delivery._id,
        deliveryCode: delivery.deliveryCode,
        status: delivery.status,
        vehicleRegistration: delivery.vehicleRegistration,
        driverName: delivery.driverName,
        supplierDeclaredLitres: delivery.supplierDeclaredLitres,
      },
    },
  });
});

const rejectOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  assertRecordAccess(req.user, order);

  if (order.status !== 'pending') {
    throw new ApiError(400, `Cannot reject an order with status "${order.status}".`);
  }

  order.status = 'rejected';
  order.rejectionReason = req.body.reason;
  await order.save();

  await logAudit({
    user: req.user,
    action: 'ORDER_REJECTED',
    entityType: 'Order',
    entityId: order._id,
    organizationId: order.organizationId,
    summary: `Supplier rejected ${order.orderCode}: ${req.body.reason}`,
  });

  res.json({ success: true, message: 'Order rejected.', data: order });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  assertRecordAccess(req.user, order);

  if (!['pending', 'accepted'].includes(order.status)) {
    throw new ApiError(400, `Cannot cancel an order with status "${order.status}".`);
  }

  order.status = 'cancelled';
  await order.save();

  await logAudit({
    user: req.user,
    action: 'ORDER_CANCELLED',
    entityType: 'Order',
    entityId: order._id,
    summary: `Order ${order.orderCode} cancelled`,
  });

  res.json({ success: true, message: 'Order cancelled.', data: order });
});

module.exports = {
  listOrders,
  getOrderById,
  createOrder,
  acceptOrder,
  rejectOrder,
  cancelOrder,
};
