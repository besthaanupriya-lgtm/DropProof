const express = require('express');
const mongoose = require('mongoose');

const authRoutes = require('./auth.routes');
const organizationRoutes = require('./organization.routes');
const supplierRoutes = require('./supplier.routes');
const vehicleRoutes = require('./vehicle.routes');
const tankRoutes = require('./tank.routes');
const orderRoutes = require('./order.routes');
const deliveryRoutes = require('./delivery.routes');
const disputeRoutes = require('./dispute.routes');
const dashboardRoutes = require('./dashboard.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    service: 'DropProof API',
    database: dbReady ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/organizations', organizationRoutes);
router.use('/suppliers', supplierRoutes);
router.use('/vehicles', vehicleRoutes);
router.use('/tanks', tankRoutes);
router.use('/orders', orderRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/disputes', disputeRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
