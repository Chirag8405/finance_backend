const express = require('express');
const { body } = require('express-validator');
const {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');
const { TYPES, CATEGORIES } = require('../models/Transaction');

const router = express.Router();

router.use(protect); // all routes require authentication

// Read: all authenticated roles
router.get('/', authorize('viewer', 'analyst', 'admin'), getTransactions);
router.get('/:id', authorize('viewer', 'analyst', 'admin'), getTransactionById);

// Write: admin only
router.post(
  '/',
  authorize('admin'),
  [
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
    body('type').isIn(TYPES).withMessage(`Type must be one of: ${TYPES.join(', ')}`),
    body('category').isIn(CATEGORIES).withMessage(`Invalid category`),
    body('date').optional().isISO8601().withMessage('Date must be a valid ISO date'),
    body('notes').optional().isLength({ max: 500 }).withMessage('Notes too long'),
  ],
  validateRequest,
  createTransaction
);

router.patch(
  '/:id',
  authorize('admin'),
  [
    body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be positive'),
    body('type').optional().isIn(TYPES).withMessage(`Type must be one of: ${TYPES.join(', ')}`),
    body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
    body('date').optional().isISO8601().withMessage('Date must be a valid ISO date'),
    body('notes').optional().isLength({ max: 500 }).withMessage('Notes too long'),
  ],
  validateRequest,
  updateTransaction
);

router.delete('/:id', authorize('admin'), deleteTransaction);

module.exports = router;
