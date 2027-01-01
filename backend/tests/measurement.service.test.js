const {
  calculateTankCapacityLitres,
  calculateVolumeAtDepthLitres,
  calculateEstimatedWaterLitres,
  calculateDiscrepancy,
  evaluateDeliveryMeasurement,
} = require('../src/services/measurement.service');

describe('Water Measurement & Discrepancy Service', () => {
  const rectTank = {
    shape: 'rectangular',
    lengthMeters: 5,
    widthMeters: 4,
    maxHeightMeters: 3,
    tolerancePercent: 5,
  };

  const cylTank = {
    shape: 'cylindrical',
    radiusMeters: 2,
    maxHeightMeters: 3.5,
    tolerancePercent: 5,
  };

  test('calculates rectangular tank capacity accurately', () => {
    expect(calculateTankCapacityLitres(rectTank)).toBe(60000);
  });

  test('calculates cylindrical tank capacity accurately', () => {
    const expected = Math.round(Math.PI * 2 * 2 * 3.5 * 1000 * 100) / 100;
    expect(calculateTankCapacityLitres(cylTank)).toBe(expected);
  });

  test('calculates estimated litres for rectangular tank (L × W × Δh × 1000)', () => {
    const result = calculateEstimatedWaterLitres(rectTank, 0.8, 1.4);
    expect(result.depthChangeMeters).toBe(0.6);
    expect(result.estimatedLitres).toBe(12000);
    expect(result.disclaimer).toMatch(/not a certified physical measurement/i);
  });

  test('calculates estimated litres for cylindrical tank (π × r² × Δh × 1000)', () => {
    const result = calculateEstimatedWaterLitres(cylTank, 1.0, 1.5);
    const expected = Math.round(Math.PI * 4 * 0.5 * 1000 * 100) / 100;
    expect(result.depthChangeMeters).toBe(0.5);
    expect(result.estimatedLitres).toBe(expected);
  });

  test('handles zero depth change safely', () => {
    const result = calculateEstimatedWaterLitres(rectTank, 1.2, 1.2);
    expect(result.depthChangeMeters).toBe(0);
    expect(result.estimatedLitres).toBe(0);
  });

  test('rejects invalid dimensions (zero or negative)', () => {
    expect(() =>
      calculateTankCapacityLitres({ shape: 'rectangular', lengthMeters: 0, widthMeters: 4, maxHeightMeters: 3 })
    ).toThrow(/positive/i);

    expect(() =>
      calculateTankCapacityLitres({ shape: 'cylindrical', radiusMeters: -2, maxHeightMeters: 3 })
    ).toThrow(/positive/i);

    expect(() => calculateTankCapacityLitres({ shape: 'hexagonal', maxHeightMeters: 3 })).toThrow(
      /unsupported tank shape/i
    );
  });

  test('rejects negative readings and after-depth lower than before-depth', () => {
    expect(() => calculateVolumeAtDepthLitres(rectTank, -0.5)).toThrow(/non-negative/i);
    expect(() => calculateEstimatedWaterLitres(rectTank, 1.5, 1.0)).toThrow(/cannot be lower/i);
  });

  test('rejects readings exceeding tank max height', () => {
    expect(() => calculateEstimatedWaterLitres(rectTank, 0.5, 3.2)).toThrow(/exceeds/i);
  });

  test('rejects zero supplier declared litres in discrepancy calculation', () => {
    expect(() => calculateDiscrepancy(0, 10000)).toThrow(/positive/i);
  });

  test('detects no discrepancy when delivery is within tolerance', () => {
    const result = calculateDiscrepancy(12000, 11800, 5);
    expect(result.shortageLitres).toBe(200);
    expect(result.discrepancyPercent).toBe(1.67);
    expect(result.discrepancyLevel).toBe('none');
    expect(result.isDiscrepant).toBe(false);
  });

  test('detects minor discrepancy (2% < d <= 5%) without flagging major shortage', () => {
    const result = calculateDiscrepancy(12000, 11520, 5);
    expect(result.discrepancyPercent).toBe(4);
    expect(result.discrepancyLevel).toBe('minor');
    expect(result.isDiscrepant).toBe(false);
  });

  test('detects major and critical discrepancy above tolerance threshold', () => {
    const major = calculateDiscrepancy(12000, 11100, 5); // 7.5%
    expect(major.discrepancyLevel).toBe('major');
    expect(major.isDiscrepant).toBe(true);

    const critical = calculateDiscrepancy(12000, 10200, 5); // 15%
    expect(critical.shortageLitres).toBe(1800);
    expect(critical.discrepancyPercent).toBe(15);
    expect(critical.discrepancyLevel).toBe('critical');
    expect(critical.isDiscrepant).toBe(true);
  });

  test('handles surplus delivery gracefully with negative discrepancy percent', () => {
    const result = calculateDiscrepancy(10000, 10400, 5);
    expect(result.shortageLitres).toBe(0);
    expect(result.varianceLitres).toBe(400);
    expect(result.discrepancyPercent).toBe(-4);
    expect(result.isDiscrepant).toBe(false);
  });

  test('evaluateDeliveryMeasurement combines volume and discrepancy logic', () => {
    const res = evaluateDeliveryMeasurement({
      tank: rectTank,
      beforeDepthMeters: 0.8,
      afterDepthMeters: 1.31,
      supplierDeclaredLitres: 12000,
    });
    expect(res.estimatedLitres).toBe(10200);
    expect(res.shortageLitres).toBe(1800);
    expect(res.discrepancyPercent).toBe(15);
    expect(res.isDiscrepant).toBe(true);
  });
});
