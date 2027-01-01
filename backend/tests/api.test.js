const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const Order = require('../src/models/Order');
const Delivery = require('../src/models/Delivery');
const Dispute = require('../src/models/Dispute');

describe('DropProof Critical API Workflows (with MongoDB persistence)', () => {
  let apartmentToken;
  let supplierToken;
  let supplierId;
  let tankId;
  let vehicleId;
  let orderId;
  let deliveryId;
  let disputeId;

  beforeAll(async () => {
    await connectDB(env.mongoTestUri);
    await mongoose.connection.dropDatabase();
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDB();
  });

  test('1. Successful registration for apartment_admin and supplier', async () => {
    const aptRes = await request(app).post('/api/auth/register').send({
      name: 'Test Apt Manager',
      email: 'apt.test@dropproof.local',
      password: 'Password123',
      phone: '9876543210',
      role: 'apartment_admin',
      organizationName: 'Test Skyline Residency',
      city: 'Bengaluru',
    });

    expect(aptRes.statusCode).toBe(201);
    expect(aptRes.body.success).toBe(true);
    expect(aptRes.body.data.token).toBeDefined();
    expect(aptRes.body.data.user.passwordHash).toBeUndefined();
    apartmentToken = aptRes.body.data.token;

    const supRes = await request(app).post('/api/auth/register').send({
      name: 'Test Supplier Owner',
      email: 'sup.test@dropproof.local',
      password: 'Password123',
      phone: '9988776655',
      role: 'supplier',
      organizationName: 'Test Aqua Tankers',
      city: 'Bengaluru',
    });

    expect(supRes.statusCode).toBe(201);
    expect(supRes.body.data.user.supplierId).toBeDefined();
    supplierToken = supRes.body.data.token;
    supplierId = supRes.body.data.user.supplierId;
  });

  test('2. Rejects invalid login credentials with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'apt.test@dropproof.local',
      password: 'WrongPassword1',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('3. Blocks protected API access without token (401)', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.statusCode).toBe(401);
  });

  test('4. Blocks unauthorized role access (403)', async () => {
    // Supplier cannot access admin overview or create tanks
    const adminRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${supplierToken}`);
    expect(adminRes.statusCode).toBe(403);

    const tankRes = await request(app)
      .post('/api/tanks')
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({
        name: 'Forbidden Tank',
        shape: 'rectangular',
        lengthMeters: 4,
        widthMeters: 3,
        maxHeightMeters: 2,
      });
    expect(tankRes.statusCode).toBe(403);
  });

  test('5. Validates tank dimensions & configures a tank, then supplier adds vehicle', async () => {
    const badTank = await request(app)
      .post('/api/tanks')
      .set('Authorization', `Bearer ${apartmentToken}`)
      .send({
        name: 'Bad Tank',
        shape: 'rectangular',
        lengthMeters: -2,
        widthMeters: 3,
        maxHeightMeters: 2.5,
      });
    expect(badTank.statusCode).toBe(400);

    const goodTank = await request(app)
      .post('/api/tanks')
      .set('Authorization', `Bearer ${apartmentToken}`)
      .send({
        name: 'Block A Sump',
        shape: 'rectangular',
        lengthMeters: 5,
        widthMeters: 4,
        maxHeightMeters: 3,
        tolerancePercent: 5,
      });
    expect(goodTank.statusCode).toBe(201);
    expect(goodTank.body.data.capacityLitres).toBe(60000);
    tankId = goodTank.body.data._id;

    const vehRes = await request(app)
      .post('/api/vehicles')
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({
        registrationNumber: 'ka-01-test-99',
        capacityLitres: 12000,
        driverName: 'Test Driver',
        driverPhone: '9000090000',
        vehicleType: 'jumbo_tanker',
      });
    expect(vehRes.statusCode).toBe(201);
    expect(vehRes.body.data.registrationNumber).toBe('KA-01-TEST-99');
    vehicleId = vehRes.body.data._id;
  });

  test('6. Apartment creates a water order (persisted in MongoDB)', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${apartmentToken}`)
      .send({
        supplierId,
        tankId,
        orderedLitres: 12000,
        scheduledFor: new Date(Date.now() + 3600 * 1000).toISOString(),
        notes: 'Use Gate 1',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.status).toBe('pending');
    orderId = res.body.data._id;

    const stored = await Order.findById(orderId);
    expect(stored).not.toBeNull();
    expect(stored.orderedLitres).toBe(12000);
  });

  test('7. Supplier accepts order & delivery is scheduled', async () => {
    const res = await request(app)
      .post(`/api/orders/${orderId}/accept`)
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({
        vehicleId,
        supplierDeclaredLitres: 12000,
        supplierNotes: 'Tanker dispatched cleanly.',
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.order.status).toBe('accepted');
    expect(res.body.data.delivery._id).toBeDefined();
    deliveryId = res.body.data.delivery._id;
  });

  test('8. Generates and verifies delivery OTP, then records before/after readings & detects discrepancy', async () => {
    // Generate OTP as apartment admin
    const otpGen = await request(app)
      .post(`/api/deliveries/${deliveryId}/otp/generate`)
      .set('Authorization', `Bearer ${apartmentToken}`);
    expect(otpGen.statusCode).toBe(200);
    expect(otpGen.body.data.otp).toMatch(/^\d{6}$/);

    // Verify with wrong OTP fails
    const badOtp = await request(app)
      .post(`/api/deliveries/${deliveryId}/otp/verify`)
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({ otp: '000000' });
    expect(badOtp.statusCode).toBe(400);

    // Verify with valid OTP succeeds
    const goodOtp = await request(app)
      .post(`/api/deliveries/${deliveryId}/otp/verify`)
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({ otp: otpGen.body.data.otp });
    expect(goodOtp.statusCode).toBe(200);
    expect(goodOtp.body.data.otpVerified).toBe(true);

    // Before reading: 0.80 m
    const beforeRes = await request(app)
      .post(`/api/deliveries/${deliveryId}/readings/before`)
      .set('Authorization', `Bearer ${apartmentToken}`)
      .send({ depthMeters: 0.8, readingMethod: 'dipstick' });
    expect(beforeRes.statusCode).toBe(201);

    // Invalid after reading (< before) rejected
    const badAfter = await request(app)
      .post(`/api/deliveries/${deliveryId}/readings/after`)
      .set('Authorization', `Bearer ${apartmentToken}`)
      .send({ depthMeters: 0.5, readingMethod: 'dipstick' });
    expect(badAfter.statusCode).toBe(400);

    // Valid after reading: 1.31 m => Δ0.51 m => 5 * 4 * 0.51 * 1000 = 10,200 L (15% shortage)
    const afterRes = await request(app)
      .post(`/api/deliveries/${deliveryId}/readings/after`)
      .set('Authorization', `Bearer ${apartmentToken}`)
      .send({ depthMeters: 1.31, readingMethod: 'dipstick' });

    expect(afterRes.statusCode).toBe(201);
    expect(afterRes.body.data.evaluation.estimatedLitres).toBe(10200);
    expect(afterRes.body.data.evaluation.shortageLitres).toBe(1800);
    expect(afterRes.body.data.evaluation.discrepancyPercent).toBe(15);
    expect(afterRes.body.data.evaluation.isDiscrepant).toBe(true);

    // Confirm MongoDB persistence
    const savedDelivery = await Delivery.findById(deliveryId);
    expect(savedDelivery.estimatedReceivedLitres).toBe(10200);
    expect(savedDelivery.measurementSummary.isDiscrepant).toBe(true);
  });

  test('9. Apartment creates a dispute and supplier responds', async () => {
    const createRes = await request(app)
      .post('/api/disputes')
      .set('Authorization', `Bearer ${apartmentToken}`)
      .send({
        deliveryId,
        category: 'short_delivery',
        title: 'Shortage of 1,800 L estimated in Block A sump',
        description: 'Manual dipstick depth moved from 0.80 m to 1.31 m instead of expected 1.40 m.',
        requestedResolution: 'credit_note',
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.data.status).toBe('open');
    expect(createRes.body.data.claimedShortageLitres).toBe(1800);
    disputeId = createRes.body.data._id;

    const respondRes = await request(app)
      .post(`/api/disputes/${disputeId}/respond`)
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({
        message: 'We reviewed the trip log and will issue a credit note for the difference.',
        proposedAction: 'offer_credit',
        offeredLitres: 1500,
      });

    expect(respondRes.statusCode).toBe(200);
    expect(respondRes.body.data.status).toBe('supplier_responded');

    const storedDispute = await Dispute.findById(disputeId);
    expect(storedDispute.supplierResponses).toHaveLength(1);
    expect(storedDispute.supplierResponses[0].offeredLitres).toBe(1500);
  });

  test('10. Organization isolation: another apartment cannot read this delivery', async () => {
    const otherApt = await request(app).post('/api/auth/register').send({
      name: 'Other Apt',
      email: 'other.apt@dropproof.local',
      password: 'Password123',
      role: 'apartment_admin',
      organizationName: 'Unrelated Towers',
      city: 'Bengaluru',
    });
    const otherToken = otherApt.body.data.token;

    const forbidden = await request(app)
      .get(`/api/deliveries/${deliveryId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(forbidden.statusCode).toBe(403);
  });
});
