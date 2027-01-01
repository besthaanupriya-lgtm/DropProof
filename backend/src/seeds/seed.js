/* eslint-disable no-console */
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Organization = require('../models/Organization');
const Supplier = require('../models/Supplier');
const Vehicle = require('../models/Vehicle');
const Tank = require('../models/Tank');
const Order = require('../models/Order');
const Delivery = require('../models/Delivery');
const Reading = require('../models/Reading');
const Dispute = require('../models/Dispute');
const AuditLog = require('../models/AuditLog');
const {
  calculateTankCapacityLitres,
  evaluateDeliveryMeasurement,
} = require('../services/measurement.service');
const { hashOtp, getOtpExpiryDate } = require('../services/otp.service');

async function seed() {
  await connectDB(env.mongoUri);
  console.log('Connected to MongoDB for seeding...');

  // Clear existing data so seed is deterministic and idempotent
  await Promise.all([
    AuditLog.deleteMany({}),
    Dispute.deleteMany({}),
    Reading.deleteMany({}),
    Delivery.deleteMany({}),
    Order.deleteMany({}),
    Tank.deleteMany({}),
    Vehicle.deleteMany({}),
    User.deleteMany({}),
    Supplier.deleteMany({}),
    Organization.deleteMany({}),
  ]);

  // 1. Organizations
  const greenviewOrg = await Organization.create({
    name: 'GreenView Residency RWA',
    type: 'apartment',
    address: '14th Cross, HSR Layout Sector 2',
    city: 'Bengaluru',
    contactPhone: '+91 98450 11223',
    totalUnits: 180,
    tolerancePercent: 5,
  });

  const oakridgeOrg = await Organization.create({
    name: 'Oakridge Heights Apartments',
    type: 'apartment',
    address: 'Bellandur Main Road',
    city: 'Bengaluru',
    contactPhone: '+91 98450 44556',
    totalUnits: 240,
    tolerancePercent: 5,
  });

  // 2. Suppliers
  const kaveriSupplier = await Supplier.create({
    companyName: 'Kaveri Aqua Tankers',
    city: 'Bengaluru',
    address: 'Bommanahalli Water Hub',
    contactPhone: '+91 99001 77889',
    contactEmail: 'dispatch@kaveriaqua.example',
    serviceAreas: ['HSR Layout', 'BTM Layout', 'Koramangala'],
    ratePerThousandLitres: 115,
    isVerified: true,
  });

  const bluewaveSupplier = await Supplier.create({
    companyName: 'BlueWave Bulk Water',
    city: 'Bengaluru',
    address: 'Sarjapur Road Depot',
    contactPhone: '+91 99002 66554',
    contactEmail: 'ops@bluewave.example',
    serviceAreas: ['Bellandur', 'Sarjapur', 'Whitefield'],
    ratePerThousandLitres: 110,
    isVerified: true,
  });

  // 3. Users (demo accounts clearly documented in README)
  const passwordHash = await User.hashPassword('Demo@1234');

  const apartmentUser = await User.create({
    name: 'Priya Nair',
    email: 'apartment@dropproof.demo',
    passwordHash,
    phone: '+91 98450 11223',
    role: 'apartment_admin',
    organizationId: greenviewOrg._id,
  });

  const supplierUser = await User.create({
    name: 'Karthik Reddy',
    email: 'supplier@dropproof.demo',
    passwordHash,
    phone: '+91 99001 77889',
    role: 'supplier',
    supplierId: kaveriSupplier._id,
  });

  const adminUser = await User.create({
    name: 'DropProof Admin',
    email: 'admin@dropproof.demo',
    passwordHash,
    phone: '+91 90000 00001',
    role: 'admin',
  });

  await User.create({
    name: 'Rohan Mehta',
    email: 'oakridge@dropproof.demo',
    passwordHash,
    phone: '+91 98450 44556',
    role: 'apartment_admin',
    organizationId: oakridgeOrg._id,
  });

  // 4. Vehicles
  const vehicle1 = await Vehicle.create({
    supplierId: kaveriSupplier._id,
    registrationNumber: 'KA-01-MJ-4821',
    capacityLitres: 12000,
    vehicleType: 'jumbo_tanker',
    driverName: 'Ramesh Gowda',
    driverPhone: '+91 98801 22334',
  });

  const vehicle2 = await Vehicle.create({
    supplierId: kaveriSupplier._id,
    registrationNumber: 'KA-05-AB-9134',
    capacityLitres: 6000,
    vehicleType: 'standard_tanker',
    driverName: 'Suresh Babu',
    driverPhone: '+91 98802 55667',
  });

  await Vehicle.create({
    supplierId: bluewaveSupplier._id,
    registrationNumber: 'KA-03-HT-2209',
    capacityLitres: 12000,
    vehicleType: 'jumbo_tanker',
    driverName: 'Mahesh Kumar',
    driverPhone: '+91 98803 88990',
  });

  // 5. Tanks
  const mainRectTankCfg = {
    shape: 'rectangular',
    lengthMeters: 5,
    widthMeters: 4,
    maxHeightMeters: 3,
    tolerancePercent: 5,
  };
  const mainRectTank = await Tank.create({
    organizationId: greenviewOrg._id,
    name: 'Block A Underground Sump',
    location: 'Basement Level 1, Gate 2',
    ...mainRectTankCfg,
    capacityLitres: calculateTankCapacityLitres(mainRectTankCfg), // 60,000 L
    notes: 'Dipstick calibrated at 5cm marks from center inspection hatch.',
  });

  const cylTankCfg = {
    shape: 'cylindrical',
    radiusMeters: 2,
    maxHeightMeters: 3.5,
    tolerancePercent: 5,
  };
  const cylTank = await Tank.create({
    organizationId: greenviewOrg._id,
    name: 'Block B Overhead Tank',
    location: 'Rooftop Block B',
    ...cylTankCfg,
    capacityLitres: calculateTankCapacityLitres(cylTankCfg), // ~43,982 L
    notes: 'Vertical cylindrical reinforced tank with external level scale.',
  });

  const oakTankCfg = {
    shape: 'rectangular',
    lengthMeters: 6,
    widthMeters: 4,
    maxHeightMeters: 3,
    tolerancePercent: 5,
  };
  await Tank.create({
    organizationId: oakridgeOrg._id,
    name: 'Main Domestic Sump',
    location: 'East Gate Pump Room',
    ...oakTankCfg,
    capacityLitres: calculateTankCapacityLitres(oakTankCfg),
  });

  // Helper to create completed/disputed historical deliveries
  const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

  const historySpecs = [
    {
      code: '261221',
      days: 8,
      tank: mainRectTank,
      ordered: 12000,
      declared: 12000,
      before: 0.9,
      after: 1.49, // 5 * 4 * 0.59 * 1000 = 11,800 L (1.67% variance - OK)
      accepted: 11800,
      vehicle: vehicle1,
      dispute: false,
    },
    {
      code: '261223',
      days: 6,
      tank: mainRectTank,
      ordered: 12000,
      declared: 12000,
      before: 0.7,
      after: 1.295, // 11,900 L (0.83% - OK)
      accepted: 11900,
      vehicle: vehicle1,
      dispute: false,
    },
    {
      code: '261225',
      days: 4,
      tank: mainRectTank,
      ordered: 12000,
      declared: 12000,
      before: 0.8,
      after: 1.31, // 10,200 L (15% shortage - CRITICAL discrepancy!)
      accepted: 10200,
      vehicle: vehicle1,
      dispute: true,
    },
    {
      code: '261227',
      days: 2,
      tank: cylTank,
      ordered: 6000,
      declared: 6000,
      before: 1.0,
      after: 1.46, // pi * 4 * 0.46 * 1000 = 5,780.53 L (3.66% minor variance)
      accepted: 5800,
      vehicle: vehicle2,
      dispute: false,
    },
  ];

  for (const spec of historySpecs) {
    const dt = daysAgo(spec.days);
    const evalRes = evaluateDeliveryMeasurement({
      tank: spec.tank,
      beforeDepthMeters: spec.before,
      afterDepthMeters: spec.after,
      supplierDeclaredLitres: spec.declared,
    });

    const order = await Order.create({
      orderCode: `ORD-${spec.code}-DEMO`,
      organizationId: greenviewOrg._id,
      createdBy: apartmentUser._id,
      supplierId: kaveriSupplier._id,
      tankId: spec.tank._id,
      orderedLitres: spec.ordered,
      pricePerThousandLitres: 115,
      estimatedAmount: (spec.ordered / 1000) * 115,
      scheduledFor: dt,
      status: 'delivered',
      assignedVehicleId: spec.vehicle._id,
      supplierDeclaredLitres: spec.declared,
      driverName: spec.vehicle.driverName,
      driverPhone: spec.vehicle.driverPhone,
      acceptedAt: dt,
      createdAt: dt,
    });

    const delivery = await Delivery.create({
      deliveryCode: `DLV-${spec.code}-DEMO`,
      orderId: order._id,
      organizationId: greenviewOrg._id,
      supplierId: kaveriSupplier._id,
      vehicleId: spec.vehicle._id,
      tankId: spec.tank._id,
      driverName: spec.vehicle.driverName,
      driverPhone: spec.vehicle.driverPhone,
      vehicleRegistration: spec.vehicle.registrationNumber,
      orderedLitres: spec.ordered,
      supplierDeclaredLitres: spec.declared,
      estimatedReceivedLitres: evalRes.estimatedLitres,
      acceptedLitres: spec.accepted,
      measurementSummary: {
        tankShape: evalRes.tankShape,
        beforeDepthMeters: evalRes.beforeDepthMeters,
        afterDepthMeters: evalRes.afterDepthMeters,
        depthChangeMeters: evalRes.depthChangeMeters,
        formulaUsed: evalRes.formulaUsed,
        varianceLitres: evalRes.varianceLitres,
        shortageLitres: evalRes.shortageLitres,
        discrepancyPercent: evalRes.discrepancyPercent,
        tolerancePercent: evalRes.tolerancePercent,
        discrepancyLevel: evalRes.discrepancyLevel,
        isDiscrepant: evalRes.isDiscrepant,
        disclaimer: evalRes.disclaimer,
      },
      otpVerified: true,
      otpVerifiedAt: dt,
      arrivalTime: dt,
      completedAt: dt,
      status: spec.dispute ? 'disputed' : 'completed',
      createdAt: dt,
    });

    const beforeR = await Reading.create({
      deliveryId: delivery._id,
      tankId: spec.tank._id,
      organizationId: greenviewOrg._id,
      recordedBy: apartmentUser._id,
      stage: 'before',
      depthMeters: spec.before,
      estimatedLevelLitres: evalRes.beforeVolumeLitres,
      readingMethod: 'dipstick',
      notes: 'Pump turned off 15 minutes before reading.',
      recordedAt: dt,
    });

    const afterR = await Reading.create({
      deliveryId: delivery._id,
      tankId: spec.tank._id,
      organizationId: greenviewOrg._id,
      recordedBy: apartmentUser._id,
      stage: 'after',
      depthMeters: spec.after,
      estimatedLevelLitres: evalRes.afterVolumeLitres,
      readingMethod: 'dipstick',
      notes: 'Reading taken after water settled for 10 minutes.',
      recordedAt: dt,
    });

    delivery.beforeReadingId = beforeR._id;
    delivery.afterReadingId = afterR._id;
    await delivery.save();

    order.deliveryId = delivery._id;
    await order.save();

    if (spec.dispute) {
      await Dispute.create({
        disputeCode: 'DSP-261225-DEMO',
        deliveryId: delivery._id,
        orderId: order._id,
        organizationId: greenviewOrg._id,
        supplierId: kaveriSupplier._id,
        raisedBy: apartmentUser._id,
        category: 'short_delivery',
        title: 'Significant estimated shortfall (~1,800 L) on 12,000 L delivery',
        description:
          'Sump depth moved from 0.80 m to 1.31 m (Δ0.51 m). Using our 5m × 4m rectangular tank dimensions, the estimated water added is 10,200 L versus 12,000 L declared.',
        claimedShortageLitres: evalRes.shortageLitres,
        supplierDeclaredLitres: spec.declared,
        estimatedReceivedLitres: evalRes.estimatedLitres,
        requestedResolution: 'credit_note',
        status: 'supplier_responded',
        supplierResponses: [
          {
            respondedBy: supplierUser._id,
            message:
              'We checked the loading slip and tanker compartment seal. Driver noted about 500 L may remain if hose disconnected early — we are open to offering a partial credit note while verifying the next drop together.',
            proposedAction: 'offer_credit',
            offeredLitres: 1200,
            respondedAt: daysAgo(3),
          },
        ],
      });
    }
  }

  // 6. Active scheduled delivery awaiting OTP & readings
  const activeOrder = await Order.create({
    orderCode: 'ORD-261230-ACTV',
    organizationId: greenviewOrg._id,
    createdBy: apartmentUser._id,
    supplierId: kaveriSupplier._id,
    tankId: mainRectTank._id,
    orderedLitres: 12000,
    pricePerThousandLitres: 115,
    estimatedAmount: 1380,
    scheduledFor: new Date(Date.now() + 2 * 60 * 60 * 1000),
    status: 'accepted',
    assignedVehicleId: vehicle1._id,
    supplierDeclaredLitres: 12000,
    driverName: vehicle1.driverName,
    driverPhone: vehicle1.driverPhone,
    notes: 'Please use Gate 2 ramp near Block A sump.',
    acceptedAt: new Date(),
  });

  const activeDelivery = await Delivery.create({
    deliveryCode: 'DLV-261230-ACTV',
    orderId: activeOrder._id,
    organizationId: greenviewOrg._id,
    supplierId: kaveriSupplier._id,
    vehicleId: vehicle1._id,
    tankId: mainRectTank._id,
    driverName: vehicle1.driverName,
    driverPhone: vehicle1.driverPhone,
    vehicleRegistration: vehicle1.registrationNumber,
    orderedLitres: 12000,
    supplierDeclaredLitres: 12000,
    otpHash: await hashOtp('482910'),
    otpExpiresAt: getOtpExpiryDate(24 * 60),
    status: 'scheduled',
  });
  activeOrder.deliveryId = activeDelivery._id;
  await activeOrder.save();

  // 7. Pending order awaiting supplier acceptance
  await Order.create({
    orderCode: 'ORD-261231-PEND',
    organizationId: greenviewOrg._id,
    createdBy: apartmentUser._id,
    supplierId: kaveriSupplier._id,
    tankId: cylTank._id,
    orderedLitres: 6000,
    pricePerThousandLitres: 115,
    estimatedAmount: 690,
    scheduledFor: new Date(Date.now() + 24 * 60 * 60 * 1000),
    status: 'pending',
    notes: 'Morning slot preferred between 7:00 AM and 9:00 AM.',
  });

  // 8. Seed initial Audit Logs
  await AuditLog.insertMany([
    {
      actorId: apartmentUser._id,
      actorRole: 'apartment_admin',
      organizationId: greenviewOrg._id,
      supplierId: kaveriSupplier._id,
      action: 'ORDER_CREATED',
      entityType: 'Order',
      entityId: activeOrder._id,
      summary: 'Created order ORD-261230-ACTV for 12,000 L to Block A Underground Sump',
    },
    {
      actorId: supplierUser._id,
      actorRole: 'supplier',
      organizationId: greenviewOrg._id,
      supplierId: kaveriSupplier._id,
      action: 'ORDER_ACCEPTED',
      entityType: 'Order',
      entityId: activeOrder._id,
      summary: 'Accepted ORD-261230-ACTV and assigned tanker KA-01-MJ-4821',
    },
    {
      actorId: adminUser._id,
      actorRole: 'admin',
      action: 'SEED_COMPLETED',
      entityType: 'Organization',
      entityId: greenviewOrg._id,
      summary: 'Sample DropProof workspace initialized with realistic delivery records',
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Demo Accounts (password: Demo@1234):');
  console.log('  Apartment Admin : apartment@dropproof.demo');
  console.log('  Supplier        : supplier@dropproof.demo');
  console.log('  Platform Admin  : admin@dropproof.demo');
  console.log('  Active OTP (DLV-261230-ACTV): 482910');

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
