const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verifies the Bearer JWT token and attaches the live User document to req.user.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please sign in.');
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired session token. Please sign in again.');
  }

  const user = await User.findById(decoded.userId).lean();
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account not found or deactivated.');
  }

  req.user = user;
  next();
});

/**
 * Restricts route access to one or more allowed roles.
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. Required role: ${allowedRoles.join(' or ')}.`)
      );
    }
    return next();
  };
}

/**
 * Helper to verify that the current user can access an organization-scoped record.
 */
function assertRecordAccess(user, record) {
  if (!record) {
    throw new ApiError(404, 'Record not found.');
  }
  if (user.role === 'admin') return true;

  if (user.role === 'apartment_admin') {
    if (!user.organizationId || String(record.organizationId) !== String(user.organizationId)) {
      throw new ApiError(403, 'You do not have permission to access records outside your organization.');
    }
    return true;
  }

  if (user.role === 'supplier') {
    if (!user.supplierId || String(record.supplierId) !== String(user.supplierId)) {
      throw new ApiError(403, 'You do not have permission to access records for another supplier.');
    }
    return true;
  }

  throw new ApiError(403, 'Access denied.');
}

module.exports = { protect, authorize, assertRecordAccess };
