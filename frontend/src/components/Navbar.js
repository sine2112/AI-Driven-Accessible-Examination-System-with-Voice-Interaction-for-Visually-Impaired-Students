import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function Navbar() {
  const { currentUser, userRole, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const navStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 30px',
    backgroundColor: '#1a237e',
    color: '#fff',
    flexWrap: 'wrap',
    boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
  };

  const linkStyle = {
    color: '#fff',
    textDecoration: 'none',
    margin: '0 15px',
    fontSize: '16px',
    fontWeight: 'bold',
  };

  return (
    <nav style={navStyle} role="navigation" aria-label="Main navigation">

      {/* ── Logo Section ── */}
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}>
        <img
          src="/logo.png"
          alt="Dilla University Logo"
          style={{
            width: '55px',
            height: '55px',
            borderRadius: '50%',
            objectFit: 'cover',
            border: '3px solid #FFD700',
            boxShadow: '0 0 12px rgba(255,215,0,0.6)',
            backgroundColor: '#fff',
          }}
          onError={(e) => { e.target.style.display = 'none'; }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <span style={{
            color: '#FFD700',
            fontSize: '17px',
            fontWeight: 'bold',
            letterSpacing: '1px',
            lineHeight: '1.2',
            textShadow: '1px 1px 3px rgba(0,0,0,0.4)',
          }}>
            🎓 Dilla University
          </span>
          <span style={{
            color: '#fff',
            fontSize: '12px',
            opacity: '0.9',
            letterSpacing: '0.5px',
          }}>
            ♿ Accessible Exam System
          </span>
        </div>
      </Link>

      {/* ── Navigation Links ── */}
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
        {!currentUser ? (
          <>
            <Link to="/login" style={linkStyle}>Login</Link>
            <Link to="/register" style={linkStyle}>Register</Link>
          </>
        ) : (
          <>
            {userRole === 'student' && (
              <>
                <Link to="/student-dashboard" style={linkStyle}>Dashboard</Link>
                <Link to="/my-results" style={linkStyle}>My Results</Link>
              </>
            )}
            {userRole === 'instructor' && (
              <>
                <Link to="/instructor-dashboard" style={linkStyle}>Dashboard</Link>
                <Link to="/create-exam" style={linkStyle}>Create Exam</Link>
              </>
            )}
            {userRole === 'admin' && (
              <>
                <Link to="/admin-dashboard" style={linkStyle}>Dashboard</Link>
                <Link to="/manage-users" style={linkStyle}>Manage Users</Link>
              </>
            )}
            <span style={{ margin: '0 15px', fontSize: '14px' }}>
              ({userRole}) {currentUser.email}
            </span>
            <button
              onClick={handleLogout}
              aria-label="Logout"
              style={{
                padding: '8px 20px',
                backgroundColor: '#dc3545',
                color: '#fff',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                fontWeight: 'bold',
              }}
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
