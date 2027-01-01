const express = require('express');
const {
  listTanks,
  getTankById,
  createTank,
  updateTank,
  deleteTank,
  previewCalculation,
} = require('../controllers/tank.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { tankSchema } = require('../utils/validators');

const router = express.Router();

router.use(protect);
router.get('/', authorize('apartment_admin', 'admin'), listTanks);
router.get('/:id', authorize('apartment_admin', 'admin'), getTankById);
router.post('/', authorize('apartment_admin'), validate(tankSchema), createTank);
router.put('/:id', authorize('apartment_admin'), validate(tankSchema), updateTank);
router.delete('/:id', authorize('apartment_admin'), deleteTank);
router.post('/:id/preview-calculation', authorize('apartment_admin', 'admin'), previewCalculation);

module.exports = router;
