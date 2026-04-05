const { User, ROLES } = require('../models/User');

// Wrapper for async route handlers
const asyncHandler = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// GET /api/users  — admin only
const getAllUsers = asyncHandler(async (req, res, next) => {
  const { role, status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(parseInt(limit)).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);

  res.json({
    status: 'success',
    data: { users, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
  });
});

// GET /api/users/:id  — admin only
const getUserById = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ status: 'error', message: 'User not found.' });
  res.json({ status: 'success', data: { user } });
});

// PATCH /api/users/:id  — admin only (update role or status)
const updateUser = asyncHandler(async (req, res, next) => {
  const { role, status, name } = req.body;
  const updates = {};
  if (role !== undefined) updates.role = role;
  if (status !== undefined) updates.status = status;
  if (name !== undefined) updates.name = name;

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!user) return res.status(404).json({ status: 'error', message: 'User not found.' });
  res.json({ status: 'success', data: { user } });
});

// DELETE /api/users/:id  — admin only
const deleteUser = asyncHandler(async (req, res, next) => {
  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ status: 'error', message: 'You cannot delete your own account.' });
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ status: 'error', message: 'User not found.' });
  res.json({ status: 'success', message: 'User deleted.' });
});

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
