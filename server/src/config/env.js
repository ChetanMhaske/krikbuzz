const dotenv = require('dotenv');

dotenv.config();

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parsePositiveInt(process.env.PORT, 4000),
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptSaltRounds: Math.max(4, parsePositiveInt(process.env.BCRYPT_SALT_ROUNDS, 10)),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  adminName: (process.env.ADMIN_NAME || 'Admin').trim(),
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  simulatorIntervalMs: Math.min(3000, Math.max(200, parsePositiveInt(process.env.SIMULATOR_INTERVAL_MS, 2500))),
  simulatorOversPerInnings: parsePositiveInt(process.env.SIMULATOR_OVERS_PER_INNINGS, 5),
  simulatorAutoStart: process.env.SIMULATOR_AUTO_START !== 'false',
};

function assertRequiredEnv() {
  const missing = [];
  if (!env.mongodbUri) missing.push('MONGODB_URI');
  if (!env.jwtSecret) missing.push('JWT_SECRET');

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

module.exports = { env, assertRequiredEnv };
