const Vehicle = require('../models/Vehicle');
const { assertRecordAccess } = require('../middleware/auth.middleware');
const { logAudit } = require('../services/audit.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listVehicles = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.user.role === 'supplier') {
    filter.supplierId = req.user.supplierId;
  } else if (req.query.supplierId) {
    filter.supplierId = req.query.supplierId;
  }

  const vehicles = await Vehicle.find(filter)
    .populate('supplierId', 'companyName')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: vehicles });
});

const createVehicle = asyncHandler(async (req, res) => {
  if (!req.user.supplierId) {
    throw new ApiError(400, 'No supplier profile linked to this account.');
  }

  const vehicle = await Vehicle.create({
    ...req.body,
    supplierId: req.user.supplierId,
  });

  await logAudit({
    user: req.user,
    action: 'VEHICLE_CREATED',
    entityType: 'Vehicle',
    entityId: vehicle._id,
    summary: `Registered tanker vehicle ${vehicle.registrationNumber} (${vehicle.capacityLitres} L)`,
  });

  res.status(201).json({
    success: true,
    message: 'Vehicle added successfully.',
    data: vehicle,
  });
});

const updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  assertRecordAccess(req.user, vehicle);

  Object.assign(vehicle, req.body);
  await vehicle.save();

  await logAudit({
    user: req.user,
    action: 'VEHICLE_UPDATED',
    entityType: 'Vehicle',
    entityId: vehicle._id,
    summary: `Updated tanker vehicle ${vehicle.registrationNumber}`,
  });

  res.json({ success: true, message: 'Vehicle updated.', data: vehicle });
});

const deleteVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  assertRecordAccess(req.user, vehicle);

  vehicle.isActive = false;
  await vehicle.save();

  res.json({ success: true, message: 'Vehicle deactivated.' });
});

module.exports = { listVehicles, createVehicle, updateVehicle, deleteVehicle };
