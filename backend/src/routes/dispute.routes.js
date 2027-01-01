const express = require('express');
const {
  listDisputes,
  getDisputeById,
  createDispute,
  respondToDispute,
  resolveDispute,
} = require('../controllers/dispute.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createDisputeSchema,
  respondDisputeSchema,
  resolveDisputeSchema,
} = require('../utils/validators');

const router = express.Router();

router.use(protect);
router.get('/', listDisputes);
router.get('/:id', getDisputeById);
router.post('/', authorize('apartment_admin', 'admin'), validate(createDisputeSchema), createDispute);
router.post('/:id/respond', authorize('supplier'), validate(respondDisputeSchema), respondToDispute);
router.patch(
  '/:id/resolve',
  authorize('apartment_admin', 'admin'),
  validate(resolveDisputeSchema),
  resolveDispute
);

module.exports = router;
