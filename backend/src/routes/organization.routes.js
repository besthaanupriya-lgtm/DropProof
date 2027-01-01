const express = require('express');
const { getMyOrganization, updateMyOrganization } = require('../controllers/organization.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { updateOrganizationSchema } = require('../utils/validators');

const router = express.Router();

router.use(protect, authorize('apartment_admin'));
router.get('/me', getMyOrganization);
router.put('/me', validate(updateOrganizationSchema), updateMyOrganization);

module.exports = router;
