const router = require('express').Router();
const { verifyToken, verifyRole } = require('../middleware/auth');

const {
  requestExamAccess,
  getPendingRequests,
  approveOrRejectRequest,
  getStudentAssignedExams,
  getStudentAllRequests,
  getAvailableExams
} = require('../controllers/examAssignmentController');

// STUDENT
router.post('/request-access', verifyToken, requestExamAccess);
router.get('/my-exams', verifyToken, getStudentAssignedExams);
router.get('/my-requests', verifyToken, getStudentAllRequests);
router.get('/available', verifyToken, getAvailableExams);

// ADMIN
router.get('/pending-requests', verifyToken, verifyRole('admin'), getPendingRequests);
router.put('/request/:requestId', verifyToken, verifyRole('admin'), approveOrRejectRequest);

module.exports = router;