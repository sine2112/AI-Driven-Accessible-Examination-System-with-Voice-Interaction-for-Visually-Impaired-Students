import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, userData, loading } = useAuth();

  // Still loading - show spinner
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

  // Not logged in → go to Welcome page
  if (!currentUser || !userData) {
    return <Navigate to="/" replace />;
  }

  // Wrong role → redirect to correct dashboard
  if (allowedRoles && !allowedRoles.includes(userData.role)) {
    if (userData.role === 'admin')      return <Navigate to="/admin-dashboard"      replace />;
    if (userData.role === 'instructor') return <Navigate to="/instructor-dashboard" replace />;
    if (userData.role === 'student')    return <Navigate to="/my-exams"             replace />;
    return <Navigate to="/" replace />;
  }

  // ✅ Correct role → show the page
  return children;
}

export default ProtectedRoute;