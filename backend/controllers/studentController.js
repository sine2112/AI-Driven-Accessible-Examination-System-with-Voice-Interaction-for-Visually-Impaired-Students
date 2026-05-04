const { db } = require('../config/firebase');

const getExamForStudent = async (req, res) => {
  try {
    const { examId } = req.params;
    const studentId = req.user?.uid;

    console.log('========================================');
    console.log('🎓 STUDENT EXAM REQUEST');
    console.log('Student ID:', studentId);
    console.log('Exam ID:', examId);
    console.log('========================================');

    if (!studentId) {
      return res.status(401).json({ error: 'Unauthorized - No user ID' });
    }

    const examSnapshot = await db.ref(`exams/${examId}`).once('value');
    const examData = examSnapshot.val();

    if (!examData) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    console.log('✅ Exam found:', examData.title);

    const resultSnapshot = await db.ref(`results/${examId}/${studentId}`).once('value');
    const existingResult = resultSnapshot.val();

    if (existingResult) {
      return res.status(400).json({ 
        error: 'You have already taken this exam',
        result: existingResult 
      });
    }

    const questionsSnapshot = await db.ref('questions')
      .orderByChild('examID')
      .equalTo(examId)
      .once('value');

    const questionsData = questionsSnapshot.val();

    let questions = [];
    if (questionsData) {
      questions = Object.keys(questionsData).map(key => {
        const q = questionsData[key];
        return {
          questionID: key,
          questionId: key,
          _id: key,
          id: key,
          questionText: q.questionText,
          questionType: q.questionType,
          options: q.options || [],
          marks: q.marks || 1,
          imageURL: q.imageURL || null,
          createdAt: q.createdAt || 0
        };
      });

      questions.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    }

    console.log(`✅ Returning ${questions.length} questions`);

    res.json({
      _id: examId,
      examID: examId,
      id: examId,
      title: examData.title,
      description: examData.description || '',
      duration: examData.duration,
      totalMarks: examData.totalMarks,
      questions: questions
    });

  } catch (error) {
    console.error('❌ ERROR in getExamForStudent:', error);
    res.status(500).json({ 
      error: 'Server error', 
      details: error.message 
    });
  }
};

const submitExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const { answers } = req.body;
    const studentId = req.user?.uid;

    console.log('========================================');
    console.log('📤 STUDENT EXAM SUBMISSION');
    console.log('Student ID:', studentId);
    console.log('Exam ID:', examId);
    console.log('Answers count:', answers?.length);
    console.log('========================================');

    if (!studentId) {
      return res.status(401).json({ error: 'Unauthorized - No user ID' });
    }

    const examSnapshot = await db.ref(`exams/${examId}`).once('value');
    const examData = examSnapshot.val();

    if (!examData) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    const questionsSnapshot = await db.ref('questions')
      .orderByChild('examID')
      .equalTo(examId)
      .once('value');

    const questionsData = questionsSnapshot.val();

    if (!questionsData) {
      return res.status(404).json({ error: 'No questions found for this exam' });
    }

    const answersToSave = {};
    answers.forEach(ans => {
      answersToSave[`answers/${examId}/${studentId}/${ans.questionID}`] = {
        studentID: studentId,
        questionID: ans.questionID,
        examID: examId,
        answer: ans.answer || '',
        submittedAt: new Date().toISOString(),
      };
    });

    await db.ref().update(answersToSave);

    let totalScore = 0;
    let totalPossible = 0;

    Object.values(questionsData).forEach(question => {
      totalPossible += question.marks || 1;
      
      const studentAnswer = answers.find(a => a.questionID === question.questionID);
      
      if (studentAnswer) {
        const given = (studentAnswer.answer || '').trim().toLowerCase();
        const correct = (question.correctAnswer || '').trim().toLowerCase();
        
        if (given === correct) {
          totalScore += question.marks || 1;
        }
      }
    });

    const percentage = totalPossible > 0 ? (totalScore / totalPossible) * 100 : 0;
    const passed = percentage >= 40;

    const resultData = {
      studentID: studentId,
      examID: examId,
      score: totalScore,
      totalMarks: totalPossible,
      percentage: Math.round(percentage * 100) / 100,
      passed: passed,
      submittedAt: new Date().toISOString(),
    };

    await db.ref(`results/${examId}/${studentId}`).set(resultData);

    console.log('✅ Exam submitted. Score:', totalScore, '/', totalPossible);

    res.json({
      success: true,
      score: totalScore,
      totalMarks: totalPossible,
      percentage: Math.round(percentage),
      passed: passed
    });

  } catch (error) {
    console.error('❌ Error submitting exam:', error);
    res.status(500).json({ 
      error: 'Server error', 
      details: error.message 
    });
  }
};

module.exports = {
  getExamForStudent,
  submitExam
};