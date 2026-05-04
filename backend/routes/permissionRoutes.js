const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole } = require('../middleware/auth');
const {
  requestPermission,
  getMyPermissionStatus,
  getAllPermissionRequests,
  approvePermission,
  rejectPermission
} = require('../controllers/permissionController');

console.log('📋 Loading permission routes...');

// ✅ Instructor: Request permission
router.post('/request', verifyToken, verifyRole('instructor'), requestPermission);

// ✅ Instructor: Get my permission status
router.get('/my-status', verifyToken, verifyRole('instructor'), getMyPermissionStatus);

// ✅ Admin: Get all permission requests
router.get('/requests', verifyToken, verifyRole('admin'), getAllPermissionRequests);

// ✅ Admin: Approve permission
router.post('/approve/:instructorId', verifyToken, verifyRole('admin'), approvePermission);

// ✅ Admin: Reject permission
router.post('/reject/:instructorId', verifyToken, verifyRole('admin'), rejectPermission);

console.log('✅ Permission routes loaded');

module.exports = router;