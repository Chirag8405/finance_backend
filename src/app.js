require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

// Import login controller for convenience route
const { login } = require('./controllers/authController');
const { body } = require('express-validator');
const { validateRequest } = require('./middleware/errorHandler');

// Connect to MongoDB
connectDB();

const app = express();

// --- Security & Logging ---
app.use(helmet());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// --- Body Parsing ---
app.use(express.json({ limit: '10kb' }));

// --- Health Check ---
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- Root Route ---
app.get('/', (req, res) => {
  res.json({ 
    status: 'success', 
    message: 'Finance Backend API', 
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth (register, login, me)',
      users: '/api/users',
      transactions: '/api/transactions',
      dashboard: '/api/dashboard',
      health: '/health'
    }
  });
});

// --- API Routes ---
app.use('/api/auth', authRoutes);
app.post('/login', 
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  (req, res, next) => login(req, res, next).catch(next)
);
app.use('/api/users', userRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/dashboard', dashboardRoutes);

// --- Error Handling ---
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
});

module.exports = app;
