import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function InstructorDashboard() {
  const { getToken, userData, logout } = useAuth();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [permissionStatus,setPermissionStatus] = useState(null);
  const [showRequestModal,setShowRequestModal] = useState(false);
  const [requestReason, setRequestReason] = useState('');
  const [submittingRequest,setSubmittingRequest] = useState(false);
  const [selectedExamResults, setSelectedExamResults] = useState(null);
  const [studentResults, setStudentResults] = useState([]);
  const [loadingResults, setLoadingResults] = useState(false);

  // 🆕 NEW states for student requests
  const [studentRequests, setStudentRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [processingRequest, setProcessingRequest] = useState({});

  // ── fetch permission status ─────────────────────────────────────────────
  const fetchPermissionStatus = useCallback(async () => {
    try {
      const token = await getToken();
      const response = await axios.get(`${API_URL}/permissions/my-status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPermissionStatus(response.data);
    } catch (error) {
      console.error('Error fetching permission status:', error);
    }
  }, [getToken]);

  // ── fetch exams ─────────────────────────────────────────────────────────
  const fetchExams = useCallback(async () => {
    try {
      const token = await getToken();
      const response = await axios.get(`${API_URL}/exams/my-exams`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setExams(response.data);
    } catch (error) {
      console.error('Error fetching exams:', error);
    }
    setLoading(false);
  }, [getToken]);

  // 🆕 NEW: fetch student requests for this teacher's exams
  const fetchStudentRequests = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const token = await getToken();
      const response = await axios.get(
        `${API_URL}/permissions/exam-access/teacher-requests`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setStudentRequests(response.data || []);
    } catch (error) {
      console.error('Error fetching student requests:', error);
    }
    setLoadingRequests(false);
  }, [getToken]);

  useEffect(() => {
    fetchPermissionStatus();
    fetchExams();
    fetchStudentRequests(); // 🆕 NEW
  }, [fetchExams, fetchPermissionStatus, fetchStudentRequests]);

  // ── request permission from admin ───────────────────────────────────────
  const requestPermission = async () => {
    if (!requestReason.trim()) {
      alert('❌ Please provide a reason for your request');
      return;
    }

    setSubmittingRequest(true);
    try {
      const token = await getToken();
      await axios.post(
        `${API_URL}/permissions/request`,
        { reason: requestReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('✅ Permission request submitted! Waiting for admin approval.');
      setRequestReason('');
      setShowRequestModal(false);
      fetchPermissionStatus();
    } catch (error) {
      console.error('Error requesting permission:', error);
      alert(error.response?.data?.error || '❌ Error submitting request');
    }
    setSubmittingRequest(false);
  };

  // 🆕 NEW: Approve student request
  const approveStudentRequest = async (examId, studentId) => {
    const key = `${examId}_${studentId}`;
    setProcessingRequest(prev => ({ ...prev, [key]: true }));
    try {
      const token = await getToken();
      await axios.post(
        `${API_URL}/permissions/exam-access/approve/${examId}/${studentId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('✅ Student approved successfully!');
      fetchStudentRequests();
    } catch (error) {
      alert(error.response?.data?.error || '❌ Error approving student');
    }
    setProcessingRequest(prev => ({ ...prev, [key]: false }));
  };

  // 🆕 NEW: Reject student request
  const rejectStudentRequest = async (examId, studentId) => {
    const key = `${examId}_${studentId}`;
    setProcessingRequest(prev => ({ ...prev, [key]: true }));
    try {
      const token = await getToken();
      await axios.post(
        `${API_URL}/permissions/exam-access/reject/${examId}/${studentId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('❌ Student request rejected.');
      fetchStudentRequests();
    } catch (error) {
      alert(error.response?.data?.error || '❌ Error rejecting student');
    }
    setProcessingRequest(prev => ({ ...prev, [key]: false }));
  };

  const deleteExam = async (examId) => {
    if (!window.confirm('Are you sure you want to delete this exam?')) return;
    try {
      const token = await getToken();
      await axios.delete(`${API_URL}/exams/${examId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setExams(exams.filter(e => e.examID !== examId && e.id !== examId));
      alert('✅ Exam deleted successfully');
    } catch (error) {
      console.error('Error deleting exam:', error);
      alert('❌ Error deleting exam');
    }
  };

  const fetchStudentResults = async (examId) => {
    setLoadingResults(true);
    try {
      const token = await getToken();
      const response = await axios.get(`${API_URL}/answers/${examId}/results`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStudentResults(response.data);
      setSelectedExamResults(examId);
    } catch (error) {
      console.error('Error fetching results:', error);
      alert('❌ Error fetching results');
    }
    setLoadingResults(false);
  };

  const downloadResultsCSV = () => {
    const exam = exams.find(e => (e.examID || e.id) === selectedExamResults);
    let csv = 'Student Name,Score,Total Marks,Percentage,Grade,Status,Submitted At\n';
    studentResults.forEach(result => {
      const percentage = result.percentage || 0;
      const status = result.passed ? 'PASS' : 'FAIL';
      csv += `${result.studentName || 'N/A'},${result.score},${result.totalPossible || exam?.totalMarks},${percentage}%,${result.grade || 'N/A'},${status},${result.submittedAt || 'N/A'}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exam?.title || 'exam'}_results.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to logout?')) {
      await logout();
      navigate('/login');
    }
  };

  const stats = {
    total: exams.length,
    active: exams.filter(e => e.isActive).length,
    inactive: exams.filter(e => !e.isActive).length,
    totalMarks: exams.reduce((sum, e) => sum + (e.totalMarks || 0), 0),
  };

  const styles = {
    container: {
      maxWidth: '1400px', margin: '0 auto',
      padding: '30px 20px',
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      backgroundColor: '#f5f7fa', minHeight: '100vh',
    },
    header: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '30px', borderRadius: '15px', color: 'white',
      marginBottom: '30px',
      boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)',
      display: 'flex', justifyContent: 'space-between',
      alignItems: 'center', flexWrap: 'wrap', gap: '20px',
    },
    headerLeft: { flex: 1 },
    headerRight: {
      display: 'flex', gap: '15px',
      alignItems: 'center', flexWrap: 'wrap',
    },
    h1: { fontSize: '32px', margin: '0 0 10px 0', fontWeight: '700' },
    welcomeText: { fontSize: '18px', margin: '0', opacity: '0.9' },
    btnLogout: {
      padding: '10px 24px',
      background: 'rgba(255, 255, 255, 0.2)', color: 'white',
      border: '2px solid white', borderRadius: '8px',
      fontSize: '14px', fontWeight: '600', cursor: 'pointer',
      transition: 'all 0.3s ease',
    },
    profileCard: {
      background: 'rgba(255, 255, 255, 0.15)',
      padding: '10px 20px', borderRadius: '8px',
      display: 'flex', alignItems: 'center', gap: '10px',
    },
    tabContainer: {
      display: 'flex', gap: '10px', marginBottom: '30px',
      flexWrap: 'wrap', backgroundColor: 'white',
      padding: '15px', borderRadius: '12px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    },
    tab: {
      padding: '12px 24px', border: 'none', borderRadius: '8px',
      fontSize: '15px', fontWeight: '600', cursor: 'pointer',
      transition: 'all 0.3s ease', backgroundColor: 'transparent', color: '#666',
    },
    activeTab: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white', boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
      gap: '20px', marginBottom: '30px',
    },
    statCard: {
      background: 'white', borderRadius: '15px', padding: '25px',
      display: 'flex', alignItems: 'center', gap: '20px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
      transition: 'all 0.3s ease', cursor: 'pointer',
    },
    statIcon: { fontSize: '48px', lineHeight: '1' },
    statNumber: { fontSize: '36px', margin: '0 0 5px 0', fontWeight: '700', color: '#1a1a1a' },
    statLabel: { margin: '0', color: '#666', fontSize: '14px', fontWeight: '500' },
    card: {
      background: 'white', borderRadius: '15px', padding: '30px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)', marginBottom: '20px',
    },
    sectionTitle: {
      fontSize: '24px', fontWeight: '700', color: '#1a1a1a',
      marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px',
    },
    formGroup: { marginBottom: '20px' },
    label: {
      display: 'block', marginBottom: '8px',
      fontWeight: '600', color: '#333', fontSize: '14px',
    },
    input: {
      width: '100%', padding: '12px 15px', borderRadius: '8px',
      border: '2px solid #e0e0e0', fontSize: '15px', boxSizing: 'border-box',
    },
    textarea: {
      width: '100%', padding: '12px 15px', borderRadius: '8px',
      border: '2px solid #e0e0e0', fontSize: '15px', minHeight: '100px',
      resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit',
    },
    select: {
      width: '100%', padding: '12px 15px', borderRadius: '8px',
      border: '2px solid #e0e0e0', fontSize: '15px',
      backgroundColor: 'white', cursor: 'pointer', boxSizing: 'border-box',
    },
    btnSuccess: {
      padding: '12px 30px',
      background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
      color: 'white', border: 'none', borderRadius: '8px',
      fontSize: '15px', fontWeight: '600', cursor: 'pointer',
      transition: 'all 0.3s ease',
      boxShadow: '0 4px 12px rgba(40, 167, 69, 0.3)',
      textDecoration: 'none', display: 'inline-block',
    },
    btnPrimary: {
      padding: '10px 20px', background: '#007bff', color: 'white',
      border: 'none', borderRadius: '8px', fontSize: '14px',
      fontWeight: '600', cursor: 'pointer', transition: 'all 0.3s ease',
      textDecoration: 'none', display: 'inline-block',
    },
    btnInfo: {
      padding: '10px 20px', background: '#17a2b8', color: 'white',
      border: 'none', borderRadius: '8px', fontSize: '14px',
      fontWeight: '600', cursor: 'pointer', transition: 'all 0.3s ease',
      textDecoration: 'none', display: 'inline-block',
    },
    btnDanger: {
      padding: '10px 20px', background: '#dc3545', color: 'white',
      border: 'none', borderRadius: '8px', fontSize: '14px',
      fontWeight: '600', cursor: 'pointer', transition: 'all 0.3s ease',
    },
    btnWarning: {
      padding: '12px 30px', background: '#ffc107', color: '#1a1a1a',
      border: 'none', borderRadius: '8px', fontSize: '15px',
      fontWeight: '600', cursor: 'pointer', transition: 'all 0.3s ease',
    },
    examCard: {
      background: 'white', borderRadius: '12px', padding: '24px',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)', marginBottom: '15px',
      transition: 'all 0.3s ease', border: '1px solid #e9ecef',
    },
    table: { width: '100%', borderCollapse: 'collapse', marginTop: '20px' },
    th: {
      backgroundColor: '#667eea', color: 'white', padding: '15px',
      textAlign: 'left', fontWeight: '600', fontSize: '14px',
    },
    td: { padding: '15px', borderBottom: '1px solid #e0e0e0', fontSize: '14px' },
    modal: {
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex', justifyContent: 'center',
      alignItems: 'center', zIndex: 1000,
    },
    modalContent: {
      background: 'white', borderRadius: '15px', padding: '30px',
      maxWidth: '500px', width: '90%', maxHeight: '90vh', overflow: 'auto',
    },
    alertBox: {
      padding: '20px', borderRadius: '12px', marginBottom: '20px',
      display: 'flex', alignItems: 'center', gap: '15px',
    },
    permissionBadge: {
      padding: '8px 16px', borderRadius: '20px',
      fontSize: '13px', fontWeight: '600', display: 'inline-block',
    },
  };

  // ── Permission badge ────────────────────────────────────────────────────
  const renderPermissionBadge = () => {
    if (!permissionStatus) return null;
    const statusConfig = {
      approved: { bg: '#d4edda', color: '#155724', icon: '✅', text: 'Approved' },
      pending: { bg: '#fff3cd', color: '#856404', icon: '⏳', text: 'Pending Approval' },
      rejected: { bg: '#f8d7da', color: '#721c24', icon: '❌', text: 'Rejected' },
      none: { bg: '#e2e3e5', color: '#383d41', icon: '⚠️', text: 'No Permission' },
    };
    const status = permissionStatus.status || 'none';
    const config = statusConfig[status];
    return (
      <div style={{
        ...styles.permissionBadge,
        backgroundColor: config.bg, color: config.color,
      }}>
        {config.icon} {config.text}
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <style>{` @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } } .stat-card:hover { transform: translateY(-5px); box-shadow: 0 8px 20px rgba(0,0,0,0.12); } .btn-success:hover, .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(102,126,234,0.4); } .btn-danger:hover { background: #c82333; transform: translateY(-2px); } .btn-info:hover { background: #117a8b; transform: translateY(-2px); } .btn-logout:hover { background: rgba(255,255,255,0.3); } .exam-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.12); transform: translateY(-2px); } select:focus, input:focus, textarea:focus { outline: none; border-color: #667eea; box-shadow: 0 0 0 3px rgba(102,126,234,0.1); } .tab:hover { background-color: #f0f0f0; } `}</style>

      {/* ── Header ── */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <h1 style={styles.h1}>👨‍🏫 Instructor Dashboard</h1>
          <p style={styles.welcomeText}>
            Welcome back, {userData?.name || 'Instructor'}!
          </p>
        </div>
        <div style={styles.headerRight}>
          <div style={styles.profileCard}>
            <div style={{ fontSize: '24px' }}>👤</div>
            <div>
              <div style={{ fontWeight: 'bold', fontSize: '14px' }}>
                {userData?.name || 'Instructor'}
              </div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>{userData?.email}</div>
            </div>
          </div>
          <button onClick={handleLogout} style={styles.btnLogout} className="btn-logout">
            🚪 Logout
          </button>
        </div>
      </div>

      {/* ── Permission Request Modal ── */}
      {showRequestModal && (
        <div style={styles.modal} onClick={() => setShowRequestModal(false)}>
          <div style={styles.modalContent} onClick={e => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>📝 Request Permission to Create Exams</h2>
            <div style={styles.formGroup}>
              <label style={styles.label}>Reason for Request *</label>
              <textarea
                style={styles.textarea}
                value={requestReason}
                onChange={e => setRequestReason(e.target.value)}
                placeholder="Please explain why you need permission to create exams..."
                required
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowRequestModal(false)}
                style={{ ...styles.btnDanger, padding: '10px 20px' }}
              >
                Cancel
              </button>
              <button
                onClick={requestPermission}
                disabled={submittingRequest}
                style={{ ...styles.btnSuccess, padding: '10px 20px' }}
                className="btn-success"
              >
                {submittingRequest ? '⏳ Submitting...' : '✅ Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Tabs ── */}
      <div style={styles.tabContainer}>
        <button
          style={{ ...styles.tab, ...(activeTab === 'dashboard' ? styles.activeTab : {}) }}
          onClick={() => setActiveTab('dashboard')}
          className="tab"
        >
          📊 Dashboard
        </button>

        {/* 🆕 NEW: Student Requests tab with badge */}
        <button
          style={{ ...styles.tab, ...(activeTab === 'student-requests' ? styles.activeTab : {}) }}
          onClick={() => { setActiveTab('student-requests'); fetchStudentRequests(); }}
          className="tab"
        >
          📨 Student Requests
          {studentRequests.length > 0 && (
            <span style={{
              marginLeft: '8px',
              backgroundColor: activeTab === 'student-requests' ? 'rgba(255,255,255,0.3)' : '#dc3545',
              color: 'white', borderRadius: '50%',
              padding: '2px 7px', fontSize: '12px', fontWeight: '800',
            }}>
              {studentRequests.length}
            </span>
          )}
        </button>

        <button
          style={{ ...styles.tab, ...(activeTab === 'results' ? styles.activeTab : {}) }}
          onClick={() => setActiveTab('results')}
          className="tab"
        >
          📄 View Results
        </button>

        <button
          style={{ ...styles.tab, ...(activeTab === 'profile' ? styles.activeTab : {}) }}
          onClick={() => setActiveTab('profile')}
          className="tab"
        >
          👤 Profile
        </button>
      </div>

      {/* ══════════ DASHBOARD TAB ══════════ */}
      {activeTab === 'dashboard' && (
        <>
          {permissionStatus?.status === 'pending' && (
            <div style={{
              ...styles.alertBox, backgroundColor: '#fff3cd', border: '2px solid #ffc107',
            }}>
              <div style={{ fontSize: '36px' }}>⏳</div>
              <div>
                <h3 style={{ margin: '0 0 5px 0' }}>Permission Request Pending</h3>
                <p style={{ margin: 0, color: '#856404' }}>
                  Your request to create exams is awaiting admin approval.
                </p>
              </div>
            </div>
          )}

          {permissionStatus?.status === 'rejected' && (
            <div style={{
              ...styles.alertBox, backgroundColor: '#f8d7da', border: '2px solid #dc3545',
            }}>
              <div style={{ fontSize: '36px' }}>❌</div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: '0 0 5px 0' }}>Permission Rejected</h3>
                <p style={{ margin: '0 0 10px 0', color: '#721c24' }}>
                  {permissionStatus.rejectionReason || 'Your request was rejected.'}
                </p>
                <button onClick={() => setShowRequestModal(true)} style={styles.btnWarning}>
                  Request Again
                </button>
              </div>
            </div>
          )}

          {(!permissionStatus || permissionStatus.status === 'none') && (
            <div style={{
              ...styles.alertBox, backgroundColor: '#e2e3e5', border: '2px solid #6c757d',
            }}>
              <div style={{ fontSize: '36px' }}>🔒</div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: '0 0 5px 0' }}>Permission Required</h3>
                <p style={{ margin: '0 0 10px 0', color: '#383d41' }}>
                  You need admin approval to create exams.
                </p>
                <button
                  onClick={() => setShowRequestModal(true)}
                  style={styles.btnPrimary}
                  className="btn-primary"
                >
                  📝 Request Permission
                </button>
              </div>
            </div>
          )}

          {/* Stats */}
          <div style={styles.statsGrid}>
            <div style={{ ...styles.statCard, borderLeft: '5px solid #007bff' }} className="stat-card">
              <div style={styles.statIcon}>📚</div>
              <div>
                <h3 style={styles.statNumber}>{stats.total}</h3>
                <p style={styles.statLabel}>Total Exams</p>
              </div>
            </div>
            <div style={{ ...styles.statCard, borderLeft: '5px solid #28a745' }} className="stat-card">
              <div style={styles.statIcon}>✅</div>
              <div>
                <h3 style={styles.statNumber}>{stats.active}</h3>
                <p style={styles.statLabel}>Active Exams</p>
              </div>
            </div>
            <div style={{ ...styles.statCard, borderLeft: '5px solid #fd7e14' }} className="stat-card">
              <div style={styles.statIcon}>⏸️</div>
              <div>
                <h3 style={styles.statNumber}>{stats.inactive}</h3>
                <p style={styles.statLabel}>Inactive Exams</p>
              </div>
            </div>
            {/* 🆕 NEW stat card for pending student requests */}
            <div style={{ ...styles.statCard, borderLeft: '5px solid #dc3545' }} className="stat-card"
              onClick={() => setActiveTab('student-requests')}
            >
              <div style={styles.statIcon}>📨</div>
              <div>
                <h3 style={styles.statNumber}>{studentRequests.length}</h3>
                <p style={styles.statLabel}>Pending Student Requests</p>
              </div>
            </div>
          </div>

          {/* My Exams */}
          <div style={styles.card}>
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', marginBottom: '20px',
              flexWrap: 'wrap', gap: '10px',
            }}>
              <h2 style={styles.sectionTitle}>
                <span>📋</span> My Exams
              </h2>
              {permissionStatus?.status === 'approved' ? (
                <Link to="/create-exam" style={styles.btnSuccess} className="btn-success">
                  + Create New Exam
                </Link>
              ) : (
                <button
                  onClick={() => alert('⚠️ You need admin approval to create exams')}
                  style={{ ...styles.btnSuccess, opacity: 0.6, cursor: 'not-allowed' }}
                >
                  🔒 Create New Exam (Locked)
                </button>
              )}
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <div style={{
                  border: '4px solid #f3f3f3', borderTop: '4px solid #667eea',
                  borderRadius: '50%', width: '50px', height: '50px',
                  animation: 'spin 1s linear infinite', margin: '0 auto 20px',
                }}></div>
                <p>Loading exams...</p>
              </div>
            ) : exams.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px' }}>
                <div style={{ fontSize: '80px', marginBottom: '20px', opacity: '0.5' }}>📝</div>
                <h3>No Exams Yet</h3>
                <p style={{ color: '#666', marginBottom: '20px' }}>
                  {permissionStatus?.status === 'approved'
                    ? 'Get started by creating your first exam!'
                    : 'Request admin permission to start creating exams.'}
                </p>
                {permissionStatus?.status === 'approved' ? (
                  <Link to="/create-exam" style={styles.btnPrimary} className="btn-primary">
                    Create Your First Exam
                  </Link>
                ) : (
                  <button
                    onClick={() => setShowRequestModal(true)}
                    style={styles.btnPrimary}
                    className="btn-primary"
                  >
                    Request Permission
                  </button>
                )}
              </div>
            ) : (
              exams.map(exam => (
                <div key={exam.examID || exam.id} style={styles.examCard} className="exam-card">
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'start', flexWrap: 'wrap', gap: '15px',
                  }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: '0 0 10px 0', fontSize: '20px', color: '#1a1a1a' }}>
                        {exam.title}
                      </h3>
                      {exam.description && (
                        <p style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>
                          {exam.description}
                        </p>
                      )}
                      <div style={{
                        display: 'flex', gap: '20px',
                        flexWrap: 'wrap', marginBottom: '10px',
                      }}>
                        <span style={{ color: '#666' }}>⏱️ <strong>{exam.duration}</strong> min</span>
                        <span style={{ color: '#666' }}>📋 <strong>{exam.totalMarks}</strong> marks</span>
                        <span style={{ color: '#666' }}>❓ <strong>{exam.questions?.length || 0}</strong> questions</span>
                        <span style={{
                          padding: '4px 12px', borderRadius: '20px',
                          fontSize: '12px', fontWeight: '600',
                          background: exam.isActive ? '#d4edda' : '#f8d7da',
                          color: exam.isActive ? '#155724' : '#721c24',
                        }}>
                          {exam.isActive ? '🟢 Active' : '🔴 Inactive'}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <Link
                        to={`/create-exam?edit=${exam.examID || exam.id}`}
                        style={styles.btnPrimary} className="btn-primary"
                      >
                        ✏️ Edit
                      </Link>
                      <button
                        onClick={() => { fetchStudentResults(exam.examID || exam.id); setActiveTab('results'); }}
                        style={styles.btnInfo} className="btn-info"
                      >
                        📊 Results
                      </button>
                      <button
                        onClick={() => deleteExam(exam.examID || exam.id)}
                        style={styles.btnDanger} className="btn-danger"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* ══════════ 🆕 STUDENT REQUESTS TAB ══════════ */}
      {activeTab === 'student-requests' && (
        <div style={styles.card}>
          <h2 style={styles.sectionTitle}>
            <span>📨</span> Student Exam Requests
          </h2>

          {loadingRequests ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <div style={{
                border: '4px solid #f3f3f3', borderTop: '4px solid #667eea',
                borderRadius: '50%', width: '50px', height: '50px',
                animation: 'spin 1s linear infinite', margin: '0 auto 20px',
              }}></div>
              <p>Loading requests...</p>
            </div>
          ) : studentRequests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px' }}>
              <div style={{ fontSize: '80px', marginBottom: '20px', opacity: '0.5' }}>📭</div>
              <h3>No Pending Requests</h3>
              <p style={{ color: '#666' }}>
                No students have requested access to your exams yet.
              </p>
            </div>
          ) : (
            <div>
              {/* Info box */}
              <div style={{
                padding: '14px 18px', backgroundColor: '#e3f2fd',
                borderRadius: '10px', border: '2px solid #90CAF9',
                marginBottom: '20px', fontSize: '14px', color: '#1565c0',
              }}>
                📋 You have <strong>{studentRequests.length}</strong> pending
                student request(s). Approve or reject below.
              </div>

              {/* Request cards */}
              {studentRequests.map(req => {
                const key         = `${req.examId}_${req.studentId}`;
                const isProcessing = processingRequest[key];

                return (
                  <div key={key} style={{
                    backgroundColor: '#fff', borderRadius: '12px',
                    padding: '20px', marginBottom: '15px',
                    border: '2px solid #e9ecef',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.07)',
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', flexWrap: 'wrap', gap: '15px',
                  }}>
                    {/* Left - Student Info */}
                    <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                      <div style={{
                        width: '50px', height: '50px', borderRadius: '50%',
                        backgroundColor: '#667eea', color: 'white',
                        display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: '22px',
                        fontWeight: 'bold', flexShrink: 0,
                      }}>
                        {(req.studentName || 'S')[0].toUpperCase()}
                      </div>
                      <div>
                        <h3 style={{ margin: '0 0 5px', color: '#1a237e', fontSize: '16px' }}>
                          {req.studentName || 'Unknown Student'}
                        </h3>
                        <p style={{ margin: '0 0 3px', color: '#666', fontSize: '13px' }}>
                          📧 {req.studentEmail || 'N/A'}
                        </p>
                        <p style={{ margin: '0 0 3px', color: '#444', fontSize: '14px' }}>
                          📝 Exam: <strong>{req.examTitle}</strong>
                        </p>
                        <p style={{ margin: 0, color: '#999', fontSize: '12px' }}>
                          📅 {new Date(req.requestedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Right - Actions */}
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        onClick={() => approveStudentRequest(req.examId, req.studentId)}
                        disabled={isProcessing}
                        style={{
                          padding: '12px 24px',
                          backgroundColor: isProcessing ? '#ccc' : '#28a745',
                          color: 'white', border: 'none', borderRadius: '8px',
                          fontWeight: 'bold', fontSize: '14px',
                          cursor: isProcessing ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {isProcessing ? '⏳' : '✅ Approve'}
                      </button>
                      <button
                        onClick={() => rejectStudentRequest(req.examId, req.studentId)}
                        disabled={isProcessing}
                        style={{
                          padding: '12px 24px',
                          backgroundColor: isProcessing ? '#ccc' : '#dc3545',
                          color: 'white', border: 'none', borderRadius: '8px',
                          fontWeight: 'bold', fontSize: '14px',
                          cursor: isProcessing ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {isProcessing ? '⏳' : '❌ Reject'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ══════════ RESULTS TAB ══════════ */}
      {activeTab === 'results' && (
        <div style={styles.card}>
          <h2 style={styles.sectionTitle}>
            <span>📊</span> Student Results
          </h2>

          <div style={styles.formGroup}>
            <label style={styles.label}>Select Exam to View Results</label>
            <select
              style={styles.select}
              value={selectedExamResults || ''}
              onChange={e => fetchStudentResults(e.target.value)}
            >
              <option value="">-- Select an Exam --</option>
              {exams.map(exam => (
                <option key={exam.examID || exam.id} value={exam.examID || exam.id}>
                  {exam.title}
                </option>
              ))}
            </select>
          </div>

          {loadingResults ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <div style={{
                border: '4px solid #f3f3f3', borderTop: '4px solid #667eea',
                borderRadius: '50%', width: '50px', height: '50px',
                animation: 'spin 1s linear infinite', margin: '0 auto 20px',
              }}></div>
              <p>Loading results...</p>
            </div>
          ) : selectedExamResults && studentResults.length > 0 ? (
            <>
              <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button onClick={downloadResultsCSV} style={styles.btnSuccess} className="btn-success">
                  📥 Download CSV
                </button>
                <div style={{
                  padding: '12px 20px', background: '#e8eaf6',
                  borderRadius: '8px', fontWeight: 'bold', color: '#1a237e',
                }}>
                  Total Submissions: {studentResults.length}
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>#</th>
                      <th style={styles.th}>Student Name</th>
                      <th style={styles.th}>Score</th>
                      <th style={styles.th}>Percentage</th>
                      <th style={styles.th}>Grade</th>
                      <th style={styles.th}>Status</th>
                      <th style={styles.th}>Submitted At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentResults.map((result, index) => {
                      const passed = result.passed || result.percentage >= 50;
                      return (
                        <tr key={index} style={{ backgroundColor: index % 2 === 0 ? '#f9f9f9' : 'white' }}>
                          <td style={styles.td}>{index + 1}</td>
                          <td style={styles.td}>{result.studentName || 'N/A'}</td>
                          <td style={styles.td}>
                            <strong>{result.score}</strong> / {result.totalPossible || 'N/A'}
                          </td>
                          <td style={styles.td}>
                            <span style={{
                              padding: '4px 10px', borderRadius: '12px', fontWeight: '600',
                              backgroundColor: passed ? '#d4edda' : '#f8d7da',
                              color: passed ? '#155724' : '#721c24',
                            }}>
                              {result.percentage}%
                            </span>
                          </td>
                          <td style={styles.td}><strong>{result.grade || 'N/A'}</strong></td>
                          <td style={styles.td}>
                            <span style={{
                              padding: '4px 10px', borderRadius: '12px',
                              fontWeight: '600', fontSize: '12px',
                              backgroundColor: passed ? '#d4edda' : '#f8d7da',
                              color: passed ? '#155724' : '#721c24',
                            }}>
                              {passed ? '✅ Pass' : '❌ Fail'}
                            </span>
                          </td>
                          <td style={styles.td}>{result.submittedAt || 'N/A'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : selectedExamResults ? (
            <div style={{ textAlign: 'center', padding: '60px' }}>
              <div style={{ fontSize: '80px', marginBottom: '20px', opacity: '0.5' }}>📭</div>
              <h3>No Results Yet</h3>
              <p style={{ color: '#666' }}>No students have submitted this exam yet.</p>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px' }}>
              <div style={{ fontSize: '80px', marginBottom: '20px', opacity: '0.5' }}>📊</div>
              <h3>Select an Exam</h3>
              <p style={{ color: '#666' }}>Choose an exam from the dropdown to view student results.</p>
            </div>
          )}
        </div>
      )}

      {/* ══════════ PROFILE TAB ══════════ */}
      {activeTab === 'profile' && (
        <div style={styles.card}>
          <h2 style={styles.sectionTitle}><span>👤</span> Profile Information</h2>
          <div style={{ maxWidth: '600px' }}>
            <div style={{ marginBottom: '20px' }}>
              <label style={styles.label}>Name</label>
              <input type="text" style={styles.input} value={userData?.name || ''} disabled />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={styles.label}>Email</label>
              <input type="email" style={styles.input} value={userData?.email || ''} disabled />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={styles.label}>Role</label>
              <input type="text" style={styles.input} value={userData?.role || 'Instructor'} disabled />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={styles.label}>Permission Status</label>
              <div style={{ padding: '12px', background: '#f8f9fa', borderRadius: '8px' }}>
                {renderPermissionBadge()}
              </div>
            </div>
            {permissionStatus?.approvedAt && (
              <div style={{ marginBottom: '20px' }}>
                <label style={styles.label}>Approved On</label>
                <input
                  type="text" style={styles.input}
                  value={new Date(permissionStatus.approvedAt).toLocaleString()}
                  disabled
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default InstructorDashboard;