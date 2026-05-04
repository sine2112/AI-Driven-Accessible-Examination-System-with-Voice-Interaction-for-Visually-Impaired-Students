import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyDVGvHHnx6o5ZCEgfE2LdVshHPZuGg2GzY",
  authDomain: "accessible-exam-system-2.firebaseapp.com",
  databaseURL: "https://accessible-exam-system-2-default-rtdb.firebaseio.com",
  projectId: "accessible-exam-system-2",
  storageBucket: "accessible-exam-system-2.firebasestorage.app",
  messagingSenderId: "926519390783",
  appId: "1:926519390783:web:2a6ff53dc14f824c00fe8a"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);
export const storage = getStorage(app);
export default app;