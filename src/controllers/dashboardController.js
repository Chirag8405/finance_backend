const { Transaction } = require('../models/Transaction');

// Wrapper for async route handlers
const asyncHandler = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// GET /api/dashboard/summary  — analyst, admin
const getSummary = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;
  const dateFilter = buildDateFilter(startDate, endDate);

  const [summary] = await Transaction.aggregate([
    { $match: { isDeleted: false, ...dateFilter } },
    {
      $group: {
        _id: null,
        totalIncome: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
        totalExpenses: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
        count: { $sum: 1 },
      },
    },
    {
      $addFields: {
        netBalance: { $subtract: ['$totalIncome', '$totalExpenses'] },
      },
    },
  ]);

  res.json({
    status: 'success',
    data: {
      totalIncome: summary?.totalIncome ?? 0,
      totalExpenses: summary?.totalExpenses ?? 0,
      netBalance: summary?.netBalance ?? 0,
      transactionCount: summary?.count ?? 0,
    },
  });
});

// GET /api/dashboard/by-category  — analyst, admin
const getByCategory = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, type } = req.query;
  const matchStage = { isDeleted: false, ...buildDateFilter(startDate, endDate) };
  if (type) matchStage.type = type;

  const results = await Transaction.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: { category: '$category', type: '$type' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { total: -1 } },
  ]);

  // Shape into { category: { income: X, expense: Y } }
  const shaped = {};
  for (const r of results) {
    const { category, type } = r._id;
    if (!shaped[category]) shaped[category] = {};
    shaped[category][type] = r.total;
    shaped[category][`${type}Count`] = r.count;
  }

  res.json({ status: 'success', data: { categories: shaped } });
});

// GET /api/dashboard/trends  — analyst, admin
// Returns monthly or weekly totals
const getTrends = asyncHandler(async (req, res, next) => {
  const { period = 'monthly', startDate, endDate } = req.query;
  const dateFilter = buildDateFilter(startDate, endDate);

  const dateGrouping =
    period === 'weekly'
      ? { year: { $isoWeekYear: '$date' }, week: { $isoWeek: '$date' } }
      : { year: { $year: '$date' }, month: { $month: '$date' } };

  const results = await Transaction.aggregate([
    { $match: { isDeleted: false, ...dateFilter } },
    {
      $group: {
        _id: { ...dateGrouping, type: '$type' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.week': 1 } },
  ]);

  res.json({ status: 'success', data: { period, trends: results } });
});

// GET /api/dashboard/recent  — viewer, analyst, admin
const getRecentActivity = asyncHandler(async (req, res, next) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const transactions = await Transaction.find()
    .populate('createdBy', 'name')
    .sort({ createdAt: -1 })
    .limit(limit);

  res.json({ status: 'success', data: { transactions } });
});

// Helper: build a date range match from query params
const buildDateFilter = (startDate, endDate) => {
  if (!startDate && !endDate) return {};
  const filter = { date: {} };
  if (startDate) filter.date.$gte = new Date(startDate);
  if (endDate) filter.date.$lte = new Date(endDate);
  return filter;
};

module.exports = { getSummary, getByCategory, getTrends, getRecentActivity };
