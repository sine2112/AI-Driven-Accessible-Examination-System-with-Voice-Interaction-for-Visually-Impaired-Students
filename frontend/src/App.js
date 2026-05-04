import React from 'react';
import {
  BrowserRouter as Router,
  Routes, Route, Navigate,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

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

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="App">
          <main role="main">
            <Routes>

              {/* ── Welcome / Landing ── */}
              <Route path="/" element={<WelcomePage />} />

              {/* ── Auth ── */}
              <Route path="/login"    element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* ── Student ── */}
              <Route path="/student-dashboard" element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              } />

              {/* ✅ Main page students see after login */}
              <Route path="/my-exams" element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentExamSelection />
                </ProtectedRoute>
              } />

              {/* Keep old route working too */}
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

              {/* ── Instructor ── */}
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

              {/* ── Admin ── */}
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

              {/* ── Fallback ── */}
              <Route path="*" element={<Navigate to="/" replace />} />

            </Routes>
          </main>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;
