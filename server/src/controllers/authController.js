const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');

function signToken(user) {
  if (!env.jwtSecret) {
    throw new AppError('Server authentication is misconfigured', 500);
  }

  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: env.jwtExpiresIn }
  );
}

async function signup(req, res, next) {
  try {
    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const existing = await User.exists({ email });
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);

    // Always force 'fan' on public signup regardless of any role field in req.body.
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'fan',
    });

    const token = signToken(user);

    return res.status(201).json({
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401);
    }

    const token = signToken(user);

    return res.status(200).json({
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { signup, login };
