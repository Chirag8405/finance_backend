const express = require('express');
const { body } = require('express-validator');
const { getAllUsers, getUserById, updateUser, deleteUser } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

// All user management routes require admin
router.use(protect, authorize('admin'));

router.get('/', getAllUsers);
router.get('/:id', getUserById);

router.patch(
  '/:id',
  [
    body('role').optional().isIn(['viewer', 'analyst', 'admin']).withMessage('Invalid role'),
    body('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status'),
    body('name').optional().trim().isLength({ min: 2 }).withMessage('Name too short'),
  ],
  validateRequest,
  updateUser
);

router.delete('/:id', deleteUser);

module.exports = router;
