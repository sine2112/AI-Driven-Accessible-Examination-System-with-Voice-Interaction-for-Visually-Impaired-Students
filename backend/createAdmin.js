const { auth, db } = require('./config/firebase');

const createAdmin = async () => {
  try {
    const email    = 'admin@exam.com';
    const password = 'Admin123456';
    const name     = 'System Admin';

    console.log('🔄 Creating admin user...');

    let uid;

    try {
      // Try to create new user
      const userRecord = await auth.createUser({
        email, password, displayName: name,
      });
      uid = userRecord.uid;
      console.log('✅ New user created in Firebase Auth');
    } catch (err) {
      if (err.code === 'auth/email-already-exists') {
        // User exists - just get their UID
        const existing = await auth.getUserByEmail(email);
        uid = existing.uid;
        // Reset their password
        await auth.updateUser(uid, { password });
        console.log('⚠️  User already exists - password reset done');
      } else {
        throw err;
      }
    }

    // Save/update in database with admin role
    await db.ref(`users/${uid}`).set({
      userID:             uid,
      name,
      email,
      role:               'admin',
      isVisuallyImpaired: false,
      createdAt:          new Date().toISOString(),
    });

    console.log('\n' + '═'.repeat(50));
    console.log('✅  ADMIN USER READY!');
    console.log('═'.repeat(50));
    console.log(`📧  Email:    ${email}`);
    console.log(`🔑  Password: ${password}`);
    console.log(`🆔  UID:      ${uid}`);
    console.log('═'.repeat(50));
    console.log('\n👉  Go to: http://localhost:3000/login');
    console.log('    Login with the credentials above\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

createAdmin();
