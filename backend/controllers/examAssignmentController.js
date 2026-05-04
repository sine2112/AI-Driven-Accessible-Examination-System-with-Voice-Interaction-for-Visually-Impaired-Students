const { db } = require('../config/firebase');

// Helper: normalize exam object to always have examId
const normalizeExam = (exam, fallbackKey) => {
  if (!exam) return null;
  return {
    ...exam,
    examId: exam.examId || exam.examID || fallbackKey,
  };
};

// ── ADMIN: Assign exam directly ───────────────────────────────────────────────
const assignExamToStudent = async (req, res) => {
  try {
    const { studentId, examId } = req.body;
    const adminId = req.user.uid;

    if (!studentId || !examId) {
      return res.status(400).json({ error: 'studentId and examId required' });
    }

    const assignmentId  = `${studentId}_${examId}`;
    const studentSnap   = await db.ref(`users/${studentId}`).once('value');
    const studentData   = studentSnap.val() || {};
    const examSnap      = await db.ref(`exams/${examId}`).once('value');
    const examData      = examSnap.val() || {};

    const assignment = {
      assignmentId,
      studentId,
      studentName:  studentData.name  || 'Unknown',
      studentEmail: studentData.email || '',
      examId,
      examTitle:    examData.title    || 'Unknown Exam',
      assignedBy:   adminId,
      status:       'approved',
      assignedAt:   new Date().toISOString(),
      requestedAt:  new Date().toISOString(),
    };

    await db.ref(`examAssignments/${assignmentId}`).set(assignment);
    console.log(`✅ Exam ${examId} directly assigned to ${studentId}`);
    res.json({ message: 'Exam assigned successfully', assignment });
  } catch (error) {
    console.error('assignExamToStudent error:', error);
    res.status(500).json({ error: error.message });
  }
};

// ── STUDENT: Get approved exams ───────────────────────────────────────────────
const getStudentAssignedExams = async (req, res) => {
  try {
    const studentId = req.user.uid;

    const snap = await db
      .ref('examAssignments')
      .orderByChild('studentId')
      .equalTo(studentId)
      .once('value');

    const assignments = snap.val() || {};
    const approved    = Object.values(assignments).filter(a => a.status === 'approved');

    if (approved.length === 0) return res.json([]);

    const examPromises = approved.map(async (a) => {
      const examSnap = await db.ref(`exams/${a.examId}`).once('value');
      const raw      = examSnap.val();
      if (!raw) return null;
      const exam = normalizeExam(raw, a.examId);
      return {
        ...exam,
        assignmentId: a.assignmentId,
        assignedAt:   a.assignedAt || a.requestedAt,
        status:       a.status,
      };
    });

    const exams = (await Promise.all(examPromises)).filter(Boolean);
    res.json(exams);
  } catch (error) {
    console.error('getStudentAssignedExams error:', error);
    res.status(500).json({ error: error.message });
  }
};

// ── STUDENT: Get ALL requests ─────────────────────────────────────────────────
const getStudentAllRequests = async (req, res) => {
  try {
    const studentId = req.user.uid;

    const snap = await db
      .ref('examAssignments')
      .orderByChild('studentId')
      .equalTo(studentId)
      .once('value');

    const assignments = snap.val() || {};
    res.json(Object.values(assignments));
  } catch (error) {
    console.error('getStudentAllRequests error:', error);
    res.status(500).json({ error: error.message });
  }
};

// ── STUDENT: Request access ───────────────────────────────────────────────────
const requestExamAccess = async (req, res) => {
  try {
    const { examId } = req.body;
    const studentId  = req.user.uid;

    if (!examId) {
      return res.status(400).json({ error: 'examId is required' });
    }

    const assignmentId = `${studentId}_${examId}`;
    const existingSnap = await db.ref(`examAssignments/${assignmentId}`).once('value');

    if (existingSnap.exists()) {
      const existing = existingSnap.val();
      if (existing.status === 'approved') {
        return res.status(400).json({ error: 'You already have access to this exam.' });
      }
      if (existing.status === 'pending') {
        return res.status(400).json({ error: 'Request already pending.' });
      }
    }

    const studentSnap = await db.ref(`users/${studentId}`).once('value');
    const studentData = studentSnap.val() || {};
    const examSnap    = await db.ref(`exams/${examId}`).once('value');
    const examRaw     = examSnap.val();

    if (!examRaw) {
      return res.status(404).json({ error: 'Exam not found.' });
    }

    const request = {
      assignmentId,
      studentId,
      studentName:  studentData.name  || 'Unknown',
      studentEmail: studentData.email || '',
      examId,
      examTitle:    examRaw.title,
      status:       'pending',
      requestedAt:  new Date().toISOString(),
      assignedBy:   null,
    };

    await db.ref(`examAssignments/${assignmentId}`).set(request);
    console.log(`📋 Student ${studentId} requested exam ${examId}`);
    res.json({ message: 'Request submitted! Waiting for admin approval.', request });
  } catch (error) {
    console.error('requestExamAccess error:', error);
    res.status(500).json({ error: error.message });
  }
};

// ── ADMIN: Get pending requests ───────────────────────────────────────────────
const getPendingRequests = async (req, res) => {
  try {
    const snap = await db
      .ref('examAssignments')
      .orderByChild('status')
      .equalTo('pending')
      .once('value');

    const requests = snap.val() || {};
    res.json(Object.values(requests));
  } catch (error) {
    console.error('getPendingRequests error:', error);
    res.status(500).json({ error: error.message });
  }
};

// ── ADMIN: Approve or Reject ──────────────────────────────────────────────────
const approveOrRejectRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { action }    = req.body;
    const adminId       = req.user.uid;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Action must be approve or reject' });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    await db.ref(`examAssignments/${requestId}`).update({
      status:     newStatus,
      reviewedBy: adminId,
      reviewedAt: new Date().toISOString(),
    });

    console.log(`✅ Request ${requestId} → ${newStatus}`);
    res.json({ message: `Request ${newStatus}`, status: newStatus });
  } catch (error) {
    console.error('approveOrRejectRequest error:', error);
    res.status(500).json({ error: error.message });
  }
};

// ── STUDENT: Available exams with access status ───────────────────────────────
const getAvailableExams = async (req, res) => {
  try {
    const studentId = req.user.uid;

    // ✅ Get ALL exams (not filtered by status field since old exams lack it)
    const examsSnap = await db.ref('exams').once('value');
    const examsRaw  = examsSnap.val() || {};

    // Normalize and filter active exams
    const exams = Object.entries(examsRaw)
      .map(([key, val]) => normalizeExam(val, key))
      .filter(e => e && e.isActive !== false);

    // Get student's assignments
    const assignSnap = await db
      .ref('examAssignments')
      .orderByChild('studentId')
      .equalTo(studentId)
      .once('value');

    const assignments = assignSnap.val() || {};
    const statusMap   = {};
    Object.values(assignments).forEach(a => {
      statusMap[a.examId] = a.status;
    });

    const examList = exams.map(exam => ({
      ...exam,
      accessStatus: statusMap[exam.examId] || 'none',
    }));

    res.json(examList);
  } catch (error) {
    console.error('getAvailableExams error:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  assignExamToStudent,
  getStudentAssignedExams,
  getStudentAllRequests,
  requestExamAccess,
  getPendingRequests,
  approveOrRejectRequest,
  getAvailableExams,
};
