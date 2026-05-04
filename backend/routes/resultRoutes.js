const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole } = require('../middleware/auth');
const db = require('../config/firebase');

// Get results for specific exam
router.get('/exam/:examId', verifyToken, verifyRole('instructor', 'admin'), async (req, res) => {
  try {
    const { examId } = req.params;
    const instructorId = req.user.userId || req.user.uid;

    // Verify exam belongs to instructor
    const examRef = db.collection('exams').doc(examId);
    const examDoc = await examRef.get();

    if (!examDoc.exists) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    const examData = examDoc.data();
    if (examData.instructorID !== instructorId) {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    // Get submissions
    const submissionsSnapshot = await db.collection('submissions')
      .where('examID', '==', examId)
      .orderBy('submittedAt', 'desc')
      .get();

    const results = [];
    
    for (const doc of submissionsSnapshot.docs) {
      const submissionData = doc.data();
      
      // Get student info
      const userDoc = await db.collection('users').doc(submissionData.studentID).get();
      const userData = userDoc.exists ? userDoc.data() : {};

      results.push({
        submissionID: doc.id,
        score: submissionData.score || 0,
        answers: submissionData.answers || [],
        submittedAt: submissionData.submittedAt,
        studentName: userData.name || 'Unknown',
        studentEmail: userData.email || 'Unknown'
      });
    }

    res.json(results);

  } catch (error) {
    console.error('❌ Error fetching results:', error);
    res.status(500).json({ error: 'Failed to fetch results', details: error.message });
  }
});

module.exports = router;