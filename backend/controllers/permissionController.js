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
    console.log('Reason:', reason);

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

    res.status(200).json({
      message: 'Permission approved successfully',
    });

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

    res.status(200).json({
      message: 'Permission rejected',
    });

  } catch (error) {
    console.error('❌ Error rejecting permission:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  requestPermission,
  getMyPermissionStatus,
  getAllPermissionRequests,
  approvePermission,
  rejectPermission,
}