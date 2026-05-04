const { db, auth } = require('../config/firebase');

/**
 * REGISTER USER
 */
const registerUser = async (req, res) => {
  try {
    const {
      email,
      password,
      name,
      role,
      disabilityType, // optional (kept from old version)
      isDisabled,     // optional (kept from old version)
      isVisuallyImpaired, // NEW FIELD
    } = req.body;

    // Validate input
    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!['student', 'instructor', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: name,
    });

    // Build user data
    const userData = {
      userID: userRecord.uid,
      name,
      email,
      role,

      // OLD fields (kept for compatibility)
      disabilityType: disabilityType || 'none',
      isDisabled: role === 'student' && isDisabled === true,

      // NEW field (MAIN FEATURE)
      isVisuallyImpaired: role === 'student' && isVisuallyImpaired === true,

      createdAt: new Date().toISOString(),
    };

    // Debug log (very useful for your project)
    console.log('✅ Registering user:', {
      name,
      role,
      isVisuallyImpaired: userData.isVisuallyImpaired,
    });

    // Save to Realtime Database
    await db.ref(`users/${userRecord.uid}`).set(userData);

    res.status(201).json({
      message: 'User registered successfully',
      user: { uid: userRecord.uid, ...userData },
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * GET CURRENT USER PROFILE
 */
const getUserProfile = async (req, res) => {
  try {
    const snapshot = await db.ref(`users/${req.user.uid}`).once('value');
    const userData = snapshot.val();

    if (!userData) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json(userData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * GET ALL USERS (ADMIN)
 */
const getAllUsers = async (req, res) => {
  try {
    const snapshot = await db.ref('users').once('value');
    const users = snapshot.val();

    if (!users) {
      return res.status(200).json([]);
    }

    const userList = Object.keys(users).map(key => ({
      uid: key,
      ...users[key],
    }));

    res.status(200).json(userList);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * UPDATE USER ROLE
 */
const updateUserRole = async (req, res) => {
  try {
    const { uid } = req.params;
    const { role } = req.body;

    if (!['student', 'instructor', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    await db.ref(`users/${uid}/role`).set(role);

    res.status(200).json({ message: 'User role updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * DELETE USER
 */
const deleteUser = async (req, res) => {
  try {
    const { uid } = req.params;

    await auth.deleteUser(uid);
    await db.ref(`users/${uid}`).remove();

    res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  registerUser,
  getUserProfile,
  getAllUsers,
  updateUserRole,
  deleteUser,
};