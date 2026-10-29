import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function AdminExamRequests() {
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('pending');

  // For direct assignment form
  const [assignForm, setAssignForm] = useState({ studentId: '', examId: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [requestsRes, studentsRes, examsRes] = await Promise.all([
        axios.get(`${API_URL}/exam-assignments/pending-requests`, { headers }),
        axios.get(`${API_URL}/users?role=student`, { headers }),
        axios.get(`${API_URL}/exams`, { headers }),
      ]);

      setRequests(requestsRes.data || []);
      setStudents(studentsRes.data || []);
      setExams(examsRes.data || []);
    } catch (error) {
      console.error('Fetch error:', error);
      setMessage({ type: 'error', text: 'Failed to load data.' });
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (requestId, action) => {
    try {
      setProcessing((prev) => ({ ...prev, [requestId]: true }));
      const token = await getToken();

      await axios.put(
        `${API_URL}/exam-assignments/request/${requestId}`,
        { action },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage({
        type: 'success',
        text: `✅ Request ${action === 'approve' ? 'approved' : 'rejected'} successfully!`,
      });

      await fetchData();
    } catch (error) {
      setMessage({
        type: 'error',
        text: '❌ ' + (error.response?.data?.error || error.message),
      });
    } finally {
      setProcessing((prev) => ({ ...prev, [requestId]: false }));
    }
  };

  const handleDirectAssign = async () => {
    if (!assignForm.studentId || !assignForm.examId) {
      setMessage({ type: 'error', text: 'Please select both student and exam.' });
      return;
    }

    try {
      const token = await getToken();
      await axios.post(
        `${API_URL}/exam-assignments/assign`,
        assignForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage({
        type: 'success',
        text: '✅ Exam assigned to student directly!',
      });
      setAssignForm({ studentId: '', examId: '' });
      await fetchData();
    } catch (error) {
      setMessage({
        type: 'error',
        text: '❌ ' + (error.response?.data?.error || error.message),
      });
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px', fontSize: '20px' }}>
        Loading...
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <button onClick={() => navigate('/admin-dashboard')} style={styles.backButton}>
          ← Dashboard
        </button>
        <div>
          <h1 style={styles.headerTitle}>📋 Exam Access Management</h1>
          <p style={styles.headerSubtitle}>
            Approve student requests or directly assign exams
          </p>
        </div>
      </div>

      {/* Message */}
      {message.text && (
        <div
          style={{
            ...styles.messageBanner,
            backgroundColor: message.type === 'success' ? '#e8f5e9' : '#ffebee',
            borderColor: message.type === 'success' ? '#4CAF50' : '#f44336',
            color: message.type === 'success' ? '#2e7d32' : '#c62828',
          }}
        >
          {message.text}
          <button onClick={() => setMessage({ type: '', text: '' })} style={styles.closeMsg}>
            ✕
          </button>
        </div>
      )}

      {/* Tabs */}
      <div style={styles.tabContainer}>
        <button
          onClick={() => setActiveTab('pending')}
          style={{ ...styles.tab, ...(activeTab === 'pending' ? styles.activeTab : {}) }}
        >
          ⏳ Pending Requests ({requests.length})
        </button>
        <button
          onClick={() => setActiveTab('assign')}
          style={{ ...styles.tab, ...(activeTab === 'assign' ? styles.activeTab : {}) }}
        >
          ➕ Assign Exam Directly
        </button>
      </div>

      {/* PENDING REQUESTS */}
      {activeTab === 'pending' && (
        <div>
          {requests.length === 0 ? (
            <div style={styles.emptyState}>
              <span style={{ fontSize: '60px' }}>✅</span>
              <h2>No Pending Requests</h2>
              <p style={{ color: '#999' }}>All student requests have been processed.</p>
            </div>
          ) : (
            <div style={styles.requestList}>
              {requests.map((req) => (
                <div key={req.assignmentId} style={styles.requestCard}>
                  <div style={styles.requestInfo}>
                    <div style={styles.studentAvatar}>
                      {(req.studentName || 'S')[0].toUpperCase()}
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 5px', color: '#1a237e' }}>
                        {req.studentName || 'Unknown Student'}
                      </h3>
                      <p style={{ margin: '0 0 3px', color: '#666', fontSize: '14px' }}>
                        📧 {req.studentEmail || 'N/A'}
                      </p>
                      <p style={{ margin: '0 0 3px', color: '#444', fontSize: '15px' }}>
                        📝 Requesting: <strong>{req.examTitle || req.examId}</strong>
                      </p>
                      <p style={{ margin: 0, color: '#999', fontSize: '13px' }}>
                        📅 {new Date(req.requestedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div style={styles.requestActions}>
                    <button
                      onClick={() => handleAction(req.assignmentId, 'approve')}
                      disabled={processing[req.assignmentId]}
                      style={styles.approveButton}
                    >
                      {processing[req.assignmentId] ? '⏳' : '✅ Approve'}
                    </button>
                    <button
                      onClick={() => handleAction(req.assignmentId, 'reject')}
                      disabled={processing[req.assignmentId]}
                      style={styles.rejectButton}
                    >
                      {processing[req.assignmentId] ? '⏳' : '❌ Reject'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DIRECT ASSIGNMENT */}
      {activeTab === 'assign' && (
        <div style={styles.assignForm}>
          <h2 style={{ color: '#1a237e', marginTop: 0 }}>
            ➕ Assign Exam Directly to Student
          </h2>
          <p style={{ color: '#666' }}>
            Skip the request process and directly grant a student access to an exam.
          </p>

          <div style={styles.formGroup}>
            <label style={styles.formLabel}>Select Student:</label>
            <select
              value={assignForm.studentId}
              onChange={(e) =>
                setAssignForm((prev) => ({ ...prev, studentId: e.target.value }))
              }
              style={styles.formSelect}
            >
              <option value="">-- Choose a Student --</option>
              {students.map((s) => (
                <option key={s.userID} value={s.userID}>
                  {s.name} ({s.email})
                  {s.isVisuallyImpaired ? ' ♿' : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.formLabel}>Select Exam:</label>
            <select
              value={assignForm.examId}
              onChange={(e) =>
                setAssignForm((prev) => ({ ...prev, examId: e.target.value }))
              }
              style={styles.formSelect}
            >
              <option value="">-- Choose an Exam --</option>
              {exams.map((exam) => (
                <option key={exam.examId} value={exam.examId}>
                  {exam.title} ({exam.duration} min, {exam.totalMarks} marks)
                </option>
              ))}
            </select>
          </div>

          <button onClick={handleDirectAssign} style={styles.assignButton}>
            ✅ Assign Exam to Student
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: "'Segoe UI', Arial, sans-serif",
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    padding: '20px',
    background: 'linear-gradient(135deg, #1a237e, #283593)',
    borderRadius: '12px',
    color: '#fff',
    marginBottom: '25px',
  },
  backButton: {
    padding: '10px 18px',
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#fff',
    border: '2px solid rgba(255,255,255,0.5)',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    whiteSpace: 'nowrap',
  },
  headerTitle: { margin: '0 0 5px', fontSize: '26px', fontWeight: '900' },
  headerSubtitle: { margin: 0, fontSize: '14px', opacity: 0.8 },
  messageBanner: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px 20px',
    borderRadius: '8px',
    border: '2px solid',
    marginBottom: '20px',
    fontWeight: 'bold',
    fontSize: '16px',
  },
  closeMsg: {
    background: 'none',
    border: 'none',
    fontSize: '18px',
    cursor: 'pointer',
    fontWeight: 'bold',
  },
  tabContainer: {
    display: 'flex',
    gap: '10px',
    marginBottom: '25px',
    borderBottom: '3px solid #e0e0e0',
  },
  tab: {
    padding: '12px 25px',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '3px solid transparent',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#666',
    marginBottom: '-3px',
  },
  activeTab: {
    color: '#1a237e',
    borderBottom: '3px solid #1a237e',
    backgroundColor: '#e8eaf6',
    borderRadius: '8px 8px 0 0',
  },
  requestList: { display: 'flex', flexDirection: 'column', gap: '15px' },
  requestCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    backgroundColor: '#fff',
    border: '2px solid #e0e0e0',
    borderRadius: '10px',
    boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
    flexWrap: 'wrap',
    gap: '15px',
  },
  requestInfo: { display: 'flex', gap: '15px', alignItems: 'flex-start' },
  studentAvatar: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    backgroundColor: '#1a237e',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '22px',
    fontWeight: 'bold',
    flexShrink: 0,
  },
  requestActions: { display: 'flex', gap: '10px' },
  approveButton: {
    padding: '12px 24px',
    backgroundColor: '#4CAF50',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    fontSize: '15px',
    cursor: 'pointer',
  },
  rejectButton: {
    padding: '12px 24px',
    backgroundColor: '#f44336',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    fontSize: '15px',
    cursor: 'pointer',
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px',
    backgroundColor: '#f9f9f9',
    borderRadius: '12px',
    border: '2px dashed #ccc',
  },
  assignForm: {
    backgroundColor: '#fff',
    padding: '30px',
    borderRadius: '12px',
    border: '2px solid #e0e0e0',
    maxWidth: '600px',
  },
  formGroup: { marginBottom: '20px' },
  formLabel: {
    display: 'block',
    fontWeight: 'bold',
    fontSize: '16px',
    marginBottom: '8px',
    color: '#333',
  },
  formSelect: {
    width: '100%',
    padding: '12px',
    fontSize: '16px',
    border: '2px solid #ccc',
    borderRadius: '8px',
    backgroundColor: '#f9f9f9',
  },
  assignButton: {
    padding: '14px 30px',
    backgroundColor: '#1a237e',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer',
    marginTop: '10px',
  },
};

export default AdminExamRequests;