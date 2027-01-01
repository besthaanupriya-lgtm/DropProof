const express = require('express');
const {
  listVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} = require('../controllers/vehicle.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { vehicleSchema } = require('../utils/validators');

const router = express.Router();

router.use(protect);
router.get('/', listVehicles);
router.post('/', authorize('supplier'), validate(vehicleSchema), createVehicle);
router.put('/:id', authorize('supplier'), validate(vehicleSchema), updateVehicle);
router.delete('/:id', authorize('supplier'), deleteVehicle);

module.exports = router;
