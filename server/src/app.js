const express = require('express');
const cors = require('cors');
const { env } = require('./config/env');
const apiRoutes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

function createApp({ simulator = null, hub = null } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.locals.simulator = simulator;
  app.locals.hub = hub;

  const corsOrigin = env.corsOrigin === '*'
    ? '*'
    : env.corsOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
