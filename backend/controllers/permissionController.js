const { db } = require('../config/firebase');

/* ==========================================
   ✅ REQUEST PERMISSION (Instructor)
========================================== */
const requestPermission = async (req, res) => {
  try {
    const instructorId = req.user.uid;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'Reason is required' });
    }

    console.log('📝 Permission request from:', instructorId);

    const permissionData = {
      instructorId,
      instructorName: req.user.name || req.user.email,
      instructorEmail: req.user.email,
      reason: reason.trim(),
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };

    await db.ref(`permissions/${instructorId}`).set(permissionData);

    console.log('✅ Permission request saved');

    res.status(200).json({
      message: 'Permission request submitted successfully',
      permission: permissionData,
    });

  } catch (error) {
    console.error('❌ Error requesting permission:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   ✅ GET MY PERMISSION STATUS (Instructor)
========================================== */
const getMyPermissionStatus = async (req, res) => {
  try {
    const instructorId = req.user.uid;

    const snapshot = await db.ref(`permissions/${instructorId}`).once('value');
    const permission = snapshot.val();

    if (!permission) {
      return res.status(200).json({ status: 'none' });
    }

    res.status(200).json(permission);

  } catch (error) {
    console.error('❌ Error fetching permission status:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   ✅ GET ALL PERMISSION REQUESTS (Admin)
========================================== */
const getAllPermissionRequests = async (req, res) => {
  try {
    const snapshot = await db.ref('permissions').once('value');
    const permissions = snapshot.val();

    if (!permissions) {
      return res.status(200).json([]);
    }

    const permissionList = Object.keys(permissions).map(key => ({
      instructorId: key,
      ...permissions[key],
    }));

    res.status(200).json(permissionList);

  } catch (error) {
    console.error('❌ Error fetching permission requests:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   ✅ APPROVE PERMISSION (Admin)
========================================== */
const approvePermission = async (req, res) => {
  try {
    const { instructorId } = req.params;

    console.log('✅ Approving permission for:', instructorId);

    await db.ref(`permissions/${instructorId}`).update({
      status: 'approved',
      approvedAt: new Date().toISOString(),
      approvedBy: req.user.uid,
    });

    res.status(200).json({ message: 'Permission approved successfully' });

  } catch (error) {
    console.error('❌ Error approving permission:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   ✅ REJECT PERMISSION (Admin)
========================================== */
const rejectPermission = async (req, res) => {
  try {
    const { instructorId } = req.params;
    const { reason } = req.body;

    console.log('❌ Rejecting permission for:', instructorId);

    await db.ref(`permissions/${instructorId}`).update({
      status: 'rejected',
      rejectedAt: new Date().toISOString(),
      rejectedBy: req.user.uid,
      rejectionReason: reason || 'No reason provided',
    });

    res.status(200).json({ message: 'Permission rejected' });

  } catch (error) {
    console.error('❌ Error rejecting permission:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   🆕 NEW: STUDENT REQUESTS EXAM ACCESS FROM TEACHER
========================================== */
const requestExamAccess = async (req, res) => {
  try {
    const studentId = req.user.uid;
    const { examId } = req.body;

    if (!examId) {
      return res.status(400).json({ error: 'examId is required' });
    }

    // Get exam info
    const examSnap = await db.ref(`exams/${examId}`).once('value');
    const exam = examSnap.val();

    if (!exam) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    // Check if request already exists and is pending
    const existingSnap = await db
      .ref(`examAccessRequests/${examId}/${studentId}`)
      .once('value');
    const existing = existingSnap.val();

    if (existing && existing.status === 'pending') {
      return res.status(400).json({ error: 'Request already pending' });
    }

    // Save request - teacher is instructorID of the exam
    const requestData = {
      studentId,
      studentName: req.user.name || req.user.email,
      studentEmail: req.user.email,
      examId,
      examTitle: exam.title,
      teacherId: exam.instructorID,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };

    await db
      .ref(`examAccessRequests/${examId}/${studentId}`)
      .set(requestData);

    console.log('✅ Exam access request saved for teacher:', exam.instructorID);

    res.status(200).json({
      message: 'Request sent to teacher successfully',
      request: requestData,
    });

  } catch (error) {
    console.error('❌ Error requesting exam access:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   🆕 NEW: GET STUDENT OWN REQUESTS
========================================== */
const getMyExamRequests = async (req, res) => {
  try {
    const studentId = req.user.uid;

    const examsSnap = await db.ref('exams').once('value');
    const exams = examsSnap.val() || {};

    const myRequests = [];

    for (const examId of Object.keys(exams)) {
      const reqSnap = await db
        .ref(`examAccessRequests/${examId}/${studentId}`)
        .once('value');
      const reqData = reqSnap.val();

      if (reqData) {
        myRequests.push({
          examId,
          examTitle: exams[examId].title,
          status: reqData.status,
          requestedAt: reqData.requestedAt,
          reviewedAt: reqData.reviewedAt || null,
        });
      }
    }

    res.status(200).json(myRequests);

  } catch (error) {
    console.error('❌ Error fetching my requests:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   🆕 NEW: TEACHER GETS ALL REQUESTS FOR THEIR EXAMS
========================================== */
const getTeacherExamRequests = async (req, res) => {
  try {
    const teacherId = req.user.uid;

    // Get all exams belonging to this teacher using instructorID
    const examsSnap = await db
      .ref('exams')
      .orderByChild('instructorID')
      .equalTo(teacherId)
      .once('value');

    const exams = examsSnap.val();

    if (!exams) {
      return res.status(200).json([]);
    }

    const allRequests = [];

    for (const examId of Object.keys(exams)) {
      const requestsSnap = await db
        .ref(`examAccessRequests/${examId}`)
        .once('value');
      const requests = requestsSnap.val();

      if (requests) {
        for (const studentId of Object.keys(requests)) {
          const r = requests[studentId];
          if (r.status === 'pending') {
            allRequests.push({
              examId,
              examTitle: exams[examId].title,
              studentId,
              studentName: r.studentName,
              studentEmail: r.studentEmail,
              status: r.status,
              requestedAt: r.requestedAt,
            });
          }
        }
      }
    }

    res.status(200).json(allRequests);

  } catch (error) {
    console.error('❌ Error fetching teacher requests:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   🆕 NEW: TEACHER APPROVES STUDENT REQUEST
========================================== */
const teacherApproveRequest = async (req, res) => {
  try {
    const teacherId = req.user.uid;
    const { examId, studentId } = req.params;

    // Verify this exam belongs to this teacher
    const examSnap = await db.ref(`exams/${examId}`).once('value');
    const exam = examSnap.val();

    if (!exam) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    if (exam.instructorID !== teacherId) {
      return res.status(403).json({ error: 'Not authorized for this exam' });
    }

    // Update the request status
    await db
      .ref(`examAccessRequests/${examId}/${studentId}`)
      .update({
        status: 'approved',
        reviewedAt: new Date().toISOString(),
        reviewedBy: teacherId,
      });

    // Also save to examAssignments so student can take the exam
    await db
      .ref(`examAssignments/${examId}/${studentId}`)
      .set({
        studentId,
        examId,
        assignedAt: new Date().toISOString(),
        assignedBy: teacherId,
        status: 'approved',
      });

    console.log('✅ Student approved for exam:', examId);

    res.status(200).json({ message: 'Student approved successfully' });

  } catch (error) {
    console.error('❌ Error approving student:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   🆕 NEW: TEACHER REJECTS STUDENT REQUEST
========================================== */
const teacherRejectRequest = async (req, res) => {
  try {
    const teacherId = req.user.uid;
    const { examId, studentId } = req.params;

    // Verify this exam belongs to this teacher
    const examSnap = await db.ref(`exams/${examId}`).once('value');
    const exam = examSnap.val();

    if (!exam) {
      return res.status(404).json({ error: 'Exam not found' });
    }

    if (exam.instructorID !== teacherId) {
      return res.status(403).json({ error: 'Not authorized for this exam' });
    }

    // Update the request status
    await db
      .ref(`examAccessRequests/${examId}/${studentId}`)
      .update({
        status: 'rejected',
        reviewedAt: new Date().toISOString(),
        reviewedBy: teacherId,
      });

    console.log('❌ Student rejected for exam:', examId);

    res.status(200).json({ message: 'Student request rejected' });

  } catch (error) {
    console.error('❌ Error rejecting student:', error);
    res.status(500).json({ error: error.message });
  }
};

/* ==========================================
   🆕 NEW: GET STUDENT EXAM ACCESS STATUS
========================================== */
const getStudentExamAccessStatus = async (req, res) => {
  try {
    const studentId = req.user.uid;
    const { examId } = req.params;

    const reqSnap = await db
      .ref(`examAccessRequests/${examId}/${studentId}`)
      .once('value');

    const request = reqSnap.val();

    if (!request) {
      return res.status(200).json({ status: 'none' });
    }

    res.status(200).json({ status: request.status });

  } catch (error) {
    console.error('❌ Error getting access status:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  // ✅ Existing - No change
  requestPermission,
  getMyPermissionStatus,
  getAllPermissionRequests,
  approvePermission,
  rejectPermission,
  // 🆕 New
  requestExamAccess,
  getMyExamRequests,
  getTeacherExamRequests,
  teacherApproveRequest,
  teacherRejectRequest,
  getStudentExamAccessStatus,
};