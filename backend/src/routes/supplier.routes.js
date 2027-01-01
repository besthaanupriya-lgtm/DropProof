const express = require('express');
const { listSuppliers, getSupplierById } = require('../controllers/supplier.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect);
router.get('/', listSuppliers);
router.get('/:id', getSupplierById);

module.exports = router;
