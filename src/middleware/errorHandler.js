const { validationResult } = require('express-validator');

// Collect express-validator errors and respond with 422
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      status: 'error',
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// Global error handler (must be registered last in Express)
const errorHandler = (err, req, res, next) => {
  console.error('Error Handler - Full Error:', err);
  console.error('Error Message:', err.message);
  console.error('Error Stack:', err.stack);
  console.error('Error Name:', err.name);
  console.error('Error Code:', err.code);

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({
      status: 'error',
      message: `${field} already exists.`,
    });
  }

  // Mongoose cast error (bad ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({ status: 'error', message: 'Invalid ID format.' });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ status: 'error', message: messages.join('. ') });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    message: err.message || 'Internal server error',
  });
};

// 404 handler
const notFound = (req, res) => {
  res.status(404).json({ status: 'error', message: `Route ${req.originalUrl} not found.` });
};

module.exports = { validateRequest, errorHandler, notFound };
