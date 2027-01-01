const express = require('express');
const { getAdminOverview, listUsers } = require('../controllers/admin.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/overview', getAdminOverview);
router.get('/users', listUsers);

module.exports = router;
