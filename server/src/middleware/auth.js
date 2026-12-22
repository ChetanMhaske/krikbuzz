const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');

async function auth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new AppError('Authentication required', 401);
    }

    if (!env.jwtSecret) {
      throw new AppError('Server authentication is misconfigured', 500);
    }

    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    const userId = payload.sub;

    if (!userId) {
      throw new AppError('Invalid token payload', 401);
    }

    const user = await User.findById(userId).select('name email role').lean();
    if (!user) {
      throw new AppError('User no longer exists', 401);
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = auth;
