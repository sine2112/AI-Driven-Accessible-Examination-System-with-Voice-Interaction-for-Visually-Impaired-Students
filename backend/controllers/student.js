const { db } = require('../config/firebase');

// Get exam for taking (with questions)
const getExamForTaking = async (req, res) => {
  try {
    const { examId } = req.params;
    const studentId = req.user.uid;

    console.log('========================================');
    console.log('📖 STUDENT FETCHING EXAM');
    console.log('Exam ID:', examId);
    console.log('Student ID:', studentId);
    console.log('========================================');

    // Get exam data
    console.log('Fetching exam data...');
    const examSnapshot = await db.ref(`exams/${examId}`).once('value');
    const examData = examSnapshot.val();

    if (!examData) {
      console.log('❌ EXAM NOT FOUND');
      return res.status(404).json({ error: 'Exam not found' });
    }

    console.log('✅ Exam found:', examData.title);

    if (!examData.isActive) {
      console.log('❌ EXAM NOT ACTIVE');
      return res.status(403).json({ error: 'This exam is not currently active' });
    }

    // Get ALL questions from database
    console.log('Fetching ALL questions...');
    const allQuestionsSnapshot = await db.ref('questions').once('value');
    const allQuestionsData = allQuestionsSnapshot.val();
    
    console.log('Total questions in database:', allQuestionsData ? Object.keys(allQuestionsData).length : 0);

    // Filter questions for this exam
    let questions = [];
    
    if (allQuestionsData) {
      Object.keys(allQuestionsData).forEach(questionKey => {
        const question = allQuestionsData[questionKey];
        
        console.log(`Question ${questionKey}: examID="${question.examID}" vs requested="${examId}"`);
        
        // Match questions to this exam
        if (question.examID === examId) {
          console.log(`✅ MATCH! Adding question ${questionKey}`);
          questions.push({
            questionID: questionKey,
            id: questionKey,
            questionText: question.questionText,
            type: question.type,
            options: question.options || [],
            marks: question.marks,
            createdAt: question.createdAt
          });
        }
      });
    }

    console.log('Questions found for this exam:', questions.length);

    if (questions.length === 0) {
      console.log('❌ NO QUESTIONS FOUND');
      return res.status(404).json({ 
        error: 'This exam has no questions. Please contact your instructor.'
      });
    }

    // Sort questions
    questions.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

    console.log('✅ SUCCESS - Returning', questions.length, 'questions');
    console.log('========================================');

    res.json({
      examID: examId,
      id: examId,
      title: examData.title,
      description: examData.description || '',
      duration: examData.duration,
      totalMarks: examData.totalMarks,
      questions: questions
    });

  } catch (error) {
    console.error('❌ ERROR:', error);
    res.status(500).json({ 
      error: 'Failed to fetch exam', 
      details: error.message 
    });
  }
};

// Submit exam
const submitExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const { answers } = req.body;
    const studentId = req.user.uid;

    console.log('📝 Student submitting exam:', examId);

    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({ error: 'Invalid answers format' });
    }

    // Get exam
    const examSnapshot = await db.ref(`exams/${examId}`).once('value');
    const examData = examSnapshot.val();

    if (!examData) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    // Get all questions
    const allQuestionsSnapshot = await db.ref('questions').once('value');
    const allQuestionsData = allQuestionsSnapshot.val();

    if (!allQuestionsData) {
      return res.status(404).json({ error: 'Questions not found' });
    }

    // Filter questions for this exam
    const questionsData = {};
    Object.keys(allQuestionsData).forEach(key => {
      if (allQuestionsData[key].examID === examId) {
        questionsData[key] = allQuestionsData[key];
      }
    });

    // Calculate score
    let totalScore = 0;
    const gradedAnswers = [];

    answers.forEach(studentAnswer => {
      const question = questionsData[studentAnswer.questionID];
      
      if (question) {
        const studentAns = (studentAnswer.answer || '').trim().toLowerCase();
        const correctAns = (question.correctAnswer || '').trim().toLowerCase();
        const isCorrect = studentAns === correctAns;
        
        const marks = isCorrect ? question.marks : 0;
        totalScore += marks;

        gradedAnswers.push({
          questionID: studentAnswer.questionID,
          questionText: question.questionText,
          studentAnswer: studentAnswer.answer,
          correctAnswer: question.correctAnswer,
          isCorrect,
          marks: question.marks,
          earnedMarks: marks
        });
      }
    });

    // Get student info
    const userSnapshot = await db.ref(`users/${studentId}`).once('value');
    const userData = userSnapshot.val();

    // Save submission
    const submissionData = {
      examID: examId,
      examTitle: examData.title,
      studentID: studentId,
      studentName: userData?.name || 'Unknown',
      studentEmail: userData?.email || 'Unknown',
      score: totalScore,
      totalMarks: examData.totalMarks,
      answers: gradedAnswers,
      submittedAt: Date.now()
    };

    const submissionRef = db.ref('submissions').push();
    await submissionRef.set(submissionData);

    console.log('✅ Exam submitted. Score:', totalScore);

    res.json({
      message: 'Exam submitted successfully',
      submissionID: submissionRef.key,
      score: totalScore,
      totalMarks: examData.totalMarks,
      percentage: ((totalScore / examData.totalMarks) * 100).toFixed(2),
      passed: (totalScore / examData.totalMarks) >= 0.5
    });

  } catch (error) {
    console.error('❌ Error submitting exam:', error);
    res.status(500).json({ error: 'Failed to submit exam', details: error.message });
  }
};

module.exports = {
  getExamForTaking,
  submitExam
};