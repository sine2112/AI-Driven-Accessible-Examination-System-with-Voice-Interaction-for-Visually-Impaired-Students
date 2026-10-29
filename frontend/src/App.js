import React from 'react';
import {
  BrowserRouter as Router,
  Routes, Route, Navigate, useLocation,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

// Pages
import WelcomePage          from './pages/WelcomePage';
import Login                from './pages/Login';
import Register             from './pages/Register';
import StudentDashboard     from './pages/StudentDashboard';
import InstructorDashboard  from './pages/InstructorDashboard';
import AdminDashboard       from './pages/AdminDashboard';
import CreateExam           from './pages/CreateExam';
import TakeExam             from './pages/TakeExam';
import ViewResults          from './pages/ViewResults';
import ManageUsers          from './pages/ManageUsers';
import StudentExamSelection from './pages/StudentExamSelection';
import AdminExamRequests    from './pages/AdminExamRequests';

import './App.css';

// Pages that should NOT show Navbar (they have their own headers)
const NO_NAVBAR_PAGES = ['/', '/login', '/register'];

function NavbarWrapper() {
  const location = useLocation();
  const showNavbar = !NO_NAVBAR_PAGES.includes(location.pathname);
  return showNavbar ? <Navbar /> : null;
}

function HomeRoute() {
  const { currentUser, userData, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center',
        minHeight: '100vh', gap: '20px',
        background: 'linear-gradient(135deg,#1a237e,#4a148c)',
      }}>
        <div style={{
          width: '55px', height: '55px',
          border: '5px solid rgba(255,255,255,0.3)',
          borderTop: '5px solid #fff',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: '#fff', fontSize: '18px', fontWeight: 'bold' }}>
          Loading...
        </p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!currentUser || !userData) return <WelcomePage />;

  if (userData.role === 'admin')      return <Navigate to="/admin-dashboard"      replace />;
  if (userData.role === 'instructor') return <Navigate to="/instructor-dashboard" replace />;
  if (userData.role === 'student')    return <Navigate to="/my-exams"             replace />;

  return <WelcomePage />;
}

function LoginRoute() {
  const { currentUser, userData, loading } = useAuth();
  if (loading) return null;
  if (currentUser && userData) {
    if (userData.role === 'admin')      return <Navigate to="/admin-dashboard"      replace />;
    if (userData.role === 'instructor') return <Navigate to="/instructor-dashboard" replace />;
    if (userData.role === 'student')    return <Navigate to="/my-exams"             replace />;
  }
  return <Login />;
}

function RegisterRoute() {
  const { currentUser, userData, loading } = useAuth();
  if (loading) return null;
  if (currentUser && userData) {
    if (userData.role === 'admin')      return <Navigate to="/admin-dashboard"      replace />;
    if (userData.role === 'instructor') return <Navigate to="/instructor-dashboard" replace />;
    if (userData.role === 'student')    return <Navigate to="/my-exams"             replace />;
  }
  return <Register />;
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="App">
          {/* ── Navbar appears on all pages except Welcome, Login, Register ── */}
          <NavbarWrapper />
          <main role="main">
            <Routes>
              <Route path="/"         element={<HomeRoute />} />
              <Route path="/login"    element={<LoginRoute />} />
              <Route path="/register" element={<RegisterRoute />} />

              <Route path="/student-dashboard" element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              } />
              <Route path="/my-exams" element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentExamSelection />
                </ProtectedRoute>
              } />
              <Route path="/student-exam-selection" element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentExamSelection />
                </ProtectedRoute>
              } />
              <Route path="/take-exam/:examId" element={
                <ProtectedRoute allowedRoles={['student']}>
                  <TakeExam />
                </ProtectedRoute>
              } />
              <Route path="/my-results" element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ViewResults />
                </ProtectedRoute>
              } />
              <Route path="/instructor-dashboard" element={
                <ProtectedRoute allowedRoles={['instructor']}>
                  <InstructorDashboard />
                </ProtectedRoute>
              } />
              <Route path="/create-exam" element={
                <ProtectedRoute allowedRoles={['instructor', 'admin']}>
                  <CreateExam />
                </ProtectedRoute>
              } />
              <Route path="/view-results/:examId" element={
                <ProtectedRoute allowedRoles={['instructor', 'admin']}>
                  <ViewResults />
                </ProtectedRoute>
              } />
              <Route path="/admin-dashboard" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              } />
              <Route path="/manage-users" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ManageUsers />
                </ProtectedRoute>
              } />
              <Route path="/admin-exam-requests" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminExamRequests />
                </ProtectedRoute>
              } />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;
 