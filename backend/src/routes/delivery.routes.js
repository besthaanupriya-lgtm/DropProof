const express = require('express');
const {
  listDeliveries,
  getDeliveryById,
  generateDeliveryOtp,
  verifyDeliveryOtp,
  recordBeforeReading,
  recordAfterReading,
  completeDelivery,
  uploadDeliveryEvidence,
  getEvidenceFile,
} = require('../controllers/delivery.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadEvidence } = require('../middleware/upload.middleware');
const validate = require('../middleware/validate.middleware');
const {
  verifyOtpSchema,
  readingSchema,
  completeDeliverySchema,
} = require('../utils/validators');

const router = express.Router();

router.use(protect);
router.get('/', listDeliveries);
router.get('/evidence/:evidenceId/file', getEvidenceFile);
router.get('/:id', getDeliveryById);
router.post('/:id/otp/generate', authorize('apartment_admin', 'admin'), generateDeliveryOtp);
router.post('/:id/otp/verify', validate(verifyOtpSchema), verifyDeliveryOtp);
router.post(
  '/:id/readings/before',
  authorize('apartment_admin', 'admin'),
  validate(readingSchema),
  recordBeforeReading
);
router.post(
  '/:id/readings/after',
  authorize('apartment_admin', 'admin'),
  validate(readingSchema),
  recordAfterReading
);
router.post(
  '/:id/complete',
  authorize('apartment_admin', 'admin'),
  validate(completeDeliverySchema),
  completeDelivery
);
router.post(
  '/:id/evidence',
  authorize('apartment_admin', 'supplier', 'admin'),
  uploadEvidence.array('images', 5),
  uploadDeliveryEvidence
);

module.exports = router;
