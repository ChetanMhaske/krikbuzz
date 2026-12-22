const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { env } = require('../config/env');

async function seedAdmin() {
  if (!env.adminEmail || !env.adminPassword) {
    console.log('[Seed] Skipping admin seed: ADMIN_EMAIL or ADMIN_PASSWORD not set');
    return { seeded: false, reason: 'missing_env' };
  }

  const existing = await User.findOne({ email: env.adminEmail }).select('role email');

  if (existing) {
    if (existing.role === 'admin') {
      console.log(`[Seed] Admin already exists: ${env.adminEmail}`);
      return { seeded: false, reason: 'already_exists' };
    }

    // Refuse to auto-promote an existing non-admin account to avoid account takeover
    // if a user registered ADMIN_EMAIL before first startup.
    console.warn(
      `[Seed] User ${env.adminEmail} already exists with role "${existing.role}". Skipping promotion.`
    );
    return { seeded: false, reason: 'role_mismatch' };
  }

  const passwordHash = await bcrypt.hash(env.adminPassword, env.bcryptSaltRounds);

  try {
    await User.create({
      name: env.adminName || 'Admin',
      email: env.adminEmail,
      passwordHash,
      role: 'admin',
    });
    console.log(`[Seed] Admin user created: ${env.adminEmail}`);
    return { seeded: true, email: env.adminEmail };
  } catch (err) {
    // Handle race condition when multiple server instances boot simultaneously.
    if (err.code === 11000) {
      console.log(`[Seed] Admin already created by another process: ${env.adminEmail}`);
      return { seeded: false, reason: 'already_exists' };
    }
    throw err;
  }
}

module.exports = { seedAdmin };
