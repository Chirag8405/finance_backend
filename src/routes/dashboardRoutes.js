const express = require('express');
const { getSummary, getByCategory, getTrends, getRecentActivity } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// Recent activity: all roles can see
router.get('/recent', authorize('viewer', 'analyst', 'admin'), getRecentActivity);

// Deeper analytics: analyst and admin
router.get('/summary', authorize('analyst', 'admin'), getSummary);
router.get('/by-category', authorize('analyst', 'admin'), getByCategory);
router.get('/trends', authorize('analyst', 'admin'), getTrends);

module.exports = router;
