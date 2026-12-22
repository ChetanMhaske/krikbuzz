const { env } = require('../config/env');

function notFound(_req, res) {
  res.status(404).json({ error: 'Route not found' });
}

function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token',
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ error: `Duplicate value for ${field}` });
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ error: 'Validation failed', details });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path || 'identifier'}` });
  }

  const statusCode = err.statusCode || 500;
  const payload = {
    error: statusCode >= 500 && env.nodeEnv === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error',
  };

  if (err.details !== undefined) {
    payload.details = err.details;
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[Error]', err);
  }

  return res.status(statusCode).json(payload);
}

module.exports = { notFound, errorHandler };
