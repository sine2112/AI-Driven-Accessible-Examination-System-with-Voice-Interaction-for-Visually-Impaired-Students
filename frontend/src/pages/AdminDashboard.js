import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API_URL = 'http://localhost:5000/api';

function AdminDashboard() {
  const { getToken, userData, logout } = useAuth();
  const navigate = useNavigate();

  const [examRequests, setExamRequests] = useState([]);
  const [permissionRequests, setPermissionRequests] = useState([]); // ✅ NEW
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [stats, setStats] = useState({
    users: 0,
    students: 0,
    instructors: 0,
    exams: 0,
    pendingPermissions: 0, // ✅ NEW
  });
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('permissions'); // ✅ Changed default
  const [assignForm, setAssignForm] = useState({ studentId: '', examId: '' });
  const [search, setSearch] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const headers = { Authorization: `Bearer ${token}` };

      console.log('🔄 Fetching admin dashboard data...');

      // ✅ 1. Get ALL users
      let allUsers = [];
      let studentsData = [];
      let instructors = [];

      try {
        const res = await axios.get(`${API_URL}/auth/users`, { headers });
        allUsers = res.data || [];
        studentsData = allUsers.filter((u) => u.role === 'student');
        instructors = allUsers.filter((u) => u.role === 'instructor');
        console.log('✅ Users loaded:', allUsers.length);
        console.log('✅ Students:', studentsData.length);
        console.log('✅ Instructors:', instructors.length);
      } catch (e) {
        console.error('❌ Users fetch error:', e.message);
      }

      // ✅ 2. Get all exams
      let examsData = [];
      try {
        const res = await axios.get(`${API_URL}/exams`, { headers });
        examsData = res.data || [];
        console.log('✅ Exams loaded:', examsData.length);
      } catch (e) {
        console.error('❌ Exams fetch error:', e.message);
      }

      // ✅ 3. Get exam assignment requests
      let examRequestsData = [];
      try {
        const res = await axios.get(
          `${API_URL}/exam-assignments/pending-requests`,
          { headers }
        );
        examRequestsData = res.data || [];
        console.log('✅ Exam assignment requests:', examRequestsData.length);
      } catch (e) {
        console.error('❌ Exam requests fetch error:', e.message);
      }

      // ✅ 4. Get instructor permission requests (NEW)
      let permissionsData = [];
      try {
        const res = await axios.get(`${API_URL}/permissions/requests`, {
          headers,
        });
        permissionsData = res.data || [];
        console.log('✅ Permission requests loaded:', permissionsData.length);
        console.log('Permission requests data:', permissionsData);
      } catch (e) {
        console.error('❌ Permission requests fetch error:', e);
        console.error('Error response:', e.response?.data);
      }

      // ✅ Update state
      setStudents(studentsData);
      setExams(examsData);
      setExamRequests(examRequestsData);
      setPermissionRequests(permissionsData);

      const pendingPermissions = permissionsData.filter(
        (p) => p.status === 'pending'
      ).length;

      setStats({
        users: allUsers.length,
        students: studentsData.length,
        instructors: instructors.length,
        exams: examsData.length,
        pendingPermissions,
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

  // ✅ Handle exam assignment approval/rejection
  const handleExamAction = async (requestId, action) => {
    try {
      setProcessing((p) => ({ ...p, [requestId]: action }));
      const token = await getToken();
      await axios.put(
        `${API_URL}/exam-assignments/request/${requestId}`,
        { action },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage({
        type: 'success',
        text:
          action === 'approve'
            ? '✅ Approved! Student can now take the exam.'
            : '❌ Request has been rejected.',
      });
      await fetchData();
    } catch (err) {
      setMessage({ type: 'error', text: 'Error: ' + err.message });
    } finally {
      setProcessing((p) => ({ ...p, [requestId]: null }));
    }
  };

  // ✅ Handle permission approval (NEW)
  const handleApprovePermission = async (instructorId) => {
    try {
      setProcessing((p) => ({ ...p, [instructorId]: 'approve' }));
      const token = await getToken();

      console.log('Approving permission for instructor:', instructorId);

      await axios.post(
        `${API_URL}/permissions/approve/${instructorId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage({
        type: 'success',
        text: '✅ Permission approved! Instructor can now create exams.',
      });

      await fetchData();
    } catch (err) {
      console.error('Error approving permission:', err);
      setMessage({
        type: 'error',
        text: 'Error: ' + (err.response?.data?.error || err.message),
      });
    } finally {
      setProcessing((p) => ({ ...p, [instructorId]: null }));
    }
  };

  // ✅ Handle permission rejection (NEW)
  const handleRejectPermission = async (instructorId) => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    try {
      setProcessing((p) => ({ ...p, [instructorId]: 'reject' }));
      const token = await getToken();

      console.log('Rejecting permission for instructor:', instructorId);

      await axios.post(
        `${API_URL}/permissions/reject/${instructorId}`,
        { reason: rejectReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage({
        type: 'success',
        text: '❌ Permission rejected.',
      });

      setShowRejectModal(null);
      setRejectReason('');
      await fetchData();
    } catch (err) {
      console.error('Error rejecting permission:', err);
      setMessage({
        type: 'error',
        text: 'Error: ' + (err.response?.data?.error || err.message),
      });
    } finally {
      setProcessing((p) => ({ ...p, [instructorId]: null }));
    }
  };

  const handleDirectAssign = async () => {
    if (!assignForm.studentId || !assignForm.examId) {
      setMessage({
        type: 'error',
        text: 'Please select both student and exam.',
      });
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

  const filteredExamRequests = examRequests.filter(
    (r) =>
      !search ||
      r.studentName?.toLowerCase().includes(search.toLowerCase()) ||
      r.studentEmail?.toLowerCase().includes(search.toLowerCase()) ||
      r.examTitle?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredPermissionRequests = permissionRequests.filter(
    (r) =>
      !search ||
      r.instructorName?.toLowerCase().includes(search.toLowerCase()) ||
      r.instructorEmail?.toLowerCase().includes(search.toLowerCase())
  );

  const tabs = [
    {
      id: 'permissions',
      icon: '🔑',
      label: 'Permission Requests',
      count: stats.pendingPermissions,
      urgent: stats.pendingPermissions > 0,
    },
    {
      id: 'exam-requests',
      icon: '⏳',
      label: 'Exam Requests',
      count: examRequests.length,
      urgent: examRequests.length > 0,
    },
    {
      id: 'assign',
      icon: '➕',
      label: 'Assign Exam',
      count: null,
      urgent: false,
    },
    {
      id: 'students',
      icon: '👥',
      label: 'Students',
      count: students.length,
      urgent: false,
    },
    {
      id: 'exams',
      icon: '📝',
      label: 'Exams',
      count: exams.length,
      urgent: false,
    },
  ];

  // ── LOADING ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          gap: '20px',
          background: 'linear-gradient(135deg,#1a237e,#4a148c)',
        }}
      >
        <div
          style={{
            width: '60px',
            height: '60px',
            border: '5px solid rgba(255,255,255,0.3)',
            borderTop: '5px solid #fff',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        />
        <p style={{ color: '#fff', fontSize: '18px', fontWeight: 'bold' }}>
          Loading Admin Dashboard...
        </p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#f0f2f5',
        fontFamily: "'Segoe UI',Arial,sans-serif",
      }}
    >
      {/* ══ TOP NAV ══ */}
      <div
        style={{
          background:
            'linear-gradient(135deg,#1a237e 0%,#283593 60%,#4a148c 100%)',
          padding: '0 30px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          height: '68px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          position: 'sticky',
          top: 0,
          zIndex: 1000,
        }}
      >
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '28px' }}>♿</span>
          <div>
            <div
              style={{ color: '#fff', fontWeight: '900', fontSize: '16px' }}
            >
              Accessible Exam System
            </div>
            <div
              style={{
                color: 'rgba(255,255,255,0.6)',
                fontSize: '11px',
              }}
            >
              Administrator Panel
            </div>
          </div>
        </div>

        {/* Right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '17px',
              fontWeight: 'bold',
              color: '#fff',
              border: '2px solid rgba(255,255,255,0.4)',
            }}
          >
            {(userData?.name || 'A')[0].toUpperCase()}
          </div>
          <span style={{ color: '#fff', fontSize: '14px', fontWeight: 'bold' }}>
            {userData?.name}
          </span>
          <button
            onClick={fetchData}
            style={{
              padding: '7px 13px',
              background: 'rgba(255,255,255,0.15)',
              color: '#fff',
              border: '2px solid rgba(255,255,255,0.3)',
              borderRadius: '7px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '12px',
            }}
          >
            🔄 Refresh
          </button>
          <button
            onClick={handleLogout}
            style={{
              padding: '7px 13px',
              background: 'rgba(255,255,255,0.15)',
              color: '#fff',
              border: '2px solid rgba(255,255,255,0.3)',
              borderRadius: '7px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '12px',
            }}
          >
            🚪 Logout
          </button>
        </div>
      </div>

      {/* ══ CONTENT ══ */}
      <div style={{ maxWidth: '1300px', margin: '0 auto', padding: '25px 20px' }}>
        {/* Welcome Banner */}
        <div
          style={{
            background: 'linear-gradient(135deg,#1a237e,#4a148c)',
            borderRadius: '16px',
            padding: '22px 28px',
            marginBottom: '20px',
            color: '#fff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
            boxShadow: '0 8px 25px rgba(26,35,126,0.3)',
          }}
        >
          <div>
            <h1 style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: '900' }}>
              👋 Welcome, {userData?.name || 'Admin'}!
            </h1>
            <p style={{ margin: 0, opacity: 0.8, fontSize: '13px' }}>
              Manage instructor permissions and student exam access.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/create-exam')}
              style={{
                padding: '8px 16px',
                background: 'rgba(255,255,255,0.18)',
                color: '#fff',
                border: '2px solid rgba(255,255,255,0.4)',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '13px',
              }}
            >
              ➕ Create Exam
            </button>
          </div>
        </div>

        {/* ── Stats Cards ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(185px,1fr))',
            gap: '15px',
            marginBottom: '20px',
          }}
        >
          {[
            {
              icon: '🔑',
              val: stats.pendingPermissions,
              label: 'Pending Permissions',
              sub: 'Instructor requests',
              color: '#FF9800',
              urgent: stats.pendingPermissions > 0,
            },
            {
              icon: '⏳',
              val: examRequests.length,
              label: 'Exam Requests',
              sub: 'Student requests',
              color: '#FF5722',
              urgent: examRequests.length > 0,
            },
            {
              icon: '👥',
              val: stats.students,
              label: 'Total Students',
              sub: 'Registered students',
              color: '#2196F3',
              urgent: false,
            },
            {
              icon: '🎓',
              val: stats.instructors,
              label: 'Instructors',
              sub: 'Teaching staff',
              color: '#9C27B0',
              urgent: false,
            },
            {
              icon: '📝',
              val: stats.exams,
              label: 'Total Exams',
              sub: 'Created exams',
              color: '#4CAF50',
              urgent: false,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                backgroundColor: '#fff',
                borderRadius: '14px',
                padding: '18px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
                borderLeft: `5px solid ${stat.color}`,
                position: 'relative',
                overflow: 'hidden',
                transition: 'transform 0.2s,box-shadow 0.2s',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow =
                  '0 8px 22px rgba(0,0,0,0.12)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.07)';
              }}
            >
              {stat.urgent && (
                <div
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    backgroundColor: '#FF9800',
                    color: '#fff',
                    borderRadius: '10px',
                    padding: '2px 7px',
                    fontSize: '10px',
                    fontWeight: '900',
                  }}
                >
                  ACTION NEEDED
                </div>
              )}
              <div style={{ fontSize: '30px', marginBottom: '8px' }}>
                {stat.icon}
              </div>
              <div
                style={{
                  fontSize: '32px',
                  fontWeight: '900',
                  color: stat.color,
                  lineHeight: 1,
                }}
              >
                {stat.val}
              </div>
              <div
                style={{
                  fontWeight: 'bold',
                  fontSize: '14px',
                  color: '#333',
                  margin: '5px 0 2px',
                }}
              >
                {stat.label}
              </div>
              <div style={{ fontSize: '12px', color: '#aaa' }}>{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* Message */}
        {message.text && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 18px',
              borderRadius: '10px',
              marginBottom: '16px',
              fontWeight: 'bold',
              fontSize: '14px',
              backgroundColor:
                message.type === 'success' ? '#e8f5e9' : '#ffebee',
              border: `2px solid ${
                message.type === 'success' ? '#4CAF50' : '#f44336'
              }`,
              color: message.type === 'success' ? '#2e7d32' : '#c62828',
            }}
          >
            <span>{message.text}</span>
            <button
              onClick={() => setMessage({ type: '', text: '' })}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '18px',
                cursor: 'pointer',
                color: 'inherit',
              }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '18px',
            flexWrap: 'wrap',
          }}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '10px 18px',
                background:
                  activeTab === tab.id
                    ? 'linear-gradient(135deg,#1a237e,#4a148c)'
                    : '#fff',
                color: activeTab === tab.id ? '#fff' : '#555',
                border: activeTab === tab.id ? 'none' : '2px solid #e0e0e0',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '13px',
                boxShadow:
                  activeTab === tab.id
                    ? '0 4px 14px rgba(26,35,126,0.3)'
                    : '0 2px 6px rgba(0,0,0,0.05)',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {tab.icon} {tab.label}
              {tab.count !== null && (
                <span
                  style={{
                    backgroundColor:
                      activeTab === tab.id
                        ? 'rgba(255,255,255,0.3)'
                        : tab.urgent
                        ? '#FF9800'
                        : '#eee',
                    color:
                      activeTab === tab.id
                        ? '#fff'
                        : tab.urgent
                        ? '#fff'
                        : '#666',
                    borderRadius: '10px',
                    padding: '1px 7px',
                    fontSize: '11px',
                    fontWeight: '900',
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ══ PERMISSION REQUESTS TAB (NEW) ══ */}
        {activeTab === 'permissions' && (
          <div>
            <input
              type="text"
              placeholder="🔍 Search permission requests..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '11px 15px',
                fontSize: '14px',
                border: '2px solid #e0e0e0',
                borderRadius: '10px',
                outline: 'none',
                boxSizing: 'border-box',
                backgroundColor: '#fff',
                marginBottom: '14px',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
              onBlur={(e) => (e.target.style.borderColor = '#e0e0e0')}
            />

            {filteredPermissionRequests.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '60px 20px',
                  backgroundColor: '#fff',
                  borderRadius: '16px',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
                }}
              >
                <div style={{ fontSize: '70px' }}>✅</div>
                <h2 style={{ color: '#4CAF50', margin: '10px 0 8px' }}>
                  {search ? 'No Results Found' : 'No Pending Permission Requests'}
                </h2>
                <p style={{ color: '#aaa' }}>
                  {search
                    ? 'Try different search terms.'
                    : 'All instructor permission requests have been processed.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {filteredPermissionRequests.map((req) => (
                  <div
                    key={req.instructorId}
                    style={{
                      backgroundColor: '#fff',
                      borderRadius: '14px',
                      padding: '18px 22px',
                      boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '14px',
                      borderLeft:
                        req.status === 'pending'
                          ? '5px solid #FF9800'
                          : req.status === 'approved'
                          ? '5px solid #4CAF50'
                          : '5px solid #f44336',
                      transition: 'box-shadow 0.2s',
                    }}
                    onMouseOver={(e) =>
                      (e.currentTarget.style.boxShadow =
                        '0 6px 20px rgba(0,0,0,0.12)')
                    }
                    onMouseOut={(e) =>
                      (e.currentTarget.style.boxShadow =
                        '0 2px 10px rgba(0,0,0,0.07)')
                    }
                  >
                    <div
                      style={{
                        display: 'flex',
                        gap: '14px',
                        alignItems: 'center',
                        flex: 1,
                      }}
                    >
                      <div
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg,#1a237e,#4a148c)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '20px',
                          fontWeight: 'bold',
                          color: '#fff',
                          flexShrink: 0,
                          boxShadow: '0 4px 10px rgba(26,35,126,0.3)',
                        }}
                      >
                        {(req.instructorName || 'I')[0].toUpperCase()}
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3
                          style={{
                            margin: '0 0 3px',
                            color: '#1a237e',
                            fontSize: '15px',
                            fontWeight: '800',
                          }}
                        >
                          {req.instructorName || 'Unknown Instructor'}
                        </h3>
                        <p
                          style={{
                            margin: '0 0 5px',
                            color: '#888',
                            fontSize: '13px',
                          }}
                        >
                          📧 {req.instructorEmail || 'N/A'}
                        </p>
                        <div
                          style={{
                            padding: '8px 12px',
                            backgroundColor: '#f5f5f5',
                            borderRadius: '8px',
                            fontSize: '13px',
                            color: '#666',
                            marginBottom: '8px',
                          }}
                        >
                          <strong>Reason:</strong> {req.reason || 'No reason provided'}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            gap: '8px',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                          }}
                        >
                          <span
                            style={{
                              padding: '3px 10px',
                              backgroundColor:
                                req.status === 'pending'
                                  ? '#fff3cd'
                                  : req.status === 'approved'
                                  ? '#d4edda'
                                  : '#f8d7da',
                              color:
                                req.status === 'pending'
                                  ? '#856404'
                                  : req.status === 'approved'
                                  ? '#155724'
                                  : '#721c24',
                              borderRadius: '20px',
                              fontSize: '12px',
                              fontWeight: 'bold',
                            }}
                          >
                            {req.status === 'pending'
                              ? '⏳ Pending'
                              : req.status === 'approved'
                              ? '✅ Approved'
                              : '❌ Rejected'}
                          </span>
                          <span style={{ color: '#ccc', fontSize: '12px' }}>
                            🕐{' '}
                            {new Date(req.requestedAt).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {req.status === 'pending' && (
                      <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                        <button
                          onClick={() => handleApprovePermission(req.instructorId)}
                          disabled={!!processing[req.instructorId]}
                          style={{
                            padding: '10px 20px',
                            background: processing[req.instructorId]
                              ? '#bdbdbd'
                              : 'linear-gradient(135deg,#4CAF50,#2e7d32)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: 'bold',
                            fontSize: '13px',
                            cursor: processing[req.instructorId]
                              ? 'not-allowed'
                              : 'pointer',
                            boxShadow: processing[req.instructorId]
                              ? 'none'
                              : '0 4px 12px rgba(76,175,80,0.4)',
                            minWidth: '100px',
                            transition: 'all 0.2s',
                          }}
                        >
                          {processing[req.instructorId] === 'approve'
                            ? '⏳...'
                            : '✅ Approve'}
                        </button>
                        <button
                          onClick={() => setShowRejectModal(req.instructorId)}
                          disabled={!!processing[req.instructorId]}
                          style={{
                            padding: '10px 20px',
                            background: processing[req.instructorId]
                              ? '#bdbdbd'
                              : 'linear-gradient(135deg,#f44336,#c62828)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: 'bold',
                            fontSize: '13px',
                            cursor: processing[req.instructorId]
                              ? 'not-allowed'
                              : 'pointer',
                            boxShadow: processing[req.instructorId]
                              ? 'none'
                              : '0 4px 12px rgba(244,67,54,0.35)',
                            minWidth: '100px',
                            transition: 'all 0.2s',
                          }}
                        >
                          {processing[req.instructorId] === 'reject'
                            ? '⏳...'
                            : '❌ Reject'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══ EXAM REQUESTS TAB ══ */}
        {activeTab === 'exam-requests' && (
          <div>
            <input
              type="text"
              placeholder="🔍 Search exam requests..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '11px 15px',
                fontSize: '14px',
                border: '2px solid #e0e0e0',
                borderRadius: '10px',
                outline: 'none',
                boxSizing: 'border-box',
                backgroundColor: '#fff',
                marginBottom: '14px',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
              onBlur={(e) => (e.target.style.borderColor = '#e0e0e0')}
            />

            {filteredExamRequests.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '60px 20px',
                  backgroundColor: '#fff',
                  borderRadius: '16px',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
                }}
              >
                <div style={{ fontSize: '70px' }}>✅</div>
                <h2 style={{ color: '#4CAF50', margin: '10px 0 8px' }}>
                  {search ? 'No Results Found' : 'No Pending Exam Requests'}
                </h2>
                <p style={{ color: '#aaa' }}>
                  {search
                    ? 'Try different search terms.'
                    : 'All student exam requests have been processed.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {filteredExamRequests.map((req) => (
                  <div
                    key={req.assignmentId}
                    style={{
                      backgroundColor: '#fff',
                      borderRadius: '14px',
                      padding: '18px 22px',
                      boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '14px',
                      borderLeft: '5px solid #FF9800',
                      transition: 'box-shadow 0.2s',
                    }}
                    onMouseOver={(e) =>
                      (e.currentTarget.style.boxShadow =
                        '0 6px 20px rgba(0,0,0,0.12)')
                    }
                    onMouseOut={(e) =>
                      (e.currentTarget.style.boxShadow =
                        '0 2px 10px rgba(0,0,0,0.07)')
                    }
                  >
                    <div
                      style={{
                        display: 'flex',
                        gap: '14px',
                        alignItems: 'center',
                        flex: 1,
                      }}
                    >
                      <div
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg,#1a237e,#4a148c)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '20px',
                          fontWeight: 'bold',
                          color: '#fff',
                          flexShrink: 0,
                          boxShadow: '0 4px 10px rgba(26,35,126,0.3)',
                        }}
                      >
                        {(req.studentName || 'S')[0].toUpperCase()}
                      </div>
                      <div>
                        <h3
                          style={{
                            margin: '0 0 3px',
                            color: '#1a237e',
                            fontSize: '15px',
                            fontWeight: '800',
                          }}
                        >
                          {req.studentName || 'Unknown Student'}
                        </h3>
                        <p
                          style={{
                            margin: '0 0 5px',
                            color: '#888',
                            fontSize: '13px',
                          }}
                        >
                          📧 {req.studentEmail || 'N/A'}
                        </p>
                        <div
                          style={{
                            display: 'flex',
                            gap: '8px',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                          }}
                        >
                          <span
                            style={{
                              padding: '3px 10px',
                              backgroundColor: '#e8eaf6',
                              color: '#1a237e',
                              borderRadius: '20px',
                              fontSize: '12px',
                              fontWeight: 'bold',
                            }}
                          >
                            📝 {req.examTitle || req.examId}
                          </span>
                          <span style={{ color: '#ccc', fontSize: '12px' }}>
                            🕐{' '}
                            {new Date(req.requestedAt).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                      <button
                        onClick={() => handleExamAction(req.assignmentId, 'approve')}
                        disabled={!!processing[req.assignmentId]}
                        style={{
                          padding: '10px 20px',
                          background: processing[req.assignmentId]
                            ? '#bdbdbd'
                            : 'linear-gradient(135deg,#4CAF50,#2e7d32)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '8px',
                          fontWeight: 'bold',
                          fontSize: '13px',
                          cursor: processing[req.assignmentId]
                            ? 'not-allowed'
                            : 'pointer',
                          boxShadow: processing[req.assignmentId]
                            ? 'none'
                            : '0 4px 12px rgba(76,175,80,0.4)',
                          minWidth: '100px',
                          transition: 'all 0.2s',
                        }}
                      >
                        {processing[req.assignmentId] === 'approve'
                          ? '⏳...'
                          : '✅ Approve'}
                      </button>
                      <button
                        onClick={() => handleExamAction(req.assignmentId, 'reject')}
                        disabled={!!processing[req.assignmentId]}
                        style={{
                          padding: '10px 20px',
                          background: processing[req.assignmentId]
                            ? '#bdbdbd'
                            : 'linear-gradient(135deg,#f44336,#c62828)',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '8px',
                          fontWeight: 'bold',
                          fontSize: '13px',
                          cursor: processing[req.assignmentId]
                            ? 'not-allowed'
                            : 'pointer',
                          boxShadow: processing[req.assignmentId]
                            ? 'none'
                            : '0 4px 12px rgba(244,67,54,0.35)',
                          minWidth: '100px',
                          transition: 'all 0.2s',
                        }}
                      >
                        {processing[req.assignmentId] === 'reject'
                          ? '⏳...'
                          : '❌ Reject'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ... (rest of the tabs: assign, students, exams - keep your existing code) ... */}

        {/* Continue with ASSIGN, STUDENTS, and EXAMS tabs from your original code */}
        {activeTab === 'assign' && (
          <div
            style={{
              backgroundColor: '#fff',
              borderRadius: '16px',
              padding: '32px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
              maxWidth: '600px',
            }}
          >
            <h2 style={{ margin: '0 0 6px', color: '#1a237e', fontSize: '20px' }}>
              ➕ Assign Exam Directly
            </h2>
            <p style={{ color: '#999', marginBottom: '25px', fontSize: '13px' }}>
              Grant a student immediate exam access without waiting for a request.
            </p>

            <div style={{ marginBottom: '18px' }}>
              <label
                style={{
                  display: 'block',
                  fontWeight: 'bold',
                  fontSize: '14px',
                  marginBottom: '7px',
                  color: '#333',
                }}
              >
                👤 Select Student ({students.length} registered)
              </label>
              <select
                value={assignForm.studentId}
                onChange={(e) =>
                  setAssignForm((p) => ({ ...p, studentId: e.target.value }))
                }
                style={{
                  width: '100%',
                  padding: '11px',
                  fontSize: '14px',
                  border: '2px solid #e0e0e0',
                  borderRadius: '9px',
                  backgroundColor: '#f9f9f9',
                  outline: 'none',
                  cursor: 'pointer',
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
              <label
                style={{
                  display: 'block',
                  fontWeight: 'bold',
                  fontSize: '14px',
                  marginBottom: '7px',
                  color: '#333',
                }}
              >
                📝 Select Exam ({exams.length} available)
              </label>
              <select
                value={assignForm.examId}
                onChange={(e) =>
                  setAssignForm((p) => ({ ...p, examId: e.target.value }))
                }
                style={{
                  width: '100%',
                  padding: '11px',
                  fontSize: '14px',
                  border: '2px solid #e0e0e0',
                  borderRadius: '9px',
                  backgroundColor: '#f9f9f9',
                  outline: 'none',
                  cursor: 'pointer',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#1a237e')}
                onBlur={(e) => (e.target.style.borderColor = '#e0e0e0')}
              >
                <option value="">-- Choose an Exam --</option>
                {exams.map((ex) => (
                  <option key={ex.examId} value={ex.examId}>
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
                color: '#fff',
                border: 'none',
                borderRadius: '10px',
                fontWeight: 'bold',
                fontSize: '15px',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(26,35,126,0.4)',
                transition: 'transform 0.2s',
              }}
              onMouseOver={(e) =>
                (e.currentTarget.style.transform = 'translateY(-2px)')
              }
              onMouseOut={(e) =>
                (e.currentTarget.style.transform = 'translateY(0)')
              }
            >
              ✅ Assign Exam to Student
            </button>
          </div>
        )}

        {/* Keep your existing STUDENTS and EXAMS tab code here */}
      </div>

      {/* ══ REJECT MODAL ══ */}
      {showRejectModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 2000,
          }}
          onClick={() => setShowRejectModal(null)}
        >
          <div
            style={{
              backgroundColor: '#fff',
              borderRadius: '16px',
              padding: '30px',
              maxWidth: '500px',
              width: '90%',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ marginTop: 0 }}>❌ Reject Permission Request</h2>
            <p style={{ color: '#666', marginBottom: '20px' }}>
              Please provide a reason for rejecting this request:
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              style={{
                width: '100%',
                minHeight: '100px',
                padding: '12px',
                fontSize: '14px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                resize: 'vertical',
                fontFamily: 'inherit',
                boxSizing: 'border-box',
                marginBottom: '20px',
              }}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowRejectModal(null);
                  setRejectReason('');
                }}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#e0e0e0',
                  color: '#333',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleRejectPermission(showRejectModal)}
                style={{
                  padding: '10px 20px',
                  background: 'linear-gradient(135deg,#f44336,#c62828)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

export default AdminDashboard;