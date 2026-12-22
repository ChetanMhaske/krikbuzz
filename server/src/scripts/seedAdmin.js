const { env, assertRequiredEnv } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const { seedAdmin } = require('../services/seedAdmin');

async function run() {
  assertRequiredEnv();
  await connectDB(env.mongodbUri);
  try {
    await seedAdmin();
  } finally {
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('[Seed] Failed:', err.message);
  process.exit(1);
});
