const { db, bucket } = require('../config/firebase');

/* ==========================================
   ✅ ADD QUESTION (TEXT ONLY)
========================================== */
const addQuestion = async (req, res) => {
  try {
    const { examId } = req.params;
    const { questionText, questionType, options, correctAnswer, marks } = req.body;

    console.log('========================================');
    console.log('📝 ADDING QUESTION');
    console.log('========================================');
    console.log('Exam ID:', examId);
    console.log('Question Type:', questionType);
    console.log('Question Text:', questionText);
    console.log('Options received:', options);
    console.log('Correct Answer:', correctAnswer);
    console.log('Marks:', marks);

    // ✅ VALIDATION
    if (!questionText || !questionType || !correctAnswer || marks === undefined) {
      console.error('❌ Validation failed: Missing required fields');
      return res.status(400).json({ 
        error: 'All question fields are required',
        received: { questionText, questionType, correctAnswer, marks }
      });
    }

    const validTypes = ['multiple-choice', 'true-false', 'short-answer'];
    if (!validTypes.includes(questionType)) {
      console.error('❌ Invalid question type:', questionType);
      return res.status(400).json({ 
        error: 'Invalid question type',
        received: questionType,
        valid: validTypes
      });
    }

    // ✅ VALIDATE MULTIPLE CHOICE OPTIONS
    if (questionType === 'multiple-choice') {
      if (!Array.isArray(options)) {
        console.error('❌ Options is not an array:', typeof options);
        return res.status(400).json({ 
          error: 'Options must be an array',
          received: options
        });
      }

      const validOptions = options.filter(opt => opt && opt.trim().length > 0);
      
      if (validOptions.length < 2) {
        console.error('❌ Not enough valid options:', validOptions);
        return res.status(400).json({ 
          error: 'Multiple choice questions must have at least 2 non-empty options',
          received: options,
          valid: validOptions
        });
      }

      console.log('✅ Valid options:', validOptions);
    }

    // ✅ PREPARE OPTIONS BASED ON TYPE
    let finalOptions = [];
    
    if (questionType === 'multiple-choice') {
      finalOptions = options
        .filter(opt => opt && opt.trim().length > 0)
        .map(opt => opt.trim());
    } else if (questionType === 'true-false') {
      finalOptions = ['True', 'False'];
    } else {
      finalOptions = [];
    }

    // ✅ CREATE QUESTION IN FLAT STRUCTURE (for easier grading)
    const questionRef = db.ref('questions').push();
    
    const questionData = {
      questionID: questionRef.key,
      examID: examId,
      questionText: questionText.trim(),
      questionType: questionType.trim(),
      options: finalOptions,
      correctAnswer: correctAnswer.trim(),
      marks: parseInt(marks),
      imageURL: null,
      createdAt: Date.now(),
    };

    console.log('💾 Saving question data:', JSON.stringify(questionData, null, 2));

    await questionRef.set(questionData);

    console.log('✅ Question saved successfully');
    console.log('Question ID:', questionRef.key);
    console.log('Options stored:', finalOptions);
    console.log('Correct answer stored:', correctAnswer.trim());
    console.log('========================================');

    res.status(201).json({
      message: 'Question added successfully',
      question: questionData,
    });

  } catch (error) {
    console.error('========================================');
    console.error('❌ ERROR ADDING QUESTION');
    console.error('========================================');
    console.error('Error:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({ error: error.message });
  }
};


/* ==========================================
   ✅ ADD QUESTION WITH IMAGE
========================================== */
const addQuestionWithImage = async (req, res) => {
  try {
    const { examId } = req.params;
    const { questionText, questionType, options, correctAnswer, marks } = req.body;

    console.log('========================================');
    console.log('📸 ADDING QUESTION WITH IMAGE');
    console.log('========================================');
    console.log('Has file:', !!req.file);
    console.log('Question type:', questionType);

    let imageURL = null;

    // ✅ UPLOAD IMAGE IF PROVIDED
    if (req.file) {
      const fileName = `question-images/${examId}/${Date.now()}_${req.file.originalname}`;
      const file = bucket.file(fileName);
      
      console.log('📤 Uploading image:', fileName);
      
      await file.save(req.file.buffer, {
        metadata: { contentType: req.file.mimetype },
      });

      await file.makePublic();
      imageURL = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
      
      console.log('✅ Image uploaded:', imageURL);
    }

    // ✅ PARSE OPTIONS IF STRING
    let parsedOptions = [];
    
    if (questionType === 'multiple-choice') {
      if (typeof options === 'string') {
        try {
          parsedOptions = JSON.parse(options);
        } catch (e) {
          console.error('❌ Failed to parse options:', e);
          return res.status(400).json({ error: 'Invalid options format' });
        }
      } else if (Array.isArray(options)) {
        parsedOptions = options;
      }
      
      parsedOptions = parsedOptions
        .filter(opt => opt && opt.trim().length > 0)
        .map(opt => opt.trim());
        
    } else if (questionType === 'true-false') {
      parsedOptions = ['True', 'False'];
    }

    // ✅ CREATE QUESTION IN FLAT STRUCTURE
    const questionRef = db.ref('questions').push();
    
    const questionData = {
      questionID: questionRef.key,
      examID: examId,
      questionText: questionText ? questionText.trim() : '',
      questionType: questionType || 'short-answer',
      options: parsedOptions,
      correctAnswer: correctAnswer ? correctAnswer.trim() : '',
      marks: parseInt(marks),
      imageURL,
      createdAt: Date.now(),
    };

    console.log('💾 Saving question with image:', JSON.stringify(questionData, null, 2));

    await questionRef.set(questionData);

    console.log('✅ Question with image saved successfully');
    console.log('========================================');

    res.status(201).json({
      message: 'Question with image added successfully',
      question: questionData,
    });

  } catch (error) {
    console.error('========================================');
    console.error('❌ ERROR ADDING QUESTION WITH IMAGE');
    console.error('========================================');
    console.error('Error:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({ error: error.message });
  }
};


/* ==========================================
   ✅ GET QUESTIONS BY EXAM
========================================== */
const getQuestionsByExam = async (req, res) => {
  try {
    const { examId } = req.params;
    
    console.log('========================================');
    console.log('📋 FETCHING QUESTIONS FOR EXAM');
    console.log('========================================');
    console.log('Exam ID:', examId);

    // ✅ QUERY FLAT STRUCTURE BY examID
    const snapshot = await db.ref('questions')
      .orderByChild('examID')
      .equalTo(examId)
      .once('value');
    
    const questions = snapshot.val();

    if (!questions) {
      console.log('⚠️ No questions found for exam:', examId);
      return res.status(200).json([]);
    }

    const questionList = Object.keys(questions).map(key => ({
      questionID: key,
      id: key,
      ...questions[key],
    }));

    console.log(`✅ Found ${questionList.length} questions`);
    questionList.forEach((q, idx) => {
      console.log(`  Q${idx + 1}:`, {
        type: q.questionType,
        options: q.options?.length || 0,
        hasCorrectAnswer: !!q.correctAnswer
      });
    });
    console.log('========================================');

    res.status(200).json(questionList);

  } catch (error) {
    console.error('========================================');
    console.error('❌ ERROR FETCHING QUESTIONS');
    console.error('========================================');
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
};


/* ==========================================
   ✅ UPDATE QUESTION
========================================== */
const updateQuestion = async (req, res) => {
  try {
    const { examId, questionId } = req.params;
    const updates = req.body;

    console.log('========================================');
    console.log('✏️ UPDATING QUESTION');
    console.log('========================================');
    console.log('Exam ID:', examId);
    console.log('Question ID:', questionId);
    console.log('Updates:', updates);

    // ✅ VALIDATE QUESTION TYPE IF PROVIDED
    if (updates.questionType) {
      const validTypes = ['multiple-choice', 'true-false', 'short-answer'];
      if (!validTypes.includes(updates.questionType)) {
        console.error('❌ Invalid question type:', updates.questionType);
        return res.status(400).json({ 
          error: 'Invalid question type',
          valid: validTypes
        });
      }
    }

    // ✅ PROCESS OPTIONS IF PROVIDED
    if (updates.options) {
      if (!Array.isArray(updates.options)) {
        console.error('❌ Options must be an array');
        return res.status(400).json({ error: 'Options must be an array' });
      }
      
      updates.options = updates.options
        .filter(opt => opt && opt.trim().length > 0)
        .map(opt => opt.trim());
    }

    // ✅ TRIM TEXT FIELDS
    if (updates.questionText) updates.questionText = updates.questionText.trim();
    if (updates.correctAnswer) updates.correctAnswer = updates.correctAnswer.trim();
    if (updates.marks) updates.marks = parseInt(updates.marks);

    // ✅ UPDATE IN FLAT STRUCTURE
    await db.ref(`questions/${questionId}`).update(updates);
    
    console.log('✅ Question updated successfully');
    console.log('========================================');

    res.status(200).json({ 
      message: 'Question updated successfully',
      updates 
    });

  } catch (error) {
    console.error('========================================');
    console.error('❌ ERROR UPDATING QUESTION');
    console.error('========================================');
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
};


/* ==========================================
   ✅ DELETE QUESTION
========================================== */
const deleteQuestion = async (req, res) => {
  try {
    const { examId, questionId } = req.params;

    console.log('========================================');
    console.log('🗑️ DELETING QUESTION');
    console.log('========================================');
    console.log('Exam ID:', examId);
    console.log('Question ID:', questionId);

    // ✅ DELETE FROM FLAT STRUCTURE
    await db.ref(`questions/${questionId}`).remove();
    
    console.log('✅ Question deleted successfully');
    console.log('========================================');

    res.status(200).json({ message: 'Question deleted successfully' });

  } catch (error) {
    console.error('========================================');
    console.error('❌ ERROR DELETING QUESTION');
    console.error('========================================');
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
};


module.exports = { 
  addQuestion, 
  addQuestionWithImage, 
  getQuestionsByExam, 
  updateQuestion, 
  deleteQuestion 
};