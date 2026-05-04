const express = require('express');
const router = express.Router();
const { 
  submitAnswer, 
  submitAllAnswers, 
  getStudentAnswers, 
  getExamResults, 
  getStudentResults 
} = require('../controllers/answerController');
const { verifyToken, verifyRole } = require('../middleware/auth');

console.log('📋 Loading answer routes...');

// ✅ Submit single answer (auto-save)
router.post('/:examId/submit-one', verifyToken, verifyRole('student'), submitAnswer);

// ✅ Submit all answers and get grade (MAIN ROUTE)
router.post('/:examId/submit-all', verifyToken, submitAllAnswers);

// ✅ Get student's answers for an exam
router.get('/:examId/my-answers', verifyToken, getStudentAnswers);

// ✅ Get all results for an exam (instructor only)
router.get('/:examId/results', verifyToken, verifyRole('instructor', 'admin'), getExamResults);

// ✅ Get all results for current student
router.get('/my-results', verifyToken, getStudentResults);

console.log('✅ Answer routes loaded');

module.exports = router;