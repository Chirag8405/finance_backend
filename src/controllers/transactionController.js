const { Transaction } = require('../models/Transaction');

// Wrapper for async route handlers
const asyncHandler = (fn) => (req, res, next) => {
  return fn(req, res, next).catch(next);
};

// Build a filter object from query params
const buildFilter = (query) => {
  const filter = {};
  const { type, category, startDate, endDate, search } = query;

  if (type) filter.type = type;
  if (category) filter.category = category;

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }

  if (search) {
    filter.notes = { $regex: search, $options: 'i' };
  }

  return filter;
};

// GET /api/transactions  — viewer, analyst, admin
const getTransactions = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, sortBy = 'date', order = 'desc' } = req.query;
  const filter = buildFilter(req.query);
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const sortOrder = order === 'asc' ? 1 : -1;

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(parseInt(limit)),
    Transaction.countDocuments(filter),
  ]);

  res.json({
    status: 'success',
    data: {
      transactions,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    },
  });
});

// GET /api/transactions/:id  — viewer, analyst, admin
const getTransactionById = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findById(req.params.id).populate('createdBy', 'name email');
  if (!transaction) {
    return res.status(404).json({ status: 'error', message: 'Transaction not found.' });
  }
  res.json({ status: 'success', data: { transaction } });
});

// POST /api/transactions  — admin only
const createTransaction = asyncHandler(async (req, res, next) => {
  const { amount, type, category, date, notes } = req.body;
  const transaction = await Transaction.create({
    amount,
    type,
    category,
    date,
    notes,
    createdBy: req.user._id,
  });
  res.status(201).json({ status: 'success', data: { transaction } });
});

// PATCH /api/transactions/:id  — admin only
const updateTransaction = asyncHandler(async (req, res, next) => {
  const { amount, type, category, date, notes } = req.body;
  const updates = {};
  if (amount !== undefined) updates.amount = amount;
  if (type !== undefined) updates.type = type;
  if (category !== undefined) updates.category = category;
  if (date !== undefined) updates.date = date;
  if (notes !== undefined) updates.notes = notes;

  const transaction = await Transaction.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!transaction) {
    return res.status(404).json({ status: 'error', message: 'Transaction not found.' });
  }
  res.json({ status: 'success', data: { transaction } });
});

// DELETE /api/transactions/:id  — admin only (soft delete)
const deleteTransaction = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findByIdAndUpdate(
    req.params.id,
    { isDeleted: true, deletedAt: new Date() },
    { new: true }
  );
  if (!transaction) {
    return res.status(404).json({ status: 'error', message: 'Transaction not found.' });
  }
  res.json({ status: 'success', message: 'Transaction deleted (soft).' });
});

module.exports = {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
