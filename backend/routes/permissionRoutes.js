const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole } = require('../middleware/auth');
const {
  // ✅ Existing
  requestPermission,
  getMyPermissionStatus,
  getAllPermissionRequests,
  approvePermission,
  rejectPermission,
  // 🆕 New
  requestExamAccess,
  getMyExamRequests,
  getTeacherExamRequests,
  teacherApproveRequest,
  teacherRejectRequest,
  getStudentExamAccessStatus,
} = require('../controllers/permissionController');

console.log('📋 Loading permission routes...');

// ✅ Existing routes - NO CHANGE
router.post('/request', verifyToken, verifyRole('instructor'), requestPermission);
router.get('/my-status', verifyToken, verifyRole('instructor'), getMyPermissionStatus);
router.get('/requests', verifyToken, verifyRole('admin'), getAllPermissionRequests);
router.post('/approve/:instructorId', verifyToken, verifyRole('admin'), approvePermission);
router.post('/reject/:instructorId', verifyToken, verifyRole('admin'), rejectPermission);

// 🆕 New - Student requests exam access from TEACHER
router.post('/exam-access/request', verifyToken, verifyRole('student'), requestExamAccess);
router.get('/exam-access/my-requests', verifyToken, verifyRole('student'), getMyExamRequests);
router.get('/exam-access/status/:examId', verifyToken, verifyRole('student'), getStudentExamAccessStatus);

// 🆕 New - Teacher manages student requests
router.get('/exam-access/teacher-requests', verifyToken, verifyRole('instructor'), getTeacherExamRequests);
router.post('/exam-access/approve/:examId/:studentId', verifyToken, verifyRole('instructor'), teacherApproveRequest);
router.post('/exam-access/reject/:examId/:studentId', verifyToken, verifyRole('instructor'), teacherRejectRequest);

console.log('✅ Permission routes loaded');

module.exports = router;