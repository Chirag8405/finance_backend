const mongoose = require('mongoose');

const TYPES = ['income', 'expense'];

const CATEGORIES = [
  'salary',
  'freelance',
  'investment',
  'rental',
  'gift',
  'food',
  'transport',
  'utilities',
  'healthcare',
  'entertainment',
  'shopping',
  'education',
  'taxes',
  'other',
];

const transactionSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be positive'],
    },
    type: {
      type: String,
      enum: TYPES,
      required: [true, 'Type (income/expense) is required'],
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: [true, 'Category is required'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Soft delete middleware: exclude deleted records from all queries by default
transactionSchema.pre(/^find/, async function () {
  if (this.getOptions().includeDeleted !== true) {
    this.where({ isDeleted: false });
  }
});

// Index for fast filtering
transactionSchema.index({ type: 1, category: 1, date: -1 });
transactionSchema.index({ createdBy: 1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = { Transaction, TYPES, CATEGORIES };
