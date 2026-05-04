import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API_URL = 'http://localhost:5000/api';

function StudentExamSelection() {
  const { getToken, userData, logout } = useAuth();
  const navigate = useNavigate();

  const [myExams,        setMyExams]        = useState([]);
  const [availableExams, setAvailableExams] = useState([]);
  const [myRequests,     setMyRequests]     = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [refreshing,     setRefreshing]     = useState(false);
  const [requesting,     setRequesting]     = useState({});
  const [activeTab,      setActiveTab]      = useState('my-exams');
  const [message,        setMessage]        = useState({ type:'', text:'' });

  // ── fetch all data ──────────────────────────────────────────────────────
  const fetchData = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else        setLoading(true);

      const token   = await getToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [myExamsRes, availRes, requestsRes] = await Promise.all([
        axios.get(`${API_URL}/exam-assignments/my-exams`,    { headers }),
        axios.get(`${API_URL}/exam-assignments/available`,   { headers }),
        axios.get(`${API_URL}/exam-assignments/my-requests`, { headers }),
      ]);

      setMyExams(myExamsRes.data      || []);
      setAvailableExams(availRes.data || []);
      setMyRequests(requestsRes.data  || []);
    } catch (err) {
      console.error('Fetch error:', err);
      setMessage({ type:'error', text:'Failed to load exams.' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getToken]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // auto-clear message
  useEffect(() => {
    if (!message.text) return;
    const t = setTimeout(() => setMessage({ type:'', text:'' }), 5000);
    return () => clearTimeout(t);
  }, [message]);

  // ── request access ──────────────────────────────────────────────────────
  const requestAccess = async (examId, examTitle) => {
    try {
      setRequesting(p => ({ ...p, [examId]: true }));
      const token = await getToken();

      await axios.post(
        `${API_URL}/exam-assignments/request-access`,
        { examId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage({
        type: 'success',
        text: `✅ Request sent for "${examTitle}"! The admin will review it soon.`,
      });

      // switch to My Requests tab so student sees their pending request
      setActiveTab('my-requests');
      await fetchData(true);
    } catch (err) {
      setMessage({
        type: 'error',
        text: '❌ ' + (err.response?.data?.error || err.message),
      });
    } finally {
      setRequesting(p => ({ ...p, [examId]: false }));
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  // counts
  const pendingCount  = myRequests.filter(r => r.status === 'pending').length;

  const tabs = [
    { id:'my-exams',    icon:'✅', label:'My Approved Exams',
      count: myExams.length,     urgent: false },
    { id:'browse',      icon:'📋', label:'Browse & Request',
      count: availableExams.length, urgent: false },
    { id:'my-requests', icon:'⏳', label:'My Requests',
      count: myRequests.length,  urgent: pendingCount > 0 },
  ];

  // ── loading ─────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{
        display:'flex', flexDirection:'column',
        justifyContent:'center', alignItems:'center',
        minHeight:'100vh', gap:'20px',
        background:'linear-gradient(135deg,#1a237e,#4a148c)',
      }}>
        <div style={{
          width:'60px', height:'60px',
          border:'5px solid rgba(255,255,255,0.3)',
          borderTop:'5px solid #fff', borderRadius:'50%',
          animation:'spin 1s linear infinite',
        }}/>
        <p style={{ color:'#fff', fontSize:'18px', fontWeight:'bold' }}>
          Loading your exams...
        </p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight:'100vh', backgroundColor:'#f0f2f5',
      fontFamily:"'Segoe UI',Arial,sans-serif",
    }}>

      {/* ══ TOP NAV ══ */}
      <div style={{
        background:'linear-gradient(135deg,#1a237e 0%,#283593 60%,#4a148c 100%)',
        padding:'0 25px', display:'flex',
        justifyContent:'space-between', alignItems:'center',
        height:'65px', boxShadow:'0 4px 20px rgba(0,0,0,0.25)',
        position:'sticky', top:0, zIndex:1000,
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          <span style={{ fontSize:'26px' }}>♿</span>
          <div>
            <div style={{ color:'#fff', fontWeight:'900', fontSize:'15px' }}>
              Accessible Exam System
            </div>
            <div style={{ color:'rgba(255,255,255,0.6)', fontSize:'11px' }}>
              Student Portal
            </div>
          </div>
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          <button onClick={() => fetchData(true)} style={{
            padding:'7px 13px',
            background:'rgba(255,255,255,0.15)',
            color:'#fff', border:'2px solid rgba(255,255,255,0.3)',
            borderRadius:'7px', cursor:'pointer',
            fontWeight:'bold', fontSize:'12px',
          }}>
            {refreshing ? '⏳' : '🔄'} Refresh
          </button>
          <div style={{
            width:'36px', height:'36px', borderRadius:'50%',
            background:'rgba(255,255,255,0.2)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:'15px', fontWeight:'bold', color:'#fff',
            border:'2px solid rgba(255,255,255,0.4)',
          }}>
            {(userData?.name||'S')[0].toUpperCase()}
          </div>
          <span style={{ color:'#fff', fontSize:'13px', fontWeight:'bold' }}>
            {userData?.name}
          </span>
          <button onClick={handleLogout} style={{
            padding:'7px 13px',
            background:'rgba(255,255,255,0.15)',
            color:'#fff', border:'2px solid rgba(255,255,255,0.3)',
            borderRadius:'7px', cursor:'pointer',
            fontWeight:'bold', fontSize:'12px',
          }}>
            🚪 Logout
          </button>
        </div>
      </div>

      {/* ══ CONTENT ══ */}
      <div style={{ maxWidth:'1200px', margin:'0 auto', padding:'22px 18px' }}>

        {/* Welcome Banner */}
        <div style={{
          background:'linear-gradient(135deg,#1a237e,#4a148c)',
          borderRadius:'16px', padding:'20px 25px',
          marginBottom:'18px', color:'#fff',
          display:'flex', justifyContent:'space-between',
          alignItems:'center', flexWrap:'wrap', gap:'12px',
          boxShadow:'0 8px 25px rgba(26,35,126,0.3)',
        }}>
          <div>
            <h1 style={{ margin:'0 0 4px', fontSize:'22px', fontWeight:'900' }}>
              👋 Welcome, {userData?.name || 'Student'}!
            </h1>
            <p style={{ margin:0, opacity:0.8, fontSize:'13px' }}>
              {userData?.isVisuallyImpaired
                ? '♿ Voice Mode Active — Exams will be read aloud'
                : '📝 Standard Mode — Text-based exams'}
            </p>
          </div>

          {/* Quick stats */}
          <div style={{ display:'flex', gap:'10px', flexWrap:'wrap' }}>
            {[
              { icon:'✅', val:myExams.length,       label:'Approved'  },
              { icon:'⏳', val:pendingCount,          label:'Pending'   },
              { icon:'📋', val:availableExams.length, label:'Available' },
            ].map(s => (
              <div key={s.label} style={{
                backgroundColor:'rgba(255,255,255,0.15)',
                borderRadius:'10px', padding:'10px 15px',
                textAlign:'center', minWidth:'68px',
              }}>
                <div style={{ fontSize:'18px' }}>{s.icon}</div>
                <div style={{ fontSize:'22px', fontWeight:'900', lineHeight:1 }}>
                  {s.val}
                </div>
                <div style={{ fontSize:'11px', opacity:0.8 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Message */}
        {message.text && (
          <div style={{
            display:'flex', justifyContent:'space-between',
            alignItems:'center', padding:'12px 18px',
            borderRadius:'10px', marginBottom:'14px',
            fontWeight:'bold', fontSize:'14px',
            backgroundColor: message.type==='success' ? '#e8f5e9':'#ffebee',
            border:`2px solid ${message.type==='success' ? '#4CAF50':'#f44336'}`,
            color: message.type==='success' ? '#2e7d32':'#c62828',
          }}>
            <span>{message.text}</span>
            <button onClick={() => setMessage({ type:'',text:'' })}
              style={{ background:'none',border:'none',
                       fontSize:'18px',cursor:'pointer',color:'inherit' }}>
              ✕
            </button>
          </div>
        )}

        {/* Pending notice */}
        {pendingCount > 0 && (
          <div style={{
            padding:'12px 18px', borderRadius:'10px',
            marginBottom:'14px', fontSize:'14px',
            backgroundColor:'#fff3e0',
            border:'2px solid #FF9800', color:'#e65100',
            display:'flex', alignItems:'center', gap:'10px',
          }}>
            <span style={{ fontSize:'22px' }}>⏳</span>
            <div>
              <strong>
                {pendingCount} exam request{pendingCount>1?'s':''} pending!
              </strong>
              <span style={{ marginLeft:'8px', fontSize:'13px' }}>
                Check "My Requests" tab to see the status.
              </span>
            </div>
            <button
              onClick={() => setActiveTab('my-requests')}
              style={{
                marginLeft:'auto', padding:'6px 14px',
                backgroundColor:'#FF9800', color:'#fff',
                border:'none', borderRadius:'7px',
                fontWeight:'bold', fontSize:'12px', cursor:'pointer',
              }}
            >
              View →
            </button>
          </div>
        )}

        {/* Tabs */}
        <div style={{
          display:'flex', gap:'8px',
          marginBottom:'18px', flexWrap:'wrap',
        }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding:'10px 18px',
              background: activeTab===tab.id
                ? 'linear-gradient(135deg,#1a237e,#4a148c)' : '#fff',
              color: activeTab===tab.id ? '#fff' : '#555',
              border: activeTab===tab.id ? 'none' : '2px solid #e0e0e0',
              borderRadius:'10px', cursor:'pointer',
              fontWeight:'bold', fontSize:'13px',
              boxShadow: activeTab===tab.id
                ? '0 4px 14px rgba(26,35,126,0.3)'
                : '0 2px 6px rgba(0,0,0,0.05)',
              transition:'all 0.2s',
              display:'flex', alignItems:'center', gap:'6px',
            }}>
              {tab.icon} {tab.label}
              {tab.count !== null && (
                <span style={{
                  backgroundColor: activeTab===tab.id
                    ? 'rgba(255,255,255,0.3)'
                    : (tab.urgent ? '#FF9800' : '#eee'),
                  color: activeTab===tab.id ? '#fff'
                    : (tab.urgent ? '#fff' : '#777'),
                  borderRadius:'10px', padding:'1px 7px',
                  fontSize:'11px', fontWeight:'900',
                }}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ══════════ MY APPROVED EXAMS ══════════ */}
        {activeTab === 'my-exams' && (
          <div>
            {myExams.length === 0 ? (
              <div style={emptyBox}>
                <div style={{ fontSize:'70px' }}>📭</div>
                <h2 style={{ color:'#555', margin:'12px 0 8px' }}>
                  No Approved Exams Yet
                </h2>
                <p style={{ color:'#aaa', marginBottom:'20px' }}>
                  Go to <strong>"Browse & Request"</strong> tab,
                  find an exam and click <strong>"📨 Request Access"</strong>.
                  The admin will approve your request.
                </p>
                <button onClick={() => setActiveTab('browse')} style={primaryBtn}>
                  📋 Browse Available Exams →
                </button>
              </div>
            ) : (
              <div style={grid}>
                {myExams.map(exam => (
                  <div key={exam.examId} style={card}
                    onMouseOver={e => cardHover(e, true)}
                    onMouseOut={e  => cardHover(e, false)}
                  >
                    <div style={{
                      background:'linear-gradient(135deg,#2e7d32,#1b5e20)',
                      padding:'20px', color:'#fff',
                    }}>
                      <div style={{ fontSize:'32px', marginBottom:'7px' }}>📝</div>
                      <h3 style={{ margin:'0 0 6px', fontSize:'17px',
                                   fontWeight:'800' }}>
                        {exam.title}
                      </h3>
                      <span style={approvedPill}>✅ Access Approved</span>
                    </div>
                    <div style={{ padding:'18px' }}>
                      {exam.description && (
                        <p style={{ color:'#777', fontSize:'13px',
                                    lineHeight:'1.5', marginBottom:'13px' }}>
                          {exam.description}
                        </p>
                      )}
                      <div style={metaRow}>
                        <span style={chip}>⏱ {exam.duration} min</span>
                        <span style={chip}>⭐ {exam.totalMarks} marks</span>
                      </div>
                      {userData?.isVisuallyImpaired && (
                        <div style={voiceBadge}>
                          ♿ Voice Mode — Questions will be read aloud
                        </div>
                      )}
                      <button
                        onClick={() => navigate(`/take-exam/${exam.examId}`)}
                        style={startBtn}
                        onMouseOver={e => e.currentTarget.style.transform='scale(1.02)'}
                        onMouseOut={e  => e.currentTarget.style.transform='scale(1)'}
                      >
                        ▶ Start Exam Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══════════ BROWSE & REQUEST ══════════ */}
        {activeTab === 'browse' && (
          <div>
            {/* How it works */}
            <div style={{
              padding:'14px 18px', backgroundColor:'#e3f2fd',
              borderRadius:'10px', border:'2px solid #90CAF9',
              marginBottom:'18px', fontSize:'14px', color:'#1565c0',
              display:'flex', alignItems:'flex-start', gap:'10px',
            }}>
              <span style={{ fontSize:'22px', flexShrink:0 }}>💡</span>
              <div>
                <strong>How to request exam access:</strong>
                <ol style={{ margin:'6px 0 0', paddingLeft:'18px' }}>
                  <li>Find the exam you want to take below</li>
                  <li>Click <strong>"📨 Request Access"</strong></li>
                  <li>Wait for the admin to approve your request</li>
                  <li>Once approved, go to <strong>"My Approved Exams"</strong> to start</li>
                </ol>
              </div>
            </div>

            {availableExams.length === 0 ? (
              <div style={emptyBox}>
                <div style={{ fontSize:'70px' }}>🔍</div>
                <h2 style={{ color:'#aaa', margin:'12px 0 8px' }}>
                  No Exams Available Yet
                </h2>
                <p style={{ color:'#bbb' }}>
                  The admin has not published any exams yet. Check back later.
                </p>
              </div>
            ) : (
              <div style={grid}>
                {availableExams.map(exam => {
                  const isReq = requesting[exam.examId];
                  const topBg = {
                    none:     'linear-gradient(135deg,#1565c0,#0d47a1)',
                    pending:  'linear-gradient(135deg,#e65100,#bf360c)',
                    approved: 'linear-gradient(135deg,#2e7d32,#1b5e20)',
                    rejected: 'linear-gradient(135deg,#b71c1c,#880e4f)',
                  }[exam.accessStatus] || 'linear-gradient(135deg,#1565c0,#0d47a1)';

                  const topBadge = {
                    none:     '📋 Available',
                    pending:  '⏳ Pending Approval',
                    approved: '✅ Approved',
                    rejected: '❌ Rejected',
                  }[exam.accessStatus] || '📋 Available';

                  return (
                    <div key={exam.examId}
                      style={{ ...card, opacity: exam.accessStatus==='rejected' ? 0.7:1 }}
                      onMouseOver={e => {
                        if (exam.accessStatus !== 'rejected') cardHover(e, true);
                      }}
                      onMouseOut={e => cardHover(e, false)}
                    >
                      <div style={{ background:topBg, padding:'20px', color:'#fff' }}>
                        <div style={{ fontSize:'32px', marginBottom:'7px' }}>📋</div>
                        <h3 style={{ margin:'0 0 6px', fontSize:'17px',
                                     fontWeight:'800' }}>
                          {exam.title}
                        </h3>
                        <span style={approvedPill}>{topBadge}</span>
                      </div>

                      <div style={{ padding:'18px' }}>
                        {exam.description && (
                          <p style={{ color:'#777', fontSize:'13px',
                                      lineHeight:'1.5', marginBottom:'13px' }}>
                            {exam.description}
                          </p>
                        )}
                        <div style={metaRow}>
                          <span style={chip}>⏱ {exam.duration} min</span>
                          <span style={chip}>⭐ {exam.totalMarks} marks</span>
                        </div>

                        {/* ── Action ── */}
                        {exam.accessStatus === 'none' && (
                          <button
                            onClick={() => requestAccess(exam.examId, exam.title)}
                            disabled={isReq}
                            style={{
                              ...requestBtn,
                              background: isReq ? '#bdbdbd'
                                : 'linear-gradient(135deg,#1a237e,#4a148c)',
                              cursor: isReq ? 'not-allowed':'pointer',
                              boxShadow: isReq ? 'none'
                                : '0 4px 12px rgba(26,35,126,0.35)',
                            }}
                          >
                            {isReq ? '⏳ Sending...' : '📨 Request Access'}
                          </button>
                        )}

                        {exam.accessStatus === 'pending' && (
                          <div style={pendingBox}>
                            <span style={{ fontSize:'24px' }}>⏳</span>
                            <div>
                              <div style={{ fontWeight:'bold', color:'#e65100',
                                            fontSize:'14px' }}>
                                Waiting for Admin Approval
                              </div>
                              <div style={{ fontSize:'12px', color:'#999',
                                            marginTop:'3px' }}>
                                The admin will review your request soon.
                              </div>
                            </div>
                          </div>
                        )}

                        {exam.accessStatus === 'approved' && (
                          <button
                            onClick={() => navigate(`/take-exam/${exam.examId}`)}
                            style={startBtn}
                          >
                            ▶ Start Exam Now
                          </button>
                        )}

                        {exam.accessStatus === 'rejected' && (
                          <div style={{
                            padding:'13px', backgroundColor:'#ffebee',
                            borderRadius:'9px', border:'2px solid #EF9A9A',
                            textAlign:'center',
                          }}>
                            <div style={{ fontWeight:'bold', color:'#c62828',
                                          fontSize:'14px', marginBottom:'8px' }}>
                              ❌ Access Denied
                            </div>
                            <div style={{ fontSize:'12px', color:'#999',
                                          marginBottom:'10px' }}>
                              Contact your instructor for help.
                            </div>
                            <button
                              onClick={() => requestAccess(exam.examId, exam.title)}
                              disabled={isReq}
                              style={{
                                padding:'8px 16px', backgroundColor:'#f44336',
                                color:'#fff', border:'none', borderRadius:'7px',
                                fontWeight:'bold', fontSize:'12px', cursor:'pointer',
                              }}
                            >
                              🔄 Request Again
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══════════ MY REQUESTS ══════════ */}
        {activeTab === 'my-requests' && (
          <div>
            {/* Info */}
            <div style={{
              padding:'12px 18px', backgroundColor:'#f3e5f5',
              borderRadius:'10px', border:'2px solid #CE93D8',
              marginBottom:'16px', fontSize:'14px', color:'#6a1b9a',
              display:'flex', alignItems:'center', gap:'10px',
            }}>
              <span style={{ fontSize:'20px' }}>📋</span>
              <span>
                All your exam access requests are listed here.
                Once approved, go to <strong>"My Approved Exams"</strong> to start.
              </span>
            </div>

            {myRequests.length === 0 ? (
              <div style={emptyBox}>
                <div style={{ fontSize:'70px' }}>📋</div>
                <h2 style={{ color:'#aaa', margin:'12px 0 8px' }}>
                  No Requests Yet
                </h2>
                <p style={{ color:'#bbb', marginBottom:'20px' }}>
                  Go to "Browse & Request" to request access to exams.
                </p>
                <button onClick={() => setActiveTab('browse')} style={primaryBtn}>
                  📋 Browse Exams →
                </button>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
                {myRequests.map(req => {
                  const sc = {
                    pending:  {
                      color:'#e65100', bg:'#fff3e0', border:'#FFB74D',
                      icon:'⏳', label:'Waiting for Admin Approval',
                    },
                    approved: {
                      color:'#2e7d32', bg:'#e8f5e9', border:'#A5D6A7',
                      icon:'✅', label:'Approved — Ready to Take!',
                    },
                    rejected: {
                      color:'#c62828', bg:'#ffebee', border:'#EF9A9A',
                      icon:'❌', label:'Access Denied',
                    },
                  }[req.status] || {
                    color:'#666', bg:'#f5f5f5', border:'#ccc',
                    icon:'❓', label:'Unknown',
                  };

                  return (
                    <div key={req.assignmentId} style={{
                      backgroundColor:'#fff', borderRadius:'14px',
                      padding:'18px 22px',
                      boxShadow:'0 2px 10px rgba(0,0,0,0.07)',
                      border:`2px solid ${sc.border}`,
                      display:'flex', justifyContent:'space-between',
                      alignItems:'center', flexWrap:'wrap', gap:'14px',
                      transition:'box-shadow 0.2s',
                    }}
                    onMouseOver={e =>
                      e.currentTarget.style.boxShadow='0 6px 18px rgba(0,0,0,0.12)'
                    }
                    onMouseOut={e =>
                      e.currentTarget.style.boxShadow='0 2px 10px rgba(0,0,0,0.07)'
                    }
                    >
                      {/* Left info */}
                      <div style={{ display:'flex', gap:'14px',
                                    alignItems:'center', flex:1 }}>
                        <div style={{
                          width:'52px', height:'52px', borderRadius:'50%',
                          backgroundColor: sc.bg,
                          display:'flex', alignItems:'center',
                          justifyContent:'center', fontSize:'26px',
                          flexShrink:0, border:`2px solid ${sc.border}`,
                        }}>
                          {sc.icon}
                        </div>
                        <div>
                          <h3 style={{ margin:'0 0 5px', color:'#1a237e',
                                       fontSize:'16px', fontWeight:'800' }}>
                            {req.examTitle || req.examId}
                          </h3>
                          <span style={{
                            display:'inline-block', padding:'3px 10px',
                            backgroundColor: sc.bg, color: sc.color,
                            borderRadius:'20px', fontSize:'12px',
                            fontWeight:'bold', marginBottom:'5px',
                          }}>
                            {sc.label}
                          </span>
                          <div style={{ fontSize:'12px', color:'#bbb' }}>
                            📅 Requested:{' '}
                            {new Date(req.requestedAt).toLocaleString('en-US',{
                              month:'short', day:'numeric', year:'numeric',
                              hour:'2-digit', minute:'2-digit',
                            })}
                          </div>
                          {req.reviewedAt && (
                            <div style={{ fontSize:'12px', color:'#bbb' }}>
                              🔍 Reviewed:{' '}
                              {new Date(req.reviewedAt).toLocaleString('en-US',{
                                month:'short', day:'numeric',
                                hour:'2-digit', minute:'2-digit',
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right action */}
                      <div>
                        {req.status === 'approved' && (
                          <button
                            onClick={() => navigate(`/take-exam/${req.examId}`)}
                            style={{
                              padding:'11px 22px',
                              background:'linear-gradient(135deg,#4CAF50,#2e7d32)',
                              color:'#fff', border:'none', borderRadius:'9px',
                              fontWeight:'bold', fontSize:'14px',
                              cursor:'pointer',
                              boxShadow:'0 4px 12px rgba(76,175,80,0.35)',
                            }}
                          >
                            ▶ Start Exam
                          </button>
                        )}
                        {req.status === 'pending' && (
                          <div style={{
                            padding:'10px 16px', backgroundColor:'#fff3e0',
                            color:'#e65100', borderRadius:'9px',
                            fontWeight:'bold', fontSize:'13px',
                            border:'2px solid #FFB74D', textAlign:'center',
                          }}>
                            ⏳ Pending...
                          </div>
                        )}
                        {req.status === 'rejected' && (
                          <div style={{
                            padding:'10px 16px', backgroundColor:'#ffebee',
                            color:'#c62828', borderRadius:'9px',
                            fontWeight:'bold', fontSize:'13px',
                            border:'2px solid #EF9A9A', textAlign:'center',
                          }}>
                            ❌ Rejected
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

// ── Shared style helpers ──────────────────────────────────────────────────────
const grid = {
  display:'grid',
  gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',
  gap:'18px',
};

const card = {
  backgroundColor:'#fff', borderRadius:'14px',
  overflow:'hidden', boxShadow:'0 3px 12px rgba(0,0,0,0.09)',
  transition:'transform 0.2s, box-shadow 0.2s',
};

const cardHover = (e, on) => {
  e.currentTarget.style.transform  = on ? 'translateY(-4px)' : 'translateY(0)';
  e.currentTarget.style.boxShadow  = on
    ? '0 8px 25px rgba(0,0,0,0.14)'
    : '0 3px 12px rgba(0,0,0,0.09)';
};

const approvedPill = {
  padding:'3px 10px', fontSize:'11px', fontWeight:'bold',
  borderRadius:'20px', backgroundColor:'rgba(255,255,255,0.25)', color:'#fff',
};

const metaRow = {
  display:'flex', gap:'8px', flexWrap:'wrap', marginBottom:'14px',
};

const chip = {
  padding:'4px 10px', backgroundColor:'#f0f4ff',
  borderRadius:'20px', fontSize:'12px',
  color:'#1a237e', fontWeight:'bold',
};

const voiceBadge = {
  padding:'7px 12px', backgroundColor:'#f3e5f5',
  color:'#6a1b9a', borderRadius:'8px', fontSize:'12px',
  fontWeight:'bold', marginBottom:'12px', textAlign:'center',
};

const startBtn = {
  width:'100%', padding:'13px',
  background:'linear-gradient(135deg,#4CAF50,#2e7d32)',
  color:'#fff', border:'none', borderRadius:'9px',
  fontWeight:'bold', fontSize:'15px', cursor:'pointer',
  boxShadow:'0 4px 12px rgba(76,175,80,0.35)',
  transition:'transform 0.2s',
};

const requestBtn = {
  width:'100%', padding:'13px',
  color:'#fff', border:'none', borderRadius:'9px',
  fontWeight:'bold', fontSize:'14px',
  transition:'all 0.2s',
};

const pendingBox = {
  padding:'13px', backgroundColor:'#fff3e0',
  borderRadius:'9px', border:'2px solid #FFB74D',
  display:'flex', gap:'10px', alignItems:'center',
};

const primaryBtn = {
  padding:'13px 28px',
  background:'linear-gradient(135deg,#1a237e,#4a148c)',
  color:'#fff', border:'none', borderRadius:'10px',
  fontWeight:'bold', fontSize:'15px', cursor:'pointer',
  boxShadow:'0 4px 14px rgba(26,35,126,0.3)',
};

const emptyBox = {
  textAlign:'center', padding:'60px 20px',
  backgroundColor:'#fff', borderRadius:'16px',
  boxShadow:'0 2px 10px rgba(0,0,0,0.07)',
};

export default StudentExamSelection;
