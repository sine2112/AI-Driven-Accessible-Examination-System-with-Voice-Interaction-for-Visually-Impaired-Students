const express = require('express');
const router = express.Router();
const multer = require('multer');
const { 
  addQuestion, 
  addQuestionWithImage, 
  getQuestionsByExam, 
  updateQuestion, 
  deleteQuestion 
} = require('../controllers/questionController');
const { verifyToken, verifyRole } = require('../middleware/auth');

console.log('📋 Loading question routes...');

// ✅ Configure multer
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// ✅ Add question (text only)
router.post('/:examId', verifyToken, verifyRole('instructor', 'admin'), addQuestion);

// ✅ Add question with image
router.post('/:examId/with-image', verifyToken, verifyRole('instructor', 'admin'), upload.single('image'), addQuestionWithImage);

// ✅ Get all questions for an exam
router.get('/:examId', verifyToken, getQuestionsByExam);

// ✅ Update a question
router.put('/:examId/:questionId', verifyToken, verifyRole('instructor', 'admin'), updateQuestion);

// ✅ Delete a question
router.delete('/:examId/:questionId', verifyToken, verifyRole('instructor', 'admin'), deleteQuestion);

console.log('✅ Question routes loaded');

module.exports = router;