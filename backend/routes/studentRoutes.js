const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { getExamById } = require('../controllers/examController');
const { getQuestionsByExam } = require('../controllers/questionController');
const { submitAllAnswers } = require('../controllers/answerController');

console.log('📋 Loading student routes...');

// ✅ Get exam for student (with questions)
router.get('/student/exam/:examId', verifyToken, async (req, res) => {
  try {
    const { examId } = req.params;
    
    console.log('========================================');
    console.log('🎓 STUDENT FETCHING EXAM');
    console.log('========================================');
    console.log('Exam ID:', examId);
    console.log('Student ID:', req.user.uid);
    
    // Get exam details
    const examController = require('../controllers/examController');
    const questionController = require('../controllers/questionController');
    
    // Mock request/response for getExamById
    const examReq = { params: { examId }, user: req.user };
    let examData = null;
    const examRes = {
      status: (code) => ({
        json: (data) => {
          if (code === 200) examData = data;
          else throw new Error(data.error || 'Exam not found');
        }
      }),
      json: (data) => { examData = data; }
    };
    
    await examController.getExamById(examReq, examRes);
    
    if (!examData) {
      return res.status(404).json({ error: 'Exam not found' });
    }
    
    console.log('✅ Exam data retrieved:', examData.title);
    
    // Get questions
    const questionReq = { params: { examId }, user: req.user };
    let questionsData = null;
    const questionRes = {
      status: (code) => ({
        json: (data) => {
          if (code === 200) questionsData = data;
          else throw new Error(data.error || 'Questions not found');
        }
      }),
      json: (data) => { questionsData = data; }
    };
    
    await questionController.getQuestionsByExam(questionReq, questionRes);
    
    console.log('✅ Questions retrieved:', questionsData?.length || 0);
    console.log('========================================');
    
    // Return combined data
    res.status(200).json({
      ...examData,
      questions: questionsData || []
    });
    
  } catch (error) {
    console.error('❌ Error in student exam route:', error);
    res.status(500).json({ error: error.message });
  }
});

// ✅ Submit exam (student)
router.post('/student/submit-exam/:examId', verifyToken, submitAllAnswers);

console.log('✅ Student routes loaded');

module.exports = router;