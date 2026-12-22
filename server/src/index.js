const http = require('http');
const { env, assertRequiredEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { createApp } = require('./app');
const { seedAdmin } = require('./services/seedAdmin');
const { DEMO_MATCH_ID, createBallSimulator } = require('./services/simulator');
const { createWebSocketHub } = require('./ws/hub');

async function start() {
  assertRequiredEnv();

  await connectDB(env.mongodbUri);
  console.log('[DB] Connected to MongoDB');

  await seedAdmin();

  const app = createApp();
  const server = http.createServer(app);
  const hub = createWebSocketHub(server);

  const simulator = createBallSimulator({
    matchId: DEMO_MATCH_ID,
    intervalMs: env.simulatorIntervalMs,
    oversPerInnings: env.simulatorOversPerInnings,
    onBall: (ball) => {
      hub.broadcastBall(DEMO_MATCH_ID, ball);
    },
  });

  app.locals.hub = hub;
  app.locals.simulator = simulator;

  await simulator.ensureMatch(env.simulatorAutoStart ? 'live' : 'upcoming');
  if (env.simulatorAutoStart) {
    await simulator.start();
    console.log(
      `[Simulator] Running match "${DEMO_MATCH_ID}" every ${env.simulatorIntervalMs}ms (${env.simulatorOversPerInnings} overs/innings)`
    );
  }

  server.listen(env.port, () => {
    console.log(`[Server] Listening on http://localhost:${env.port}`);
    console.log(`[WS] WebSocket hub ready at ws://localhost:${env.port}/ws`);
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[Server] ${signal} received, shutting down...`);
    try {
      await simulator.stop();
      await hub.close();
    } finally {
      server.close(async () => {
        try {
          await disconnectDB();
        } finally {
          process.exit(0);
        }
      });
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[Server] Startup failed:', err.message);
  process.exit(1);
});
