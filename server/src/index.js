const http = require('http');
const { env, assertRequiredEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { createApp } = require('./app');
const { seedAdmin } = require('./services/seedAdmin');

async function start() {
  assertRequiredEnv();

  await connectDB(env.mongodbUri);
  console.log('[DB] Connected to MongoDB');

  await seedAdmin();

  const app = createApp();
  const server = http.createServer(app);

  server.listen(env.port, () => {
    console.log(`[Server] Listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[Server] ${signal} received, shutting down...`);
    server.close(async () => {
      try {
        await disconnectDB();
      } finally {
        process.exit(0);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[Server] Startup failed:', err.message);
  process.exit(1);
});
