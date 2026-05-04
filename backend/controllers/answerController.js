const { db } = require('../config/firebase');

/* ==========================================
   ✅ SUBMIT SINGLE ANSWER
========================================== */
const submitAnswer = async (req, res) => {
  try {
    const { examId } = req.params;
    const { questionId, selectedAnswer, responseText } = req.body;
    const studentId = req.user.uid;

    const answerRef = db.ref(`answers/${examId}/${studentId}/${questionId}`);

    const answerData = {
      studentID: studentId,
      questionID: questionId,
      examID: examId,
      selectedAnswer: selectedAnswer || '',
      responseText: responseText || '',
      submittedAt: new Date().toISOString(),
    };

    await answerRef.set(answerData);

    res.status(200).json({
      message: 'Answer saved successfully',
      answer: answerData,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};


/* ==========================================
   ✅ SUBMIT ALL ANSWERS + GRADE (COMPLETE DEBUG VERSION)
========================================== */
const submitAllAnswers = async (req, res) => {
  try {
    const { examId } = req.params;
    const { answers } = req.body;
    const studentId = req.user.uid;

    console.log('\n========================================');
    console.log('📝 GRADING EXAM - DETAILED DEBUG');
    console.log('========================================');
    console.log('Exam ID:', examId);
    console.log('Student ID:', studentId);
    console.log('Number of answers received:', answers?.length || 0);
    console.log('Answers:', JSON.stringify(answers, null, 2));

    /* ==============================
       ✅ VALIDATE INPUT
    =============================== */
    if (!answers || !Array.isArray(answers)) {
      console.error('❌ Invalid answers format');
      return res.status(400).json({ error: 'Answers must be an array' });
    }

    /* ==============================
       ✅ SAVE ALL STUDENT ANSWERS
    =============================== */
    const updates = {};

    answers.forEach(answer => {
      const qId = answer.questionId || answer.questionID;

      updates[`answers/${examId}/${studentId}/${qId}`] = {
        studentID: studentId,
        questionID: qId,
        examID: examId,
        selectedAnswer: answer.selectedAnswer || '',
        responseText: answer.responseText || '',
        submittedAt: new Date().toISOString(),
      };
    });

    await db.ref().update(updates);
    console.log('✅ Answers saved to database');

    /* ==============================
       ✅ LOAD ALL QUESTIONS
    =============================== */
    console.log('\n📚 Loading questions from database...');
    const snapshot = await db.ref('questions').once('value');
    const allQuestions = snapshot.val();

    console.log('Raw questions data:', JSON.stringify(allQuestions, null, 2));

    if (!allQuestions) {
      console.error('❌ No questions found in database!');
      return res.status(500).json({ error: 'No questions found for grading' });
    }

    console.log(`✅ Loaded ${Object.keys(allQuestions).length} total questions from database`);

    /* ==============================
       ✅ FILTER QUESTIONS FOR THIS EXAM
    =============================== */
    const examQuestions = {};
    let examQuestionCount = 0;

    Object.keys(allQuestions).forEach(qId => {
      const question = allQuestions[qId];
      console.log(`\n🔍 Checking question ${qId}:`);
      console.log('  Question examID:', question.examID);
      console.log('  Target examID:', examId);
      console.log('  Match:', question.examID === examId);
      
      if (question.examID === examId) {
        examQuestions[qId] = question;
        examQuestionCount++;
        console.log('  ✅ INCLUDED in grading');
      } else {
        console.log('  ⏭️  SKIPPED (different exam)');
      }
    });

    console.log(`\n✅ Found ${examQuestionCount} questions for exam ${examId}`);

    if (examQuestionCount === 0) {
      console.error('❌ No questions found for this exam!');
      return res.status(500).json({ 
        error: 'No questions found for this exam',
        examId,
        totalQuestionsInDB: Object.keys(allQuestions).length
      });
    }

    /* ==============================
       ✅ GRADE EACH QUESTION
    =============================== */
    let totalScore = 0;
    let totalPossible = 0;
    const gradingDetails = [];

    console.log('\n========================================');
    console.log('🎯 STARTING GRADING PROCESS');
    console.log('========================================');

    Object.keys(examQuestions).forEach((qId, index) => {
      const question = examQuestions[qId];

      console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`📝 QUESTION ${index + 1} (ID: ${qId})`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log('Question text:', question.questionText);
      console.log('Question type:', question.questionType);
      console.log('Marks:', question.marks);
      console.log('Options:', JSON.stringify(question.options));
      console.log('Correct answer:', question.correctAnswer);

      const marks = parseInt(question.marks || 0);
      totalPossible += marks;

      // ✅ FIND STUDENT'S ANSWER
      const studentAnswer = answers.find(a => {
        const aId = a.questionId || a.questionID;
        console.log(`  Checking answer ID: ${aId} === ${qId}?`, aId === qId);
        return aId === qId;
      });

      if (!studentAnswer) {
        console.log('❌ NO ANSWER PROVIDED BY STUDENT');
        gradingDetails.push({
          questionId: qId,
          questionText: question.questionText,
          questionType: question.questionType,
          status: '❌ No answer',
          scored: 0,
          possible: marks,
          studentAnswer: null,
          correctAnswer: question.correctAnswer
        });
        return;
      }

      // ✅ GET STUDENT'S RESPONSE
      const studentResponse = (
        studentAnswer.selectedAnswer ||
        studentAnswer.responseText ||
        ''
      ).toString().trim();

      const correctAnswer = (question.correctAnswer || '').toString().trim();

      console.log('\n🎓 COMPARING ANSWERS:');
      console.log('  Student gave:', `"${studentResponse}"`);
      console.log('  Correct is:', `"${correctAnswer}"`);
      console.log('  Student gave (lowercase):', `"${studentResponse.toLowerCase()}"`);
      console.log('  Correct is (lowercase):', `"${correctAnswer.toLowerCase()}"`);

      let isCorrect = false;
      let matchReason = '';

      /* ==============================
         ✅ GRADING LOGIC
      =============================== */
      if (question.questionType === 'multiple-choice') {
        console.log('\n🔍 MULTIPLE CHOICE GRADING:');
        
        // METHOD 1: Direct text match
        if (studentResponse.toLowerCase() === correctAnswer.toLowerCase()) {
          isCorrect = true;
          matchReason = 'Direct text match';
          console.log('✅ METHOD 1: Direct match - PASS');
        } 
        // METHOD 2: Student selected letter (A, B, C, D)
        else if (/^[A-Da-d]$/.test(studentResponse)) {
          console.log('  Student selected letter:', studentResponse);
          const letterIndex = studentResponse.toUpperCase().charCodeAt(0) - 65;
          console.log('  Letter index:', letterIndex);
          
          if (question.options && question.options[letterIndex]) {
            const selectedOptionText = question.options[letterIndex].trim();
            console.log('  Letter maps to:', `"${selectedOptionText}"`);
            console.log('  Comparing with correct:', `"${correctAnswer}"`);
            
            if (selectedOptionText.toLowerCase() === correctAnswer.toLowerCase()) {
              isCorrect = true;
              matchReason = `Letter ${studentResponse} → "${selectedOptionText}"`;
              console.log('✅ METHOD 2: Letter to text - PASS');
            } else {
              console.log('❌ METHOD 2: Letter to text - FAIL');
            }
          } else {
            console.log('❌ METHOD 2: Invalid letter index');
          }
        }
        // METHOD 3: Correct answer is letter, student gave text
        else if (/^[A-Da-d]$/.test(correctAnswer)) {
          console.log('  Correct answer is letter:', correctAnswer);
          const correctLetterIndex = correctAnswer.toUpperCase().charCodeAt(0) - 65;
          console.log('  Letter index:', correctLetterIndex);
          
          if (question.options && question.options[correctLetterIndex]) {
            const correctOptionText = question.options[correctLetterIndex].trim();
            console.log('  Letter maps to:', `"${correctOptionText}"`);
            console.log('  Comparing with student:', `"${studentResponse}"`);
            
            if (studentResponse.toLowerCase() === correctOptionText.toLowerCase()) {
              isCorrect = true;
              matchReason = `Text matches letter ${correctAnswer}`;
              console.log('✅ METHOD 3: Text to letter - PASS');
            } else {
              console.log('❌ METHOD 3: Text to letter - FAIL');
            }
          } else {
            console.log('❌ METHOD 3: Invalid letter index');
          }
        }
        // METHOD 4: Index matching
        else if (question.options && Array.isArray(question.options)) {
          console.log('  Trying index matching...');
          const studentIndex = question.options.findIndex(
            opt => opt && opt.trim().toLowerCase() === studentResponse.toLowerCase()
          );
          const correctIndex = question.options.findIndex(
            opt => opt && opt.trim().toLowerCase() === correctAnswer.toLowerCase()
          );
          
          console.log('  Student option index:', studentIndex);
          console.log('  Correct option index:', correctIndex);
          
          if (studentIndex !== -1 && correctIndex !== -1 && studentIndex === correctIndex) {
            isCorrect = true;
            matchReason = 'Same option index';
            console.log('✅ METHOD 4: Index match - PASS');
          } else {
            console.log('❌ METHOD 4: Index match - FAIL');
          }
        }
      }
      else if (question.questionType === 'true-false') {
        console.log('\n🔍 TRUE/FALSE GRADING:');
        isCorrect = studentResponse.toLowerCase() === correctAnswer.toLowerCase();
        matchReason = isCorrect ? 'True/False match' : 'True/False mismatch';
        console.log(isCorrect ? '✅ PASS' : '❌ FAIL');
      }
      else if (question.questionType === 'short-answer') {
        console.log('\n🔍 SHORT ANSWER GRADING:');
        const studentLower = studentResponse.toLowerCase();
        const correctLower = correctAnswer.toLowerCase();
        
        // Exact match
        if (studentLower === correctLower) {
          isCorrect = true;
          matchReason = 'Exact match';
          console.log('✅ Exact match - PASS');
        } else {
          // Keyword matching
          const correctWords = correctLower.split(/\s+/).filter(w => w.length > 2);
          const studentWords = studentLower.split(/\s+/);
          
          console.log('  Correct keywords:', correctWords);
          console.log('  Student words:', studentWords);
          
          const matchedWords = correctWords.filter(word =>
            studentWords.some(sw => sw.includes(word) || word.includes(sw))
          );
          
          console.log('  Matched keywords:', matchedWords);
          
          if (matchedWords.length === correctWords.length && correctWords.length > 0) {
            isCorrect = true;
            matchReason = 'Keyword match';
            console.log('✅ Keyword match - PASS');
          } else {
            matchReason = 'Missing keywords';
            console.log('❌ Incomplete match - FAIL');
          }
        }
      }

      /* ==============================
         ✅ AWARD MARKS
      =============================== */
      console.log('\n🏆 RESULT:');
      if (isCorrect) {
        totalScore += marks;
        console.log(`✅ CORRECT! Awarded ${marks} marks`);
        console.log(`   Reason: ${matchReason}`);
        
        gradingDetails.push({
          questionId: qId,
          questionText: question.questionText,
          questionType: question.questionType,
          status: '✅ Correct',
          scored: marks,
          possible: marks,
          studentAnswer: studentResponse,
          correctAnswer: correctAnswer,
          reason: matchReason
        });
      } else {
        console.log(`❌ INCORRECT! No marks awarded`);
        console.log(`   Student: "${studentResponse}"`);
        console.log(`   Correct: "${correctAnswer}"`);
        
        gradingDetails.push({
          questionId: qId,
          questionText: question.questionText,
          questionType: question.questionType,
          status: '❌ Incorrect',
          scored: 0,
          possible: marks,
          studentAnswer: studentResponse,
          correctAnswer: correctAnswer,
          reason: 'No match found'
        });
      }
    });

    /* ==============================
       ✅ CALCULATE FINAL GRADE
    =============================== */
    console.log('\n========================================');
    console.log('📊 FINAL GRADING SUMMARY');
    console.log('========================================');
    console.log('Total Score:', totalScore);
    console.log('Total Possible:', totalPossible);
    console.log('Grading Details:');
    gradingDetails.forEach((detail, idx) => {
      console.log(`\nQ${idx + 1}:`);
      console.log('  Status:', detail.status);
      console.log('  Student:', detail.studentAnswer);
      console.log('  Correct:', detail.correctAnswer);
      console.log('  Scored:', `${detail.scored}/${detail.possible}`);
      if (detail.reason) console.log('  Reason:', detail.reason);
    });

    const percentage = totalPossible > 0 ? (totalScore / totalPossible) * 100 : 0;

    let grade = 'F';
    if (percentage >= 90) grade = 'A+';
    else if (percentage >= 85) grade = 'A';
    else if (percentage >= 80) grade = 'A-';
    else if (percentage >= 75) grade = 'B+';
    else if (percentage >= 70) grade = 'B';
    else if (percentage >= 65) grade = 'B-';
    else if (percentage >= 60) grade = 'C+';
    else if (percentage >= 50) grade = 'C';
    else if (percentage >= 45) grade = 'D';

    const resultData = {
      studentID: studentId,
      examID: examId,
      score: totalScore,
      totalPossible,
      percentage: Math.round(percentage * 100) / 100,
      grade,
      passed: percentage >= 50,
      submittedAt: new Date().toISOString(),
    };

    await db.ref(`results/${examId}/${studentId}`).set(resultData);

    console.log('\n✅ Result saved:', resultData);
    console.log('========================================\n');

    res.status(200).json({
      message: '✅ Exam submitted and graded successfully',
      result: resultData,
      debug: {
        gradingDetails,
        totalQuestions: gradingDetails.length,
        correctAnswers: gradingDetails.filter(d => d.scored > 0).length,
        incorrectAnswers: gradingDetails.filter(d => d.scored === 0).length
      }
    });

  } catch (error) {
    console.error('\n========================================');
    console.error('❌ GRADING ERROR');
    console.error('========================================');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    res.status(500).json({ error: error.message });
  }
};


/* ==========================================
   ✅ GET STUDENT ANSWERS
========================================== */
const getStudentAnswers = async (req, res) => {
  try {
    const { examId } = req.params;
    const studentId = req.user.uid;

    const snapshot = await db.ref(`answers/${examId}/${studentId}`).once('value');
    res.status(200).json(snapshot.val() || {});

  } catch (error) {
    console.error('Error getting student answers:', error);
    res.status(500).json({ error: error.message });
  }
};


/* ==========================================
   ✅ GET EXAM RESULTS (INSTRUCTOR)
========================================== */
const getExamResults = async (req, res) => {
  try {
    const { examId } = req.params;
    const snapshot = await db.ref(`results/${examId}`).once('value');
    const results = snapshot.val();

    if (!results) return res.status(200).json([]);

    const resultList = [];

    for (const [studentId, result] of Object.entries(results)) {
      const userSnapshot = await db.ref(`users/${studentId}/name`).once('value');
      resultList.push({
        ...result,
        studentName: userSnapshot.val() || 'Unknown',
      });
    }

    res.status(200).json(resultList);

  } catch (error) {
    console.error('Error getting exam results:', error);
    res.status(500).json({ error: error.message });
  }
};


/* ==========================================
   ✅ GET STUDENT RESULTS
========================================== */
const getStudentResults = async (req, res) => {
  try {
    const studentId = req.user.uid;
    const snapshot = await db.ref('results').once('value');
    const allResults = snapshot.val();

    if (!allResults) return res.status(200).json([]);

    const studentResults = [];

    for (const [examId, examResults] of Object.entries(allResults)) {
      if (examResults[studentId]) {
        const examSnapshot = await db.ref(`exams/${examId}/title`).once('value');
        studentResults.push({
          ...examResults[studentId],
          examTitle: examSnapshot.val() || 'Unknown Exam',
        });
      }
    }

    res.status(200).json(studentResults);

  } catch (error) {
    console.error('Error getting student results:', error);
    res.status(500).json({ error: error.message });
  }
};


module.exports = {
  submitAnswer,
  submitAllAnswers,
  getStudentAnswers,
  getExamResults,
  getStudentResults
};