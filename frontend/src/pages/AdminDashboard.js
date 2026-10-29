import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function AdminDashboard() {
  const { getToken, userData, logout } = useAuth();
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [permissionRequests, setPermissionRequests] = useState([]); // ✅ ADDED BACK
  const [stats, setStats] = useState({
    users: 0,
    students: 0,
    instructors: 0,
    exams: 0,
    pendingRequests: 0,
  });
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('overview');
  const [assignForm, setAssignForm] = useState({ studentId: '', examId: '' });
  const [search, setSearch] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [rejectingId, setRejectingId] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const headers = { Authorization: `Bearer ${token}` };

      console.log('🔄 Fetching admin dashboard data...');

      // 1. Get ALL users
      let allUsers = [];
      let studentsData = [];
      try {
        const res = await axios.get(`${API_URL}/auth/users`, { headers });
        allUsers = res.data || [];
        studentsData = allUsers.filter((u) => u.role === 'student');
        console.log('✅ Users loaded:', allUsers.length);
      } catch (e) {
        console.error('❌ Users fetch error:', e.message);
      }

      // 2. Get all exams
      let examsData = [];
      try {
        const res = await axios.get(`${API_URL}/exams`, { headers });
        examsData = res.data || [];
        console.log('✅ Exams loaded:', examsData.length);
      } catch (e) {
        console.error('❌ Exams fetch error:', e.message);
      }

      // ✅ 3. Get instructor permission requests
      let permissionsData = [];
      try {
        const res = await axios.get(`${API_URL}/permissions/requests`, { headers });
        permissionsData = res.data || [];
        console.log('✅ Permission requests loaded:', permissionsData.length);
      } catch (e) {
        console.error('❌ Permissions fetch error:', e.message);
      }

      setStudents(studentsData);
      setExams(examsData);
      setPermissionRequests(permissionsData);

      const instructors = allUsers.filter((u) => u.role === 'instructor');
      const pendingRequests = permissionsData.filter(p => p.status === 'pending');

      setStats({
        users: allUsers.length,
        students: studentsData.length,
        instructors: instructors.length,
        exams: examsData.length,
        pendingRequests: pendingRequests.length,
      });

      console.log('✅ Dashboard loaded successfully!');
    } catch (err) {
      console.error('❌ Dashboard error:', err);
      setMessage({ type: 'error', text: 'Failed to load: ' + err.message });
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-clear message
  useEffect(() => {
    if (!message.text) return;
    const t = setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    return () => clearTimeout(t);
  }, [message]);

  // ✅ Approve instructor permission
  const handleApprovePermission = async (instructorId) => {
    setProcessing(prev => ({ ...prev, [instructorId]: true }));
    try {
      const token = await getToken();
      await axios.post(
        `${API_URL}/permissions/approve/${instructorId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage({ type: 'success', text: '✅ Permission approved successfully!' });
      await fetchData();
    } catch (err) {
      setMessage({
        type: 'error',
        text: '❌ ' + (err.response?.data?.error || err.message),
      });
    }
    setProcessing(prev => ({ ...prev, [instructorId]: false }));
  };

  // ✅ Reject instructor permission
  const handleRejectPermission = async (instructorId) => {
    setProcessing(prev => ({ ...prev, [instructorId]: true }));
    try {
      const token = await getToken();
      await axios.post(
        `${API_URL}/permissions/reject/${instructorId}`,
        { reason: rejectReason || 'No reason provided' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage({ type: 'success', text: '❌ Permission rejected.' });
      setRejectingId(null);
      setRejectReason('');
      await fetchData();
    } catch (err) {
      setMessage({
        type: 'error',
        text: '❌ ' + (err.response?.data?.error || err.message),
      });
    }
    setProcessing(prev => ({ ...prev, [instructorId]: false }));
  };

  // ✅ Direct assign exam to student
  const handleDirectAssign = async () => {
    if (!assignForm.studentId || !assignForm.examId) {
      setMessage({ type: 'error', text: 'Please select both student and exam.' });
      return;
    }
    try {
      const token = await getToken();
      await axios.post(`${API_URL}/exam-assignments/assign`, assignForm, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessage({ type: 'success', text: '✅ Exam assigned successfully!' });
      setAssignForm({ studentId: '', examId: '' });
      await fetchData();
    } catch (err) {
      setMessage({
        type: 'error',
        text: '❌ ' + (err.response?.data?.error || err.message),
      });
    }
  };

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to logout?')) {
      await logout();
      navigate('/login');
    }
  };

  const pendingPermissions = permissionRequests.filter(p => p.status === 'pending');

  const tabs = [
    { id: 'overview',     icon: '📊', label: 'Overview',        count: null },
    { id: 'permissions',  icon: '🔐', label: 'Instructor Requests', count: pendingPermissions.length, urgent: pendingPermissions.length > 0 },
    { id: 'students',     icon: '👥', label: 'Students',        count: students.length },
    { id: 'exams',        icon: '📝', label: 'Exams',           count: exams.length },
    { id: 'assign',       icon: '➕', label: 'Assign Exam',     count: null },
  ];

  // ── Loading screen ──
  if (loading) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        minHeight: '100vh', backgroundColor: '#f0f2f5',
      }}>
        <div style={{
          width: '56px', height: '56px', borderRadius: '50%',
          border: '5px solid #e0e0e0',
          borderTop: '5px solid #1a237e',
          animation: 'spin 0.9s linear infinite',
          marginBottom: '20px',
        }} />
        <p style={{ color: '#555', fontSize: '18px', fontWeight: '600' }}>
          Loading Admin Dashboard...
        </p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh', backgroundColor: '#f0f2f5',
      fontFamily: "'Segoe UI', Arial, sans-serif",
    }}>

      {/* ── TOP NAV ── */}
      <div style={{
        background: 'linear-gradient(135deg,#1a237e,#283593)',
        padding: '0 24px', display: 'flex',
        alignItems: 'center', justifyContent: 'space-between',
        height: '64px', boxShadow: '0 2px 10px rgba(0,0,0,0.25)',
        position: 'sticky', top: 0, zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '28px' }}>🛡️</span>
          <div>
            <div style={{ color: '#fff', fontWeight: '800', fontSize: '18px', lineHeight: '1.1' }}>
              Admin Dashboard
            </div>
            <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px' }}>
              System Management
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#fff', fontWeight: '700', fontSize: '14px' }}>
              {userData?.name || 'Admin'}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px' }}>
              {userData?.email}
            </div>
          </div>
          <button
            onClick={handleLogout}
            style={{
              padding: '8px 18px',
              backgroundColor: 'rgba(255,255,255,0.15)',
              color: '#fff',
              border: '2px solid rgba(255,255,255,0.5)',
              borderRadius: '8px', fontWeight: 'bold',
              fontSize: '13px', cursor: 'pointer',
            }}
          >
            🚪 Logout
          </button>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '28px 20px' }}>

        {/* Message */}
        {message.text && (
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            alignItems: 'center', padding: '12px 18px',
            borderRadius: '10px', marginBottom: '16px',
            fontWeight: 'bold', fontSize: '14px',
            backgroundColor: message.type === 'success' ? '#e8f5e9' : '#ffebee',
            border: `2px solid ${message.type === 'success' ? '#4CAF50' : '#f44336'}`,
            color: message.type === 'success' ? '#2e7d32' : '#c62828',
          }}>
            <span>{message.text}</span>
            <button
              onClick={() => setMessage({ type: '', text: '' })}
              style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: 'inherit' }}
            >✕</button>
          </div>
        )}

        {/* ── Tabs ── */}
        <div style={{
          display: 'flex', gap: '8px',
          marginBottom: '18px', flexWrap: 'wrap',
        }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSearch(''); }}
              style={{
                padding: '10px 18px',
                background: activeTab === tab.id
                  ? 'linear-gradient(135deg,#1a237e,#4a148c)'
                  : '#fff',
                color: activeTab === tab.id ? '#fff' : '#555',
                border: activeTab === tab.id ? 'none' : '2px solid #e0e0e0',
                borderRadius: '10px', cursor: 'pointer',
                fontWeight: 'bold', fontSize: '13px',
                boxShadow: activeTab === tab.id
                  ? '0 4px 14px rgba(26,35,126,0.3)'
                  : '0 2px 6px rgba(0,0,0,0.05)',
                transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', gap: '6px',
                position: 'relative',
              }}
            >
              {tab.icon} {tab.label}
              {tab.count !== null && (
                <span style={{
                  backgroundColor: tab.urgent
                    ? '#dc3545'
                    : activeTab === tab.id ? 'rgba(255,255,255,0.3)' : '#eee',
                  color: tab.urgent
                    ? '#fff'
                    : activeTab === tab.id ? '#fff' : '#666',
                  borderRadius: '10px',
                  padding: '1px 7px', fontSize: '11px', fontWeight: '900',
                }}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ══════════ OVERVIEW TAB ══════════ */}
        {activeTab === 'overview' && (
          <div>
            {/* Stats Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '15px', marginBottom: '20px',
            }}>
              {[
                { icon: '👥', val: stats.students,        label: 'Total Students',   sub: 'Registered students',    color: '#2196F3' },
                { icon: '🎓', val: stats.instructors,     label: 'Instructors',      sub: 'Teaching staff',         color: '#9C27B0' },
                { icon: '📝', val: stats.exams,           label: 'Total Exams',      sub: 'Created exams',          color: '#4CAF50' },
                { icon: '👤', val: stats.users,           label: 'Total Users',      sub: 'All registered users',   color: '#FF9800' },
                { icon: '🔐', val: stats.pendingRequests, label: 'Pending Requests', sub: 'Awaiting your approval', color: '#f44336',
                  onClick: () => setActiveTab('permissions') },
              ].map((stat) => (
                <div
                  key={stat.label}
                  onClick={stat.onClick}
                  style={{
                    backgroundColor: '#fff', borderRadius: '14px',
                    padding: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
                    borderLeft: `5px solid ${stat.color}`,
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    cursor: stat.onClick ? 'pointer' : 'default',
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = '0 8px 22px rgba(0,0,0,0.12)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.07)';
                  }}
                >
                  <div style={{ fontSize: '30px', marginBottom: '8px' }}>{stat.icon}</div>
                  <div style={{ fontSize: '32px', fontWeight: '900', color: stat.color, lineHeight: 1 }}>
                    {stat.val}
                  </div>
                  <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#333', margin: '5px 0 2px' }}>
                    {stat.label}
                  </div>
                  <div style={{ fontSize: '12px', color: '#aaa' }}>{stat.sub}</div>
                </div>
              ))}
            </div>

            {/* Pending Requests Alert */}
            {pendingPermissions.length > 0 && (
              <div style={{
                backgroundColor: '#fff3e0',
                border: '2px solid #FF9800',
                borderRadius: '12px', padding: '20px',
                display: 'flex', alignItems: 'center',
                gap: '15px', marginBottom: '20px',
              }}>
                <span style={{ fontSize: '36px' }}>⚠️</span>
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: '0 0 5px', color: '#e65100' }}>
                    {pendingPermissions.length} Instructor Request(s) Waiting!
                  </h3>
                  <p style={{ margin: 0, color: '#bf360c', fontSize: '14px' }}>
                    Instructors are waiting for your approval to create exams.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('permissions')}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#FF9800', color: '#fff',
                    border: 'none', borderRadius: '8px',
                    fontWeight: 'bold', cursor: 'pointer', fontSize: '14px',
                  }}
                >
                  Review Now →
                </button>
              </div>
            )}
          </div>
        )}

        {/* ══════════ ✅ INSTRUCTOR PERMISSION REQUESTS TAB ══════════ */}
        {activeTab === 'permissions' && (
          <div>
            <div style={{
              backgroundColor: '#fff', borderRadius: '16px',
              padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
              marginBottom: '20px',
            }}>
              <h2 style={{
                margin: '0 0 5px', color: '#1a237e',
                fontSize: '22px', fontWeight: '800',
              }}>
                🔐 Instructor Permission Requests
              </h2>
              <p style={{ margin: '0 0 20px', color: '#888', fontSize: '14px' }}>
                Instructors need your approval before they can create exams.
              </p>

              {/* Filter tabs */}
              <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                {['all', 'pending', 'approved', 'rejected'].map(filter => {
                  const count = filter === 'all'
                    ? permissionRequests.length
                    : permissionRequests.filter(p => p.status === filter).length;
                  return (
                    <button
                      key={filter}
                      onClick={() => setSearch(filter === 'all' ? '' : filter)}
                      style={{
                        padding: '8px 16px',
                        backgroundColor: search === (filter === 'all' ? '' : filter)
                          ? '#1a237e' : '#f0f0f0',
                        color: search === (filter === 'all' ? '' : filter)
                          ? '#fff' : '#555',
                        border: 'none', borderRadius: '8px',
                        fontWeight: 'bold', cursor: 'pointer',
                        fontSize: '13px',
                      }}
                    >
                      {filter === 'all' ? '📋 All' :
                       filter === 'pending' ? '⏳ Pending' :
                       filter === 'approved' ? '✅ Approved' : '❌ Rejected'} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Request List */}
              {permissionRequests
                .filter(p => !search || p.status === search)
                .length === 0 ? (
                <div style={{
                  textAlign: 'center', padding: '60px 20px',
                  backgroundColor: '#f9f9f9', borderRadius: '12px',
                  border: '2px dashed #ccc',
                }}>
                  <div style={{ fontSize: '60px', marginBottom: '15px' }}>✅</div>
                  <h3 style={{ color: '#aaa' }}>No Requests Found</h3>
                  <p style={{ color: '#bbb' }}>
                    No instructor permission requests at this time.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {permissionRequests
                    .filter(p => !search || p.status === search)
                    .map((req) => (
                      <div
                        key={req.instructorId}
                        style={{
                          backgroundColor: '#f9f9f9',
                          borderRadius: '12px', padding: '20px',
                          border: `2px solid ${
                            req.status === 'pending'  ? '#FF9800' :
                            req.status === 'approved' ? '#4CAF50' : '#f44336'
                          }`,
                          display: 'flex', justifyContent: 'space-between',
                          alignItems: 'flex-start', flexWrap: 'wrap', gap: '15px',
                        }}
                      >
                        {/* Left - Instructor Info */}
                        <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-start', flex: 1 }}>
                          <div style={{
                            width: '55px', height: '55px', borderRadius: '50%',
                            background: 'linear-gradient(135deg,#667eea,#764ba2)',
                            color: '#fff', display: 'flex',
                            alignItems: 'center', justifyContent: 'center',
                            fontSize: '22px', fontWeight: 'bold', flexShrink: 0,
                          }}>
                            {(req.instructorName || 'I')[0].toUpperCase()}
                          </div>
                          <div>
                            <h3 style={{ margin: '0 0 5px', color: '#1a237e', fontSize: '16px' }}>
                              👨‍🏫 {req.instructorName || 'Unknown Instructor'}
                            </h3>
                            <p style={{ margin: '0 0 4px', color: '#666', fontSize: '13px' }}>
                              📧 {req.instructorEmail || 'N/A'}
                            </p>
                            <p style={{ margin: '0 0 4px', color: '#444', fontSize: '14px' }}>
                              📝 <strong>Reason:</strong> {req.reason}
                            </p>
                            <p style={{ margin: '0 0 4px', color: '#999', fontSize: '12px' }}>
                              📅 Requested: {new Date(req.requestedAt).toLocaleString()}
                            </p>
                            {/* Status Badge */}
                            <span style={{
                              display: 'inline-block',
                              padding: '4px 12px', borderRadius: '20px',
                              fontSize: '12px', fontWeight: 'bold',
                              backgroundColor:
                                req.status === 'pending'  ? '#fff3e0' :
                                req.status === 'approved' ? '#e8f5e9' : '#ffebee',
                              color:
                                req.status === 'pending'  ? '#e65100' :
                                req.status === 'approved' ? '#2e7d32' : '#c62828',
                              marginTop: '5px',
                            }}>
                              {req.status === 'pending'  ? '⏳ Pending' :
                               req.status === 'approved' ? '✅ Approved' : '❌ Rejected'}
                            </span>
                          </div>
                        </div>

                        {/* Right - Actions (only for pending) */}
                        {req.status === 'pending' && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '200px' }}>
                            {/* Approve Button */}
                            <button
                              onClick={() => handleApprovePermission(req.instructorId)}
                              disabled={processing[req.instructorId]}
                              style={{
                                padding: '12px 24px',
                                backgroundColor: processing[req.instructorId] ? '#ccc' : '#4CAF50',
                                color: '#fff', border: 'none', borderRadius: '8px',
                                fontWeight: 'bold', fontSize: '14px',
                                cursor: processing[req.instructorId] ? 'not-allowed' : 'pointer',
                                boxShadow: '0 4px 10px rgba(76,175,80,0.3)',
                              }}
                            >
                              {processing[req.instructorId] ? '⏳ Processing...' : '✅ Approve'}
                            </button>

                            {/* Reject Button */}
                            {rejectingId === req.instructorId ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <textarea
                                  placeholder="Reason for rejection (optional)..."
                                  value={rejectReason}
                                  onChange={(e) => setRejectReason(e.target.value)}
                                  style={{
                                    padding: '8px', borderRadius: '6px',
                                    border: '2px solid #f44336', fontSize: '13px',
                                    resize: 'vertical', minHeight: '60px',
                                    fontFamily: 'inherit',
                                  }}
                                />
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    onClick={() => handleRejectPermission(req.instructorId)}
                                    disabled={processing[req.instructorId]}
                                    style={{
                                      flex: 1, padding: '10px',
                                      backgroundColor: '#f44336', color: '#fff',
                                      border: 'none', borderRadius: '8px',
                                      fontWeight: 'bold', cursor: 'pointer', fontSize: '13px',
                                    }}
                                  >
                                    Confirm Reject
                                  </button>
                                  <button
                                    onClick={() => { setRejectingId(null); setRejectReason(''); }}
                                    style={{
                                      flex: 1, padding: '10px',
                                      backgroundColor: '#9e9e9e', color: '#fff',
                                      border: 'none', borderRadius: '8px',
                                      fontWeight: 'bold', cursor: 'pointer', fontSize: '13px',
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => setRejectingId(req.instructorId)}
                                disabled={processing[req.instructorId]}
                                style={{
                                  padding: '12px 24px',
                                  backgroundColor: processing[req.instructorId] ? '#ccc' : '#f44336',
                                  color: '#fff', border: 'none', borderRadius: '8px',
                                  fontWeight: 'bold', fontSize: '14px',
                                  cursor: processing[req.instructorId] ? 'not-allowed' : 'pointer',
                                  boxShadow: '0 4px 10px rgba(244,67,54,0.3)',
                                }}
                              >
                                ❌ Reject
                              </button>
                            )}
                          </div>
                        )}

                        {/* Already processed */}
                        {req.status === 'approved' && (
                          <div style={{ color: '#2e7d32', fontWeight: 'bold', fontSize: '14px' }}>
                            ✅ Approved on {new Date(req.approvedAt).toLocaleDateString()}
                          </div>
                        )}
                        {req.status === 'rejected' && (
                          <div style={{ color: '#c62828', fontWeight: 'bold', fontSize: '14px' }}>
                            ❌ Rejected<br/>
                            <span style={{ fontSize: '12px', fontWeight: 'normal' }}>
                              {req.rejectionReason}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════ STUDENTS TAB ══════════ */}
        {activeTab === 'students' && (
          <div>
            <input
              type="text"
              placeholder="🔍 Search students..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%', padding: '11px 15px', fontSize: '14px',
                border: '2px solid #e0e0e0', borderRadius: '10px', outline: 'none',
                boxSizing: 'border-box', backgroundColor: '#fff', marginBottom: '14px',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
              onBlur={(e) => (e.target.style.borderColor = '#e0e0e0')}
            />

            {students.filter(s =>
              !search ||
              s.name?.toLowerCase().includes(search.toLowerCase()) ||
              s.email?.toLowerCase().includes(search.toLowerCase())
            ).length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '60px 20px',
                backgroundColor: '#fff', borderRadius: '16px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
              }}>
                <div style={{ fontSize: '70px' }}>👥</div>
                <h2 style={{ color: '#aaa', margin: '10px 0 8px' }}>
                  {search ? 'No Students Found' : 'No Students Registered Yet'}
                </h2>
                <p style={{ color: '#bbb' }}>
                  {search ? 'Try different search terms.' : 'Students will appear here after registration.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {students
                  .filter(s =>
                    !search ||
                    s.name?.toLowerCase().includes(search.toLowerCase()) ||
                    s.email?.toLowerCase().includes(search.toLowerCase())
                  )
                  .map((student) => (
                    <div
                      key={student.userID || student.uid}
                      style={{
                        backgroundColor: '#fff', borderRadius: '14px',
                        padding: '18px 22px', boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
                        display: 'flex', alignItems: 'center', gap: '14px',
                        flexWrap: 'wrap', borderLeft: '5px solid #2196F3',
                        transition: 'box-shadow 0.2s',
                      }}
                      onMouseOver={(e) => (e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.12)')}
                      onMouseOut={(e) => (e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.07)')}
                    >
                      <div style={{
                        width: '50px', height: '50px', borderRadius: '50%',
                        background: 'linear-gradient(135deg,#1a237e,#4a148c)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '20px', fontWeight: 'bold', color: '#fff', flexShrink: 0,
                      }}>
                        {(student.name || 'S')[0].toUpperCase()}
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ margin: '0 0 3px', color: '#1a237e', fontSize: '15px', fontWeight: '800' }}>
                          {student.name || 'Unknown'}
                        </h3>
                        <p style={{ margin: '0 0 3px', color: '#888', fontSize: '13px' }}>
                          📧 {student.email}
                        </p>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{
                            padding: '3px 10px', backgroundColor: '#e8eaf6',
                            color: '#1a237e', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
                          }}>
                            👤 Student
                          </span>
                          {student.isVisuallyImpaired && (
                            <span style={{
                              padding: '3px 10px', backgroundColor: '#f3e5f5',
                              color: '#6a1b9a', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
                            }}>
                              ♿ Accessibility Needed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* ══════════ EXAMS TAB ══════════ */}
        {activeTab === 'exams' && (
          <div>
            <input
              type="text"
              placeholder="🔍 Search exams..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%', padding: '11px 15px', fontSize: '14px',
                border: '2px solid #e0e0e0', borderRadius: '10px', outline: 'none',
                boxSizing: 'border-box', backgroundColor: '#fff', marginBottom: '14px',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
              onBlur={(e) => (e.target.style.borderColor = '#e0e0e0')}
            />

            {exams.filter(ex =>
              !search || ex.title?.toLowerCase().includes(search.toLowerCase())
            ).length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '60px 20px',
                backgroundColor: '#fff', borderRadius: '16px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
              }}>
                <div style={{ fontSize: '70px' }}>📝</div>
                <h2 style={{ color: '#aaa', margin: '10px 0 8px' }}>
                  {search ? 'No Exams Found' : 'No Exams Created Yet'}
                </h2>
                <p style={{ color: '#bbb' }}>
                  {search ? 'Try different search terms.' : 'Instructors will create exams after getting permission.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {exams
                  .filter(ex => !search || ex.title?.toLowerCase().includes(search.toLowerCase()))
                  .map((exam) => (
                    <div
                      key={exam.examID || exam.id}
                      style={{
                        backgroundColor: '#fff', borderRadius: '14px',
                        padding: '18px 22px', boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
                        display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap',
                        borderLeft: exam.isActive ? '5px solid #4CAF50' : '5px solid #f44336',
                        transition: 'box-shadow 0.2s',
                      }}
                      onMouseOver={(e) => (e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.12)')}
                      onMouseOut={(e) => (e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.07)')}
                    >
                      <div style={{
                        width: '50px', height: '50px', borderRadius: '50%',
                        background: exam.isActive
                          ? 'linear-gradient(135deg,#4CAF50,#2e7d32)'
                          : 'linear-gradient(135deg,#f44336,#c62828)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '24px', flexShrink: 0,
                      }}>
                        📝
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ margin: '0 0 3px', color: '#1a237e', fontSize: '15px', fontWeight: '800' }}>
                          {exam.title}
                        </h3>
                        {exam.description && (
                          <p style={{ margin: '0 0 5px', color: '#888', fontSize: '13px' }}>
                            {exam.description}
                          </p>
                        )}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{
                            padding: '3px 10px', backgroundColor: '#e8eaf6',
                            color: '#1a237e', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
                          }}>⏱ {exam.duration} min</span>
                          <span style={{
                            padding: '3px 10px', backgroundColor: '#e8eaf6',
                            color: '#1a237e', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
                          }}>⭐ {exam.totalMarks} marks</span>
                          <span style={{
                            padding: '3px 10px',
                            backgroundColor: exam.isActive ? '#e8f5e9' : '#ffebee',
                            color: exam.isActive ? '#2e7d32' : '#c62828',
                            borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
                          }}>
                            {exam.isActive ? '🟢 Active' : '🔴 Inactive'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* ══════════ ASSIGN EXAM TAB ══════════ */}
        {activeTab === 'assign' && (
          <div style={{
            backgroundColor: '#fff', borderRadius: '16px',
            padding: '32px', boxShadow: '0 2px 10px rgba(0,0,0,0.07)', maxWidth: '600px',
          }}>
            <h2 style={{ margin: '0 0 6px', color: '#1a237e', fontSize: '20px' }}>
              ➕ Assign Exam Directly
            </h2>
            <p style={{ color: '#999', marginBottom: '25px', fontSize: '13px' }}>
              Grant a student immediate exam access without waiting for a request.
            </p>

            <div style={{ marginBottom: '18px' }}>
              <label style={{
                display: 'block', fontWeight: 'bold',
                fontSize: '14px', marginBottom: '7px', color: '#333',
              }}>
                👤 Select Student ({students.length} registered)
              </label>
              <select
                value={assignForm.studentId}
                onChange={(e) => setAssignForm((p) => ({ ...p, studentId: e.target.value }))}
                style={{
                  width: '100%', padding: '11px', fontSize: '14px',
                  border: '2px solid #e0e0e0', borderRadius: '9px',
                  backgroundColor: '#f9f9f9', outline: 'none', cursor: 'pointer',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
                onBlur={(e) => (e.target.style.borderColor = '#e0e0e0')}
              >
                <option value="">-- Choose a Student --</option>
                {students.map((st) => (
                  <option key={st.userID || st.uid} value={st.userID || st.uid}>
                    {st.name} ({st.email}){st.isVisuallyImpaired ? ' ♿' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '25px' }}>
              <label style={{
                display: 'block', fontWeight: 'bold',
                fontSize: '14px', marginBottom: '7px', color: '#333',
              }}>
                📝 Select Exam ({exams.length} available)
              </label>
              <select
                value={assignForm.examId}
                onChange={(e) => setAssignForm((p) => ({ ...p, examId: e.target.value }))}
                style={{
                  width: '100%', padding: '11px', fontSize: '14px',
                  border: '2px solid #e0e0e0', borderRadius: '9px',
                  backgroundColor: '#f9f9f9', outline: 'none', cursor: 'pointer',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
                onBlur={(e) => (e.target.style.borderColor = '#e0e0e0')}
              >
                <option value="">-- Choose an Exam --</option>
                {exams.map((ex) => (
                  <option key={ex.examID || ex.id} value={ex.examID || ex.id}>
                    {ex.title} — {ex.duration}min | {ex.totalMarks} marks
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleDirectAssign}
              style={{
                padding: '13px 35px',
                background: 'linear-gradient(135deg,#1a237e,#4a148c)',
                color: '#fff', border: 'none', borderRadius: '10px',
                fontWeight: 'bold', fontSize: '15px', cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(26,35,126,0.4)', transition: 'transform 0.2s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              ✅ Assign Exam to Student
            </button>
          </div>
        )}

      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export default AdminDashboard;
