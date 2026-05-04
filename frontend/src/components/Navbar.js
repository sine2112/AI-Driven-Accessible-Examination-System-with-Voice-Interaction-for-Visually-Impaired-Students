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
    padding: '15px 30px',
    backgroundColor: '#1a237e',
    color: '#fff',
    flexWrap: 'wrap',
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
      <Link to="/" style={{ ...linkStyle, fontSize: '20px' }}>
        ♿ Accessible Exam System
      </Link>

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