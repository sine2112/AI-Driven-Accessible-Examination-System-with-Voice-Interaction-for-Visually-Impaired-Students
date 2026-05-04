const { db } = require('../config/firebase');

const createExam = async (req, res) => {
  try {
    console.log('📝 Creating exam...');
    const { title, description, duration, totalMarks, isActive } = req.body;
    const instructorId = req.user.uid;

    if (!title || !duration || !totalMarks) {
      return res.status(400).json({ error: 'Title, duration, and total marks are required' });
    }

    const examData = {
      title,
      description: description || '',
      duration: parseInt(duration),
      totalMarks: parseInt(totalMarks),
      isActive: isActive !== undefined ? isActive : true,
      instructorID: instructorId,
      createdAt: Date.now()
    };

    const examRef = db.ref('exams').push();
    await examRef.set(examData);

    console.log('✅ Exam created with ID:', examRef.key);

    res.status(201).json({
      message: 'Exam created successfully',
      examID: examRef.key,
      id: examRef.key,
      ...examData
    });

  } catch (error) {
    console.error('❌ Error creating exam:', error);
    res.status(500).json({ error: 'Failed to create exam', details: error.message });
  }
};

const getAllExams = async (req, res) => {
  try {
    const examsSnapshot = await db.ref('exams').once('value');
    const examsData = examsSnapshot.val();

    if (!examsData) {
      return res.json([]);
    }

    const exams = Object.keys(examsData).map(key => ({
      examID: key,
      id: key,
      ...examsData[key]
    }));

    exams.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    res.json(exams);

  } catch (error) {
    console.error('❌ Error fetching exams:', error);
    res.status(500).json({ error: 'Failed to fetch exams' });
  }
};

const getInstructorExams = async (req, res) => {
  try {
    const instructorId = req.user.uid;

    const examsSnapshot = await db.ref('exams')
      .orderByChild('instructorID')
      .equalTo(instructorId)
      .once('value');

    const examsData = examsSnapshot.val();

    if (!examsData) {
      return res.json([]);
    }

    const exams = Object.keys(examsData).map(key => ({
      examID: key,
      id: key,
      ...examsData[key]
    }));

    exams.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    res.json(exams);

  } catch (error) {
    console.error('❌ Error fetching instructor exams:', error);
    res.status(500).json({ error: 'Failed to fetch exams' });
  }
};

const getExamById = async (req, res) => {
  try {
    const { examId } = req.params;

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
    const questions = questionsData 
      ? Object.keys(questionsData).map(key => ({
          questionID: key,
          id: key,
          ...questionsData[key]
        }))
      : [];

    questions.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

    res.json({
      examID: examId,
      id: examId,
      ...examData,
      questions
    });

  } catch (error) {
    console.error('❌ Error fetching exam:', error);
    res.status(500).json({ error: 'Failed to fetch exam details' });
  }
};

const updateExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const instructorId = req.user.uid;
    const { title, description, duration, totalMarks, isActive } = req.body;

    const examSnapshot = await db.ref(`exams/${examId}`).once('value');
    const examData = examSnapshot.val();

    if (!examData) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    if (examData.instructorID !== instructorId) {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    const updateData = {
      title: title || examData.title,
      description: description !== undefined ? description : examData.description,
      duration: duration !== undefined ? parseInt(duration) : examData.duration,
      totalMarks: totalMarks !== undefined ? parseInt(totalMarks) : examData.totalMarks,
      isActive: isActive !== undefined ? isActive : examData.isActive,
      updatedAt: Date.now()
    };

    await db.ref(`exams/${examId}`).update(updateData);

    res.json({
      message: 'Exam updated successfully',
      examID: examId,
      ...updateData
    });

  } catch (error) {
    console.error('❌ Error updating exam:', error);
    res.status(500).json({ error: 'Failed to update exam' });
  }
};

const deleteExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const instructorId = req.user.uid;

    const examSnapshot = await db.ref(`exams/${examId}`).once('value');
    const examData = examSnapshot.val();

    if (!examData) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    if (examData.instructorID !== instructorId) {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    const questionsSnapshot = await db.ref('questions')
      .orderByChild('examID')
      .equalTo(examId)
      .once('value');

    const questionsData = questionsSnapshot.val();
    
    if (questionsData) {
      const deletePromises = Object.keys(questionsData).map(key => 
        db.ref(`questions/${key}`).remove()
      );
      await Promise.all(deletePromises);
    }

    await db.ref(`exams/${examId}`).remove();

    res.json({ message: 'Exam deleted successfully' });

  } catch (error) {
    console.error('❌ Error deleting exam:', error);
    res.status(500).json({ error: 'Failed to delete exam' });
  }
};

const addQuestionToExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const instructorId = req.user.uid;

    console.log('========================================');
    console.log('➕ ADD QUESTION REQUEST');
    console.log('========================================');
    console.log('Exam ID:', examId);
    console.log('Instructor ID:', instructorId);
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    console.log('Content-Type:', req.headers['content-type']);
    console.log('========================================');

    const { questionText, questionType, options, correctAnswer, marks } = req.body;

    // DETAILED VALIDATION WITH LOGGING
    console.log('🔍 Validating fields...');
    console.log('questionText:', questionText, '| Type:', typeof questionText, '| Truthy:', !!questionText);
    console.log('questionType:', questionType, '| Type:', typeof questionType, '| Truthy:', !!questionType);
    console.log('marks:', marks, '| Type:', typeof marks, '| Truthy:', !!marks);
    console.log('correctAnswer:', correctAnswer, '| Type:', typeof correctAnswer);
    console.log('options:', options, '| Type:', typeof options, '| IsArray:', Array.isArray(options));

    // Validation
    if (!questionText || !questionText.trim()) {
      console.error('❌ Validation failed: questionText is missing or empty');
      return res.status(400).json({ 
        error: 'Question text is required',
        received: { questionText }
      });
    }

    if (!questionType || !questionType.trim()) {
      console.error('❌ Validation failed: questionType is missing or empty');
      return res.status(400).json({ 
        error: 'Question type is required',
        received: { questionType }
      });
    }

    if (!marks || marks < 1) {
      console.error('❌ Validation failed: marks is missing or invalid');
      return res.status(400).json({ 
        error: 'Marks are required and must be at least 1',
        received: { marks }
      });
    }

    const validTypes = ['multiple-choice', 'true-false', 'short-answer'];
    if (!validTypes.includes(questionType)) {
      console.error('❌ Validation failed: invalid questionType');
      return res.status(400).json({ 
        error: 'Invalid question type. Must be: multiple-choice, true-false, or short-answer',
        received: questionType,
        validTypes: validTypes
      });
    }

    if (questionType === 'multiple-choice') {
      if (!options || !Array.isArray(options) || options.length < 2) {
        console.error('❌ Validation failed: invalid options for multiple-choice');
        return res.status(400).json({ 
          error: 'Multiple choice questions must have at least 2 options',
          received: options
        });
      }
    }

    if (!correctAnswer && questionType !== 'short-answer') {
      console.error('❌ Validation failed: correctAnswer missing');
      return res.status(400).json({ 
        error: 'Correct answer is required for this question type'
      });
    }

    // Check exam ownership
    const examSnapshot = await db.ref(`exams/${examId}`).once('value');
    const examData = examSnapshot.val();

    if (!examData) {
      console.error('❌ Exam not found:', examId);
      return res.status(404).json({ error: 'Exam not found' });
    }

    if (examData.instructorID !== instructorId) {
      console.error('❌ Unauthorized: instructor mismatch');
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    console.log('✅ All validations passed');

    // Build question data
    const questionData = {
      examID: examId,
      questionText: questionText.trim(),
      questionType: questionType.trim(),
      options: questionType === 'multiple-choice' 
        ? (options || []).filter(o => o && o.trim()) 
        : [],
      correctAnswer: (correctAnswer || '').trim(),
      marks: parseInt(marks),
      createdAt: Date.now()
    };

    console.log('💾 Saving question data:', JSON.stringify(questionData, null, 2));

    const questionRef = db.ref('questions').push();
    await questionRef.set(questionData);

    console.log('✅ Question saved successfully with ID:', questionRef.key);
    console.log('========================================');

    res.status(201).json({
      message: 'Question added successfully',
      questionID: questionRef.key,
      id: questionRef.key,
      ...questionData
    });

  } catch (error) {
    console.error('========================================');
    console.error('❌ ERROR in addQuestionToExam');
    console.error('========================================');
    console.error('Error:', error);
    console.error('Stack:', error.stack);
    console.error('========================================');
    
    res.status(500).json({ 
      error: 'Failed to add question',
      details: error.message 
    });
  }
};

const deleteQuestion = async (req, res) => {
  try {
    const { examId, questionId } = req.params;
    const instructorId = req.user.uid;

    const examSnapshot = await db.ref(`exams/${examId}`).once('value');
    const examData = examSnapshot.val();

    if (!examData) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    if (examData.instructorID !== instructorId) {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    await db.ref(`questions/${questionId}`).remove();

    res.json({ message: 'Question deleted successfully' });

  } catch (error) {
    console.error('❌ Error deleting question:', error);
    res.status(500).json({ error: 'Failed to delete question' });
  }
};

module.exports = {
  createExam,
  getAllExams,
  getExamById,
  updateExam,
  deleteExam,
  getInstructorExams,
  addQuestionToExam,
  deleteQuestion
};