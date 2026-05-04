const express = require('express');
const router = express.Router();
const { 
  createExam, 
  getAllExams, 
  getExamById, 
  updateExam, 
  deleteExam, 
  getInstructorExams,
  addQuestionToExam,
  deleteQuestion
} = require('../controllers/examController');
const { verifyToken, verifyRole } = require('../middleware/auth');

console.log('📋 Loading exam routes...');

// ✅ Create exam (instructor/admin only)
router.post('/', verifyToken, verifyRole('instructor', 'admin'), createExam);

// ✅ Get all exams
router.get('/', verifyToken, getAllExams);

// ✅ Get instructor's exams
router.get('/my-exams', verifyToken, verifyRole('instructor', 'admin'), getInstructorExams);

// ✅ Get single exam by ID
router.get('/:examId', verifyToken, getExamById);

// ✅ Update exam
router.put('/:examId', verifyToken, verifyRole('instructor', 'admin'), updateExam);

// ✅ Delete exam
router.delete('/:examId', verifyToken, verifyRole('instructor', 'admin'), deleteExam);

// ✅ Add question to exam
router.post('/:examId/questions', verifyToken, verifyRole('instructor', 'admin'), addQuestionToExam);

// ✅ Delete question from exam
router.delete('/:examId/questions/:questionId', verifyToken, verifyRole('instructor', 'admin'), deleteQuestion);

// ✅ Get questions for an exam (IMPORTANT - must be here too)
const { getQuestionsByExam } = require('../controllers/questionController');
router.get('/:examId/questions', verifyToken, getQuestionsByExam);

console.log('✅ Exam routes loaded');

module.exports = router;