const { db } = require('./config/firebase');

const listUsers = async () => {
  try {
    const snap = await db.ref('users').once('value');
    const users = snap.val();
    if (!users) {
      console.log('No users found');
      process.exit(0);
    }
    console.log('\n ALL USERS WITH ROLES:');
    Object.values(users).forEach((u, i) => {
      console.log('---');
      console.log('Name: ' + u.name);
      console.log('Email: ' + u.email);
      console.log('Role: ' + u.role);
    });
    process.exit(0);
  } catch (err) {
    console.error('Error: ' + err.message);
    process.exit(1);
  }
};

listUsers();
