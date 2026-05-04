import React from 'react';
import { Link } from 'react-router-dom';

function LandingPage() {
  const containerStyle = {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #1a237e 30%, #283593 100%)',
    color: '#fff',
    textAlign: 'center',
    padding: '20px',
  };

  const titleStyle = {
    fontSize: '3.5rem',
    fontWeight: 'bold',
    marginBottom: '1rem',
    textShadow: '2px 2px 4px rgba(0, 0, 0, 0.3)',
  };

  const subtitleStyle = {
    fontSize: '1.5rem',
    marginBottom: '2rem',
    maxWidth: '800px',
  };

  const buttonContainerStyle = {
    display: 'flex',
    gap: '1.5rem',
    marginTop: '2rem',
  };

  const buttonStyle = {
    padding: '1rem 2.5rem',
    fontSize: '1.2rem',
    fontWeight: 'bold',
    textDecoration: 'none',
    borderRadius: '50px',
    transition: 'all 0.3s ease',
  };

  const loginButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#fff',
    color: '#1a237e',
    border: '2px solid transparent',
  };

  const registerButtonStyle = {
    ...buttonStyle,
    backgroundColor: 'transparent',
    color: '#fff',
    border: '2px solid #fff',
  };

  return (
    <div style={containerStyle}>
      <header>
        <h1 style={titleStyle}>Accessible Examination System</h1>
        <p style={subtitleStyle}>
          An AI-Powered Platform for Inclusive and Fair Assessments, Empowering
          Every Student to Succeed.
        </p>
      </header>

      <div style={buttonContainerStyle}>
        <Link
          to="/login"
          style={loginButtonStyle}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = 'scale(1.05)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
          }}
        >
          Login
        </Link>
        <Link
          to="/register"
          style={registerButtonStyle}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = 'scale(1.05)';
            e.currentTarget.style.backgroundColor = '#fff';
            e.currentTarget.style.color = '#1a237e';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.color = '#fff';
          }}
        >
          Register
        </Link>
      </div>

      <footer style={{ marginTop: '4rem', opacity: 0.8 }}>
        <p>A Project for Dilla University</p>
      </footer>
    </div>
  );
}

export default LandingPage;