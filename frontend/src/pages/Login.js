import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ref, get } from 'firebase/database';
import { database } from '../config/firebase';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const userCredential = await login(email, password);
      const user = userCredential.user;

      const userRef  = ref(database, `users/${user.uid}`);
      const snapshot = await get(userRef);

      if (!snapshot.exists()) {
        setError('User data not found. Please contact admin.');
        setLoading(false);
        return;
      }

      const userData = snapshot.val();
      const role     = userData.role;

      if ('speechSynthesis' in window) {
        const msg = new SpeechSynthesisUtterance(
          `Login successful. Welcome ${userData.name || ''}!`
        );
        window.speechSynthesis.speak(msg);
      }

      if (role === 'admin') {
        navigate('/admin-dashboard', { replace: true });
      } else if (role === 'instructor') {
        navigate('/instructor-dashboard', { replace: true });
      } else if (role === 'student') {
        navigate('/my-exams', { replace: true });
      } else {
        navigate('/', { replace: true });
      }

    } catch (err) {
      console.error('Login error:', err);
      setError('Invalid email or password. Please try again.');
      if ('speechSynthesis' in window) {
        const msg = new SpeechSynthesisUtterance(
          'Login failed. Please check your email and password.'
        );
        window.speechSynthesis.speak(msg);
      }
    }

    setLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a237e 0%, #4a148c 100%)',
      display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '20px',
      fontFamily: "'Segoe UI', Arial, sans-serif",
    }}>
      <div style={{
        backgroundColor: '#fff', borderRadius: '16px',
        padding: '40px', width: '100%', maxWidth: '450px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>

        {/* ── Dilla University Logo ── */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{
            width: '90px',
            height: '90px',
            borderRadius: '50%',
            border: '4px solid #1a237e',
            boxShadow: '0 0 20px rgba(26,35,126,0.3)',
            overflow: 'hidden',
            backgroundColor: '#fff',
            margin: '0 auto 10px',
          }}>
            <img
              src="/logo.png"
              alt="Dilla University Logo"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          </div>
          <p style={{
            margin: '0 0 4px',
            color: '#1a237e',
            fontSize: '16px',
            fontWeight: 'bold',
            letterSpacing: '1px',
          }}>
            🎓 Dilla University
          </p>
          <h1 style={{
            margin: '0 0 6px', color: '#1a237e',
            fontSize: '24px', fontWeight: '900',
          }}>
            Accessible Exam System
          </h1>
          <p style={{ margin: 0, color: '#666', fontSize: '15px' }}>
            Sign in to your account
          </p>
        </div>

        {/* Error */}
        {error && (
          <div role="alert" style={{
            padding: '14px', backgroundColor: '#ffebee',
            color: '#c62828', borderRadius: '8px',
            marginBottom: '20px', fontWeight: 'bold',
            border: '2px solid #ef9a9a', fontSize: '15px',
          }}>
            ❌ {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="email" style={{
              display: 'block', marginBottom: '8px',
              fontWeight: 'bold', fontSize: '16px', color: '#333',
            }}>
              📧 Email Address:
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your email"
              style={{
                width: '100%', padding: '13px', fontSize: '16px',
                border: '2px solid #ddd', borderRadius: '8px',
                outline: 'none', boxSizing: 'border-box',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
              onBlur={(e)  => (e.target.style.borderColor = '#ddd')}
            />
          </div>

          <div style={{ marginBottom: '25px' }}>
            <label htmlFor="password" style={{
              display: 'block', marginBottom: '8px',
              fontWeight: 'bold', fontSize: '16px', color: '#333',
            }}>
              🔑 Password:
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              style={{
                width: '100%', padding: '13px', fontSize: '16px',
                border: '2px solid #ddd', borderRadius: '8px',
                outline: 'none', boxSizing: 'border-box',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
              onBlur={(e)  => (e.target.style.borderColor = '#ddd')}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '15px',
              backgroundColor: loading ? '#9e9e9e' : '#1a237e',
              color: '#fff', border: 'none', borderRadius: '8px',
              fontSize: '18px', fontWeight: 'bold',
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: loading ? 'none' : '0 4px 15px rgba(26,35,126,0.4)',
              transition: 'all 0.2s',
            }}
          >
            {loading ? '⏳ Signing in...' : '🔐 Login'}
          </button>
        </form>

        <div style={{
          display: 'flex', alignItems: 'center',
          margin: '25px 0', gap: '10px',
        }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: '#e0e0e0' }} />
          <span style={{ color: '#999', fontSize: '14px' }}>or</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: '#e0e0e0' }} />
        </div>

        <p style={{ textAlign: 'center', margin: 0, fontSize: '16px' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{
            color: '#1a237e', fontWeight: 'bold', textDecoration: 'none',
          }}>
            Register here →
          </Link>
        </p>

        <p style={{ textAlign: 'center', marginTop: '12px', fontSize: '14px' }}>
          <Link to="/" style={{ color: '#999', textDecoration: 'none' }}>
            ← Back to Welcome Page
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
