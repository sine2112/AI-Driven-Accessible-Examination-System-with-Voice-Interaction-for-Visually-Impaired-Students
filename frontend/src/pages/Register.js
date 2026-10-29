import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    isVisuallyImpaired: false,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await axios.post(`${API_URL}/auth/register`, {
        name:               formData.name,
        email:              formData.email,
        password:           formData.password,
        role:               formData.role,
        isVisuallyImpaired: formData.role === 'student'
          ? formData.isVisuallyImpaired
          : false,
      });

      alert('✅ Registration successful! Please login.');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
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
        padding: '40px', width: '100%', maxWidth: '550px',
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
            Create Your Account
          </h1>
          <p style={{ margin: 0, color: '#666', fontSize: '15px' }}>
            Join the Accessible Exam System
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

        <form onSubmit={handleSubmit}>

          {/* Full Name */}
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="name" style={{
              display: 'block', marginBottom: '8px',
              fontWeight: 'bold', fontSize: '16px', color: '#333',
            }}>
              👤 Full Name:
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="Enter your full name"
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

          {/* Email */}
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
              name="email"
              value={formData.email}
              onChange={handleChange}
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

          {/* Password */}
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="password" style={{
              display: 'block', marginBottom: '8px',
              fontWeight: 'bold', fontSize: '16px', color: '#333',
            }}>
              🔑 Password (min 6 characters):
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter password"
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

          {/* Confirm Password */}
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="confirmPassword" style={{
              display: 'block', marginBottom: '8px',
              fontWeight: 'bold', fontSize: '16px', color: '#333',
            }}>
              🔑 Confirm Password:
            </label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              placeholder="Confirm your password"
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

          {/* Role */}
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="role" style={{
              display: 'block', marginBottom: '8px',
              fontWeight: 'bold', fontSize: '16px', color: '#333',
            }}>
              🎭 Role:
            </label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              style={{
                width: '100%', padding: '13px', fontSize: '16px',
                border: '2px solid #ddd', borderRadius: '8px',
                outline: 'none', boxSizing: 'border-box',
                backgroundColor: '#fff', cursor: 'pointer',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
              onBlur={(e)  => (e.target.style.borderColor = '#ddd')}
            >
              <option value="student">👨‍🎓 Student</option>
              <option value="instructor">👨‍🏫 Instructor</option>
            </select>
          </div>

          {/* Visually Impaired */}
          {formData.role === 'student' && (
            <div style={{
              marginBottom: '20px', padding: '20px',
              backgroundColor: '#e3f2fd', borderRadius: '10px',
              border: '2px solid #1976d2',
            }}>
              <label style={{
                display: 'flex', alignItems: 'center',
                gap: '10px', fontSize: '16px',
                fontWeight: 'bold', cursor: 'pointer', marginBottom: 0,
              }}>
                <input
                  type="checkbox"
                  name="isVisuallyImpaired"
                  checked={formData.isVisuallyImpaired}
                  onChange={handleChange}
                  style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                />
                ♿ Are you visually impaired?
              </label>

              {formData.isVisuallyImpaired ? (
                <div style={{
                  marginTop: '12px', padding: '12px',
                  backgroundColor: '#c8e6c9', borderRadius: '8px',
                  color: '#2e7d32', fontWeight: 'bold',
                }}>
                  ✅ You will use the voice-based exam system:
                  <ul style={{ marginTop: '8px', marginBottom: 0 }}>
                    <li>🔊 Questions read aloud automatically</li>
                    <li>🎤 Answer by speaking (voice-to-text)</li>
                    <li>🎙️ Voice commands: "repeat", "next", "previous"</li>
                    <li>♿ Fully accessible interface</li>
                  </ul>
                </div>
              ) : (
                <div style={{
                  marginTop: '12px', padding: '12px',
                  backgroundColor: '#f5f5f5', borderRadius: '8px',
                  color: '#555', fontSize: '14px',
                }}>
                  ℹ️ You will use the standard text-based exam system
                  with keyboard and mouse input.
                </div>
              )}
            </div>
          )}

          {/* Submit */}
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
            {loading ? '⏳ Creating Account...' : '📝 Create Account'}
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
          Already have an account?{' '}
          <Link to="/login" style={{
            color: '#1a237e', fontWeight: 'bold', textDecoration: 'none',
          }}>
            Login here →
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

export default Register;
