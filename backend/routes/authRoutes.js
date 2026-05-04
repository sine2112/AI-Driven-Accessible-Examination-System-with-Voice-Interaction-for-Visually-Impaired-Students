const express = require('express');
const router = express.Router();
const { registerUser, getUserProfile, getAllUsers, updateUserRole, deleteUser } = require('../controllers/authController');
const { verifyToken, verifyRole } = require('../middleware/auth');

router.post('/register', registerUser);
router.get('/profile', verifyToken, getUserProfile);
router.get('/users', verifyToken, verifyRole('admin'), getAllUsers);
router.put('/users/:uid/role', verifyToken, verifyRole('admin'), updateUserRole);
router.delete('/users/:uid', verifyToken, verifyRole('admin'), deleteUser);

module.exports = router;