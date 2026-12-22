const AppError = require('../utils/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(validatorFn) {
  return (req, _res, next) => {
    const errors = validatorFn(req);
    if (errors && errors.length > 0) {
      return next(new AppError('Validation failed', 400, errors));
    }
    return next();
  };
}

function validateSignup(req) {
  const { name, email, password } = req.body || {};
  const errors = [];

  if (typeof name !== 'string' || name.trim().length === 0) {
    errors.push('name is required');
  } else if (name.trim().length > 100) {
    errors.push('name must be at most 100 characters');
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('valid email is required');
  }

  if (typeof password !== 'string' || password.length < 8) {
    errors.push('password must be at least 8 characters');
  } else if (password.length > 128) {
    errors.push('password must be at most 128 characters');
  }

  return errors;
}

function validateLogin(req) {
  const { email, password } = req.body || {};
  const errors = [];

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('valid email is required');
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.push('password is required');
  }

  return errors;
}

const NON_NEGATIVE_INT_REGEX = /^\d+$/;
const SIMULATE_ACTIONS = ['start', 'stop', 'step', 'status'];

function validateBallsSince(req) {
  const rawSince = req.query.since;
  const errors = [];

  if (rawSince !== undefined && rawSince !== '') {
    if (typeof rawSince !== 'string' || !NON_NEGATIVE_INT_REGEX.test(rawSince.trim())) {
      errors.push('since must be a non-negative integer');
    }
  }

  return errors;
}

function validateSimulateAction(req) {
  const action = req.body && req.body.action;
  const errors = [];

  if (action !== undefined && !SIMULATE_ACTIONS.includes(action)) {
    errors.push(`action must be one of: ${SIMULATE_ACTIONS.join(', ')}`);
  }

  return errors;
}

module.exports = {
  validate,
  validateSignup,
  validateLogin,
  validateBallsSince,
  validateSimulateAction,
};
