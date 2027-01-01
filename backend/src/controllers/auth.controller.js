const User = require('../models/User');
const Organization = require('../models/Organization');
const Supplier = require('../models/Supplier');
const { signToken } = require('../utils/jwt');
const { logAudit } = require('../services/audit.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

async function buildSafeUserPayload(userDoc) {
  const user = await User.findById(userDoc._id)
    .populate('organizationId', 'name city address tolerancePercent totalUnits')
    .populate('supplierId', 'companyName city address contactPhone ratePerThousandLitres')
    .lean();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    organizationId: user.organizationId?._id || user.organizationId || null,
    organization: user.organizationId && typeof user.organizationId === 'object' ? user.organizationId : null,
    supplierId: user.supplierId?._id || user.supplierId || null,
    supplier: user.supplierId && typeof user.supplierId === 'object' ? user.supplierId : null,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, organizationName, city, address } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  let organizationId = null;
  let supplierId = null;

  if (role === 'apartment_admin') {
    const org = await Organization.create({
      name: organizationName,
      city,
      address,
      contactPhone: phone || '',
      type: 'apartment',
    });
    organizationId = org._id;
  } else if (role === 'supplier') {
    const supplier = await Supplier.create({
      companyName: organizationName,
      city,
      address,
      contactPhone: phone || '',
      contactEmail: email,
      serviceAreas: [city],
    });
    supplierId = supplier._id;
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email,
    passwordHash,
    phone: phone || '',
    role,
    organizationId,
    supplierId,
    lastLoginAt: new Date(),
  });

  await logAudit({
    user,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    summary: `New ${role} account registered: ${email}`,
  });

  const token = signToken({ userId: user._id, role: user.role });
  const safeUser = await buildSafeUserPayload(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { token, user: safeUser },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  await logAudit({
    user,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
    summary: `User signed in: ${email}`,
  });

  const token = signToken({ userId: user._id, role: user.role });
  const safeUser = await buildSafeUserPayload(user);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    data: { token, user: safeUser },
  });
});

const getMe = asyncHandler(async (req, res) => {
  const safeUser = await buildSafeUserPayload(req.user);
  res.json({
    success: true,
    data: { user: safeUser },
  });
});

module.exports = { register, login, getMe };
