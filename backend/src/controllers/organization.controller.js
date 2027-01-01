const Organization = require('../models/Organization');
const { logAudit } = require('../services/audit.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getMyOrganization = asyncHandler(async (req, res) => {
  if (!req.user.organizationId) {
    throw new ApiError(404, 'No apartment organization is linked to this account.');
  }
  const org = await Organization.findById(req.user.organizationId).lean();
  if (!org) throw new ApiError(404, 'Organization not found.');
  res.json({ success: true, data: org });
});

const updateMyOrganization = asyncHandler(async (req, res) => {
  if (!req.user.organizationId) {
    throw new ApiError(404, 'No apartment organization is linked to this account.');
  }
  const org = await Organization.findByIdAndUpdate(
    req.user.organizationId,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!org) throw new ApiError(404, 'Organization not found.');

  await logAudit({
    user: req.user,
    action: 'ORGANIZATION_UPDATED',
    entityType: 'Organization',
    entityId: org._id,
    summary: `Updated organization settings for ${org.name}`,
  });

  res.json({ success: true, message: 'Organization updated.', data: org });
});

module.exports = { getMyOrganization, updateMyOrganization };
