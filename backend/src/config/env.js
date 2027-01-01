const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dropproof',
  mongoTestUri: process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/dropproof_test',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads'),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 5,
  defaultTolerancePercent: Number(process.env.DEFAULT_TOLERANCE_PERCENT) || 5,
};

if (!env.jwtSecret && env.nodeEnv !== 'test') {
  throw new Error('FATAL: JWT_SECRET environment variable is missing.');
}

if (!env.jwtSecret && env.nodeEnv === 'test') {
  env.jwtSecret = 'dropproof_test_jwt_secret_key_for_jest_only_32chars';
}

module.exports = env;
