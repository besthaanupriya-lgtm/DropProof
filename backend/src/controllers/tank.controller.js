const Tank = require('../models/Tank');
const { assertRecordAccess } = require('../middleware/auth.middleware');
const {
  calculateTankCapacityLitres,
  calculateEstimatedWaterLitres,
} = require('../services/measurement.service');
const { logAudit } = require('../services/audit.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listTanks = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.user.role === 'apartment_admin') {
    filter.organizationId = req.user.organizationId;
  } else if (req.query.organizationId && req.user.role === 'admin') {
    filter.organizationId = req.query.organizationId;
  }

  const tanks = await Tank.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: tanks });
});

const getTankById = asyncHandler(async (req, res) => {
  const tank = await Tank.findById(req.params.id).lean();
  assertRecordAccess(req.user, tank);
  res.json({ success: true, data: tank });
});

const createTank = asyncHandler(async (req, res) => {
  if (!req.user.organizationId) {
    throw new ApiError(400, 'No organization linked to this account.');
  }

  const capacityLitres = calculateTankCapacityLitres(req.body);
  const tank = await Tank.create({
    ...req.body,
    lengthMeters: req.body.shape === 'rectangular' ? req.body.lengthMeters : null,
    widthMeters: req.body.shape === 'rectangular' ? req.body.widthMeters : null,
    radiusMeters: req.body.shape === 'cylindrical' ? req.body.radiusMeters : null,
    organizationId: req.user.organizationId,
    capacityLitres,
  });

  await logAudit({
    user: req.user,
    action: 'TANK_CREATED',
    entityType: 'Tank',
    entityId: tank._id,
    summary: `Configured ${tank.shape} tank "${tank.name}" (${capacityLitres} L capacity)`,
  });

  res.status(201).json({
    success: true,
    message: 'Tank configured successfully.',
    data: tank,
  });
});

const updateTank = asyncHandler(async (req, res) => {
  const tank = await Tank.findById(req.params.id);
  assertRecordAccess(req.user, tank);

  const merged = {
    shape: req.body.shape,
    lengthMeters: req.body.shape === 'rectangular' ? req.body.lengthMeters : null,
    widthMeters: req.body.shape === 'rectangular' ? req.body.widthMeters : null,
    radiusMeters: req.body.shape === 'cylindrical' ? req.body.radiusMeters : null,
    maxHeightMeters: req.body.maxHeightMeters,
  };
  const capacityLitres = calculateTankCapacityLitres(merged);

  Object.assign(tank, req.body, merged, { capacityLitres });
  await tank.save();

  await logAudit({
    user: req.user,
    action: 'TANK_UPDATED',
    entityType: 'Tank',
    entityId: tank._id,
    summary: `Updated tank "${tank.name}" (${capacityLitres} L capacity)`,
  });

  res.json({ success: true, message: 'Tank updated successfully.', data: tank });
});

const deleteTank = asyncHandler(async (req, res) => {
  const tank = await Tank.findById(req.params.id);
  assertRecordAccess(req.user, tank);

  tank.isActive = false;
  await tank.save();

  res.json({ success: true, message: 'Tank removed.' });
});

/**
 * Utility preview endpoint so the UI can show real-time backend-verified
 * volume estimates before saving readings.
 */
const previewCalculation = asyncHandler(async (req, res) => {
  const { beforeDepthMeters, afterDepthMeters } = req.body;
  const tank = await Tank.findById(req.params.id).lean();
  assertRecordAccess(req.user, tank);

  const result = calculateEstimatedWaterLitres(tank, beforeDepthMeters, afterDepthMeters);
  res.json({ success: true, data: result });
});

module.exports = {
  listTanks,
  getTankById,
  createTank,
  updateTank,
  deleteTank,
  previewCalculation,
};
