const express = require('express');
const {
  listOrders,
  getOrderById,
  createOrder,
  acceptOrder,
  rejectOrder,
  cancelOrder,
} = require('../controllers/order.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createOrderSchema,
  acceptOrderSchema,
  rejectOrderSchema,
} = require('../utils/validators');

const router = express.Router();

router.use(protect);
router.get('/', listOrders);
router.get('/:id', getOrderById);
router.post('/', authorize('apartment_admin'), validate(createOrderSchema), createOrder);
router.post('/:id/accept', authorize('supplier'), validate(acceptOrderSchema), acceptOrder);
router.post('/:id/reject', authorize('supplier'), validate(rejectOrderSchema), rejectOrder);
router.post('/:id/cancel', authorize('apartment_admin', 'admin'), cancelOrder);

module.exports = router;
