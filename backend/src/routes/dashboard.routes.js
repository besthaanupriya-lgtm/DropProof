const express = require('express');
const { getApartmentDashboard, getSupplierDashboard } = require('../controllers/dashboard.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect);
router.get('/apartment', authorize('apartment_admin'), getApartmentDashboard);
router.get('/supplier', authorize('supplier'), getSupplierDashboard);

module.exports = router;
