const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const OTP_EXPIRY_MINUTES = 60;
const MAX_OTP_ATTEMPTS = 5;

function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

async function hashOtp(code) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(String(code), salt);
}

async function verifyOtpHash(plainCode, hash) {
  if (!plainCode || !hash) return false;
  return bcrypt.compare(String(plainCode).trim(), hash);
}

function getOtpExpiryDate(minutes = OTP_EXPIRY_MINUTES) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

module.exports = {
  OTP_EXPIRY_MINUTES,
  MAX_OTP_ATTEMPTS,
  generateOtpCode,
  hashOtp,
  verifyOtpHash,
  getOtpExpiryDate,
};
