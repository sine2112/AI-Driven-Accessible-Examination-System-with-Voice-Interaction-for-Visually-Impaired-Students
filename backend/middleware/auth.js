const { auth, db } = require('../config/firebase');

const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized - No token provided' });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    
    req.user = decodedToken;
    next();
  } catch (error) {
    console.error('❌ Token verification failed:', error.message);
    res.status(401).json({ error: 'Unauthorized - Invalid token' });
  }
};

const verifyRole = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      const uid = req.user?.uid;
      
      if (!uid) {
        return res.status(401).json({ error: 'Unauthorized - No user ID' });
      }

      const userSnapshot = await db.ref(`users/${uid}`).once('value');
      const userData = userSnapshot.val();
      
      if (!userData) {
        return res.status(404).json({ error: 'User not found' });
      }

      const userRole = userData.role;
      
      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({ error: 'Forbidden - Insufficient permissions' });
      }

      req.user.role = userRole;
      next();
    } catch (error) {
      console.error('❌ Role verification error:', error);
      res.status(500).json({ error: 'Server error during role verification' });
    }
  };
};

module.exports = { verifyToken, verifyRole };