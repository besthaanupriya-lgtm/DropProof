const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const ESTIMATION_DISCLAIMER =
  'Estimated volume derived from manual depth readings. Not a certified physical measurement.';

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function assertPositiveFinite(value, label) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new ApiError(400, `${label} must be a positive number greater than 0.`);
  }
  return num;
}

function assertNonNegativeFinite(value, label) {
  if (value === null || value === undefined || value === '') {
    throw new ApiError(400, `${label} is required.`);
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new ApiError(400, `${label} must be a non-negative number.`);
  }
  return num;
}

/**
 * Computes the cross-sectional area of a tank in square meters.
 */
function calculateBaseAreaSqM(tank) {
  if (!tank || typeof tank !== 'object') {
    throw new ApiError(400, 'Tank configuration is required.');
  }

  if (tank.shape === 'rectangular') {
    const length = assertPositiveFinite(tank.lengthMeters, 'Tank length (meters)');
    const width = assertPositiveFinite(tank.widthMeters, 'Tank width (meters)');
    return {
      areaSqM: length * width,
      formulaLabel: `${length} × ${width} × Δh × 1000`,
      dimensions: { lengthMeters: length, widthMeters: width },
    };
  }

  if (tank.shape === 'cylindrical') {
    const radius = assertPositiveFinite(tank.radiusMeters, 'Tank radius (meters)');
    return {
      areaSqM: Math.PI * radius * radius,
      formulaLabel: `π × ${radius}² × Δh × 1000`,
      dimensions: { radiusMeters: radius },
    };
  }

  throw new ApiError(400, `Unsupported tank shape "${tank.shape}". Use "rectangular" or "cylindrical".`);
}

/**
 * Calculates full tank capacity in litres.
 */
function calculateTankCapacityLitres(tank) {
  const { areaSqM } = calculateBaseAreaSqM(tank);
  const maxHeight = assertPositiveFinite(tank.maxHeightMeters, 'Tank max height (meters)');
  return round2(areaSqM * maxHeight * 1000);
}

/**
 * Calculates the estimated water volume currently in a tank for a given depth.
 */
function calculateVolumeAtDepthLitres(tank, depthMeters) {
  const { areaSqM } = calculateBaseAreaSqM(tank);
  const depth = assertNonNegativeFinite(depthMeters, 'Water depth (meters)');

  if (tank.maxHeightMeters !== undefined && tank.maxHeightMeters !== null) {
    const maxHeight = assertPositiveFinite(tank.maxHeightMeters, 'Tank max height (meters)');
    if (depth > maxHeight) {
      throw new ApiError(
        400,
        `Water depth (${depth} m) exceeds the configured maximum tank height (${maxHeight} m).`
      );
    }
  }

  return round2(areaSqM * depth * 1000);
}

/**
 * Calculates estimated water received between before and after manual depth readings.
 *
 * Rectangular: Length × Width × Change in water depth × 1000
 * Cylindrical: π × Radius × Radius × Change in water depth × 1000
 */
function calculateEstimatedWaterLitres(tank, beforeDepthMeters, afterDepthMeters) {
  const { areaSqM, formulaLabel, dimensions } = calculateBaseAreaSqM(tank);
  const beforeDepth = assertNonNegativeFinite(beforeDepthMeters, 'Before-delivery depth (meters)');
  const afterDepth = assertNonNegativeFinite(afterDepthMeters, 'After-delivery depth (meters)');

  if (tank.maxHeightMeters !== undefined && tank.maxHeightMeters !== null) {
    const maxHeight = assertPositiveFinite(tank.maxHeightMeters, 'Tank max height (meters)');
    if (beforeDepth > maxHeight) {
      throw new ApiError(
        400,
        `Before-delivery depth (${beforeDepth} m) exceeds tank max height (${maxHeight} m).`
      );
    }
    if (afterDepth > maxHeight) {
      throw new ApiError(
        400,
        `After-delivery depth (${afterDepth} m) exceeds tank max height (${maxHeight} m).`
      );
    }
  }

  const depthChange = afterDepth - beforeDepth;
  if (depthChange < 0) {
    throw new ApiError(
      400,
      `After-delivery depth (${afterDepth} m) cannot be lower than before-delivery depth (${beforeDepth} m).`
    );
  }

  const estimatedLitres = round2(areaSqM * depthChange * 1000);
  const beforeVolumeLitres = round2(areaSqM * beforeDepth * 1000);
  const afterVolumeLitres = round2(areaSqM * afterDepth * 1000);

  return {
    tankShape: tank.shape,
    dimensions,
    beforeDepthMeters: round2(beforeDepth),
    afterDepthMeters: round2(afterDepth),
    depthChangeMeters: round2(depthChange),
    beforeVolumeLitres,
    afterVolumeLitres,
    estimatedLitres,
    formulaUsed: formulaLabel,
    disclaimer: ESTIMATION_DISCLAIMER,
  };
}

/**
 * Compares supplier-declared quantity against estimated received quantity.
 * Positive discrepancyPercent indicates a shortage; negative indicates a surplus.
 */
function calculateDiscrepancy(
  supplierDeclaredLitres,
  estimatedReceivedLitres,
  tolerancePercent = env.defaultTolerancePercent
) {
  const declared = assertPositiveFinite(supplierDeclaredLitres, 'Supplier-declared litres');
  const estimated = assertNonNegativeFinite(estimatedReceivedLitres, 'Estimated received litres');
  const tolerance = assertPositiveFinite(tolerancePercent, 'Tolerance percentage');

  const varianceLitres = round2(estimated - declared);
  const shortageLitres = round2(Math.max(0, declared - estimated));
  const discrepancyPercent = round2(((declared - estimated) / declared) * 100);
  const absolutePercent = Math.abs(discrepancyPercent);

  let discrepancyLevel = 'none';
  if (discrepancyPercent > 10) {
    discrepancyLevel = 'critical';
  } else if (discrepancyPercent > tolerance) {
    discrepancyLevel = 'major';
  } else if (discrepancyPercent > 2) {
    discrepancyLevel = 'minor';
  }

  // Flag as discrepant when shortage exceeds configured tolerance
  const isDiscrepant = discrepancyPercent > tolerance;

  return {
    supplierDeclaredLitres: round2(declared),
    estimatedReceivedLitres: round2(estimated),
    varianceLitres,
    shortageLitres,
    discrepancyPercent,
    absoluteDiscrepancyPercent: round2(absolutePercent),
    tolerancePercent: round2(tolerance),
    discrepancyLevel,
    isDiscrepant,
    disclaimer: ESTIMATION_DISCLAIMER,
  };
}

/**
 * Full delivery evaluation combining tank volume calculation and discrepancy detection.
 */
function evaluateDeliveryMeasurement({
  tank,
  beforeDepthMeters,
  afterDepthMeters,
  supplierDeclaredLitres,
  tolerancePercent,
}) {
  const effectiveTolerance =
    tolerancePercent ?? tank?.tolerancePercent ?? env.defaultTolerancePercent;
  const volumeResult = calculateEstimatedWaterLitres(tank, beforeDepthMeters, afterDepthMeters);
  const discrepancyResult = calculateDiscrepancy(
    supplierDeclaredLitres,
    volumeResult.estimatedLitres,
    effectiveTolerance
  );

  return {
    ...volumeResult,
    ...discrepancyResult,
  };
}

module.exports = {
  ESTIMATION_DISCLAIMER,
  round2,
  calculateTankCapacityLitres,
  calculateVolumeAtDepthLitres,
  calculateEstimatedWaterLitres,
  calculateDiscrepancy,
  evaluateDeliveryMeasurement,
};
