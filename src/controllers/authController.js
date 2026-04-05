const jwt = require('jsonwebtoken');
const { User } = require('../models/User');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const sendTokenResponse = (res, user, statusCode) => {
  const token = signToken(user._id);
  const userObj = user.toObject();
  delete userObj.password;

  res.status(statusCode).json({ status: 'success', token, data: { user: userObj } });
};

// Wrapper for async route handlers
const asyncHandler = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// POST /api/auth/register
const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role } = req.body;

  const user = await User.create({ name, email, password, role });
  sendTokenResponse(res, user, 201);
});

// POST /api/auth/login
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ status: 'error', message: 'Invalid email or password.' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ status: 'error', message: 'Your account is inactive.' });
  }

  sendTokenResponse(res, user, 200);
});

// GET /api/auth/me
const getMe = (req, res) => {
  res.json({ status: 'success', data: { user: req.user } });
};

module.exports = { register, login, getMe };
