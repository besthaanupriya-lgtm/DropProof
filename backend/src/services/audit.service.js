const AuditLog = require('../models/AuditLog');

/**
 * Records an immutable audit trail entry without crashing the primary request
 * if non-critical logging fails.
 */
async function logAudit({
  user = null,
  action,
  entityType,
  entityId = null,
  organizationId = null,
  supplierId = null,
  summary,
  metadata = {},
}) {
  try {
    await AuditLog.create({
      actorId: user?._id || null,
      actorRole: user?.role || 'system',
      organizationId: organizationId || user?.organizationId || null,
      supplierId: supplierId || user?.supplierId || null,
      action,
      entityType,
      entityId,
      summary,
      metadata,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('AuditLog write failed:', err.message);
    }
  }
}

module.exports = { logAudit };
