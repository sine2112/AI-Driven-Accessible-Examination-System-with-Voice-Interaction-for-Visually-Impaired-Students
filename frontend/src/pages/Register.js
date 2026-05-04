import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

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
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        isVisuallyImpaired: formData.role === 'student' ? formData.isVisuallyImpaired : false,
      });

      alert('Registration successful! Please login.');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    }

    setLoading(false);
  };

  const inputStyle = {
    width: '100%',
    padding: '12px',
    fontSize: '16px',
    border: '2px solid #333',
    borderRadius: '5px',
    marginBottom: '10px',
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '8px',
    fontWeight: 'bold',
    fontSize: '16px',
  };

  return (
    <div style={{ maxWidth: '600px', margin: '30px auto', padding: '30px' }}>
      <h1>Create Student Account</h1>

      {error && (
        <div
          role="alert"
          style={{
            padding: '15px',
            backgroundColor: '#f8d7da',
            color: '#721c24',
            borderRadius: '5px',
            marginBottom: '20px',
            fontWeight: 'bold',
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Full Name */}
        <div style={{ marginBottom: '20px' }}>
          <label htmlFor="name" style={labelStyle}>Full Name:</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            style={inputStyle}
            placeholder="Enter your full name"
          />
        </div>

        {/* Email */}
        <div style={{ marginBottom: '20px' }}>
          <label htmlFor="email" style={labelStyle}>Email:</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            style={inputStyle}
            placeholder="Enter your email"
          />
        </div>

        {/* Password */}
        <div style={{ marginBottom: '20px' }}>
          <label htmlFor="password" style={labelStyle}>Password (minimum 6 characters):</label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            style={inputStyle}
            placeholder="Enter password"
          />
        </div>

        {/* Confirm Password */}
        <div style={{ marginBottom: '20px' }}>
          <label htmlFor="confirmPassword" style={labelStyle}>Confirm Password:</label>
          <input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
            style={inputStyle}
            placeholder="Confirm password"
          />
        </div>

        {/* Role Selection */}
        <div style={{ marginBottom: '20px' }}>
          <label htmlFor="role" style={labelStyle}>Role:</label>
          <select
            id="role"
            name="role"
            value={formData.role}
            onChange={handleChange}
            style={inputStyle}
          >
            <option value="student">Student</option>
            <option value="instructor">Instructor</option>
          </select>
        </div>

        {/* Visually Impaired Checkbox - Only for Students */}
        {formData.role === 'student' && (
          <div
            style={{
              marginBottom: '20px',
              padding: '20px',
              backgroundColor: '#e3f2fd',
              borderRadius: '8px',
              border: '2px solid #1976d2',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: 'pointer',
                marginBottom: 0,
              }}
            >
              <input
                type="checkbox"
                name="isVisuallyImpaired"
                checked={formData.isVisuallyImpaired}
                onChange={handleChange}
                style={{ width: '20px', height: '20px', cursor: 'pointer' }}
              />
              Are you visually impaired?
            </label>

            {formData.isVisuallyImpaired && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '12px',
                  backgroundColor: '#c8e6c9',
                  borderRadius: '5px',
                  color: '#2e7d32',
                  fontWeight: 'bold',
                }}
              >
                ✅ You will use the voice-based exam system:
                <ul style={{ marginTop: '8px', marginBottom: 0 }}>
                  <li>🔊 Questions read aloud automatically</li>
                  <li>🎤 Answer by speaking (voice-to-text)</li>
                  <li>🎙️ Voice commands: "repeat", "next", "previous"</li>
                  <li>♿ Fully accessible interface</li>
                </ul>
              </div>
            )}

            {!formData.isVisuallyImpaired && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '12px',
                  backgroundColor: '#f5f5f5',
                  borderRadius: '5px',
                  color: '#555',
                }}
              >
                ℹ️ You will use the standard text-based exam system with keyboard/mouse input.
              </div>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '15px',
            backgroundColor: '#1a237e',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <p style={{ marginTop: '20px', textAlign: 'center', fontSize: '16px' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ fontWeight: 'bold', color: '#1a237e' }}>
          Login here
        </Link>
      </p>
    </div>
  );
}

export default Register;