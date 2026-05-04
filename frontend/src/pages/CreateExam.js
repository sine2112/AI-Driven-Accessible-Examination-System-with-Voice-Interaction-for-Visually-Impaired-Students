import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

function CreateExam() {
  const navigate = useNavigate();
  const location = useLocation();
  const { getToken } = useAuth();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [examId, setExamId] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  const [examData, setExamData] = useState({
    title: '',
    description: '',
    duration: 30,
    totalMarks: 100,
    isActive: true
  });

  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState({
    questionText: '',
    questionType: 'multiple-choice',
    options: ['', '', '', ''],
    correctAnswer: '',
    marks: 1
  });

  const loadExamData = useCallback(async (id) => {
    try {
      const token = await getToken();
      const response = await axios.get(`${API_URL}/exams/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setExamData({
        title: response.data.title,
        description: response.data.description || '',
        duration: response.data.duration,
        totalMarks: response.data.totalMarks,
        isActive: response.data.isActive
      });
      
      setQuestions(response.data.questions || []);
    } catch (error) {
      console.error('Error loading exam:', error);
      alert('Error loading exam data');
    }
  }, [getToken]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const editId = params.get('edit');
    
    if (editId) {
      setIsEditMode(true);
      setExamId(editId);
      setCurrentStep(2);
      loadExamData(editId);
    }
  }, [location, loadExamData]);

  const handleExamSubmit = async (e) => {
    e.preventDefault();
    
    if (!examData.title.trim()) {
      alert('❌ Please enter exam title');
      return;
    }

    try {
      const token = await getToken();
      
      console.log('📤 Creating exam with data:', examData);
      
      const response = await axios.post(`${API_URL}/exams`, examData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('✅ Exam created:', response.data);
      
      setExamId(response.data.examID || response.data.id);
      setCurrentStep(2);
      alert('✅ Exam created! Now add questions.');
      
    } catch (error) {
      console.error('❌ Error creating exam:', error);
      console.error('Response:', error.response?.data);
      alert(error.response?.data?.error || 'Error creating exam');
    }
  };

  const handleQuestionSubmit = async (e) => {
    e.preventDefault();

    console.log('========================================');
    console.log('📝 SUBMITTING QUESTION');
    console.log('========================================');
    console.log('Current question state:', currentQuestion);

    if (!currentQuestion.questionText || !currentQuestion.questionText.trim()) {
      alert('❌ Please enter question text');
      console.error('Validation failed: questionText empty');
      return;
    }

    if (!currentQuestion.questionType || !currentQuestion.questionType.trim()) {
      alert('❌ Please select question type');
      console.error('Validation failed: questionType empty');
      return;
    }

    if (!currentQuestion.marks || currentQuestion.marks < 1) {
      alert('❌ Please enter valid marks (minimum 1)');
      console.error('Validation failed: marks invalid');
      return;
    }

    if (currentQuestion.questionType === 'multiple-choice') {
      const validOptions = currentQuestion.options.filter(opt => opt && opt.trim());
      if (validOptions.length < 2) {
        alert('❌ Please provide at least 2 options for multiple choice');
        console.error('Validation failed: not enough options');
        return;
      }
      if (!currentQuestion.correctAnswer || !currentQuestion.correctAnswer.trim()) {
        alert('❌ Please select the correct answer');
        console.error('Validation failed: no correct answer');
        return;
      }
    }

    if (currentQuestion.questionType === 'true-false' && !currentQuestion.correctAnswer) {
      alert('❌ Please select True or False as correct answer');
      console.error('Validation failed: no true/false answer');
      return;
    }

    if (currentQuestion.questionType === 'short-answer' && !currentQuestion.correctAnswer.trim()) {
      alert('❌ Please enter expected answer');
      console.error('Validation failed: no expected answer');
      return;
    }

    // ✅ BUILD PAYLOAD - STORE ACTUAL OPTION TEXT AS CORRECT ANSWER
    const questionPayload = {
      questionText: currentQuestion.questionText.trim(),
      questionType: currentQuestion.questionType.trim(),
      options:
        currentQuestion.questionType === 'multiple-choice'
          ? currentQuestion.options
              .map(opt => opt.trim())
              .filter(opt => opt.length > 0)
          : [],
      correctAnswer: currentQuestion.correctAnswer.trim(), // This is the actual option text
      marks: parseInt(currentQuestion.marks)
    };

    console.log('📤 Sending payload:', JSON.stringify(questionPayload, null, 2));
    console.log('To URL:', `${API_URL}/exams/${examId}/questions`);

    try {
      const token = await getToken();
      console.log('🔑 Token obtained');

      const response = await axios.post(
        `${API_URL}/exams/${examId}/questions`,
        questionPayload,
        { 
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          } 
        }
      );

      console.log('✅ Question added successfully:', response.data);
      console.log('========================================');

      setQuestions([...questions, response.data]);
      
      setCurrentQuestion({
        questionText: '',
        questionType: 'multiple-choice',
        options: ['', '', '', ''],
        correctAnswer: '',
        marks: 1
      });

      alert('✅ Question added successfully!');

    } catch (error) {
      console.error('========================================');
      console.error('❌ ERROR ADDING QUESTION');
      console.error('========================================');
      console.error('Error:', error);
      console.error('Response status:', error.response?.status);
      console.error('Response data:', error.response?.data);
      console.error('Request config:', error.config);
      console.error('========================================');
      
      alert(error.response?.data?.error || 'Error adding question. Check console for details.');
    }
  };

  const deleteQuestion = async (questionId) => {
    if (!window.confirm('Delete this question?')) return;

    try {
      const token = await getToken();
      await axios.delete(`${API_URL}/exams/${examId}/questions/${questionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setQuestions(questions.filter(q => q.questionID !== questionId && q.id !== questionId));
      alert('✅ Question deleted');
    } catch (error) {
      console.error('Error deleting question:', error);
      alert('Error deleting question');
    }
  };

  const finishExam = () => {
    if (questions.length === 0) {
      if (!window.confirm('No questions added. Finish anyway?')) return;
    }
    alert('✅ Exam created successfully with ' + questions.length + ' question(s)!');
    navigate('/instructor-dashboard');
  };

  const styles = {
    container: {
      maxWidth: '900px',
      margin: '30px auto',
      padding: '20px',
      fontFamily: "'Segoe UI', sans-serif"
    },
    header: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      padding: '30px',
      borderRadius: '15px',
      marginBottom: '30px',
      boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)',
    },
    stepper: {
      display: 'flex',
      justifyContent: 'space-between',
      marginBottom: '30px',
      position: 'relative',
      padding: '0 20px'
    },
    step: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      position: 'relative',
      zIndex: 1
    },
    stepCircle: {
      width: '50px',
      height: '50px',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '20px',
      fontWeight: 'bold',
      marginBottom: '10px',
      transition: 'all 0.3s'
    },
    card: {
      background: 'white',
      borderRadius: '15px',
      padding: '30px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
      marginBottom: '20px'
    },
    formGroup: {
      marginBottom: '20px'
    },
    label: {
      display: 'block',
      marginBottom: '8px',
      fontWeight: '600',
      color: '#333',
      fontSize: '14px'
    },
    input: {
      width: '100%',
      padding: '12px',
      borderRadius: '8px',
      border: '2px solid #e0e0e0',
      fontSize: '15px',
      boxSizing: 'border-box',
      transition: 'border-color 0.3s'
    },
    textarea: {
      width: '100%',
      padding: '12px',
      borderRadius: '8px',
      border: '2px solid #e0e0e0',
      fontSize: '15px',
      minHeight: '100px',
      resize: 'vertical',
      boxSizing: 'border-box'
    },
    select: {
      width: '100%',
      padding: '12px',
      borderRadius: '8px',
      border: '2px solid #e0e0e0',
      fontSize: '15px',
      boxSizing: 'border-box',
      backgroundColor: 'white',
      cursor: 'pointer'
    },
    btnPrimary: {
      padding: '12px 30px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '16px',
      fontWeight: '600',
      cursor: 'pointer',
      boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
      transition: 'all 0.3s'
    },
    btnSuccess: {
      padding: '12px 30px',
      background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '16px',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.3s'
    },
    btnDanger: {
      padding: '8px 16px',
      background: '#dc3545',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      fontSize: '14px',
      fontWeight: '600',
      cursor: 'pointer'
    },
    questionCard: {
      background: '#f8f9fa',
      borderRadius: '12px',
      padding: '20px',
      marginBottom: '15px',
      border: '2px solid #e9ecef'
    }
  };

  return (
    <div style={styles.container}>
      <style>{`
        input:focus, textarea:focus, select:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
        }
        .btn-success:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(40, 167, 69, 0.4);
        }
        .btn-danger:hover { background: #c82333; }
      `}</style>

      <div style={styles.header}>
        <h1 style={{ margin: 0, fontSize: '32px' }}>
          {isEditMode ? '✏️ Edit Exam' : '📝 Create New Exam'}
        </h1>
        <p style={{ margin: '10px 0 0', opacity: 0.9 }}>
          {currentStep === 1 ? 'Step 1: Enter exam details' : 'Step 2: Add questions'}
        </p>
      </div>

      {!isEditMode && (
        <div style={styles.stepper}>
          <div style={styles.step}>
            <div style={{
              ...styles.stepCircle,
              background: currentStep >= 1 ? 'linear-gradient(135deg, #667eea, #764ba2)' : '#e0e0e0',
              color: currentStep >= 1 ? 'white' : '#999'
            }}>
              1
            </div>
            <span style={{ fontSize: '14px', fontWeight: '600' }}>Exam Details</span>
          </div>
          <div style={styles.step}>
            <div style={{
              ...styles.stepCircle,
              background: currentStep >= 2 ? 'linear-gradient(135deg, #667eea, #764ba2)' : '#e0e0e0',
              color: currentStep >= 2 ? 'white' : '#999'
            }}>
              2
            </div>
            <span style={{ fontSize: '14px', fontWeight: '600' }}>Add Questions</span>
          </div>
        </div>
      )}

      {currentStep === 1 && (
        <div style={styles.card}>
          <h2 style={{ marginTop: 0, color: '#333' }}>📋 Exam Information</h2>
          <form onSubmit={handleExamSubmit}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Exam Title *</label>
              <input
                type="text"
                style={styles.input}
                value={examData.title}
                onChange={(e) => setExamData({...examData, title: e.target.value})}
                placeholder="e.g., Mathematics Final Exam"
                required
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Description</label>
              <textarea
                style={styles.textarea}
                value={examData.description}
                onChange={(e) => setExamData({...examData, description: e.target.value})}
                placeholder="Brief description..."
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Duration (minutes) *</label>
                <input
                  type="number"
                  style={styles.input}
                  value={examData.duration}
                  onChange={(e) => setExamData({...examData, duration: parseInt(e.target.value)})}
                  min="1"
                  required
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Total Marks *</label>
                <input
                  type="number"
                  style={styles.input}
                  value={examData.totalMarks}
                  onChange={(e) => setExamData({...examData, totalMarks: parseInt(e.target.value)})}
                  min="1"
                  required
                />
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={examData.isActive}
                  onChange={(e) => setExamData({...examData, isActive: e.target.checked})}
                  style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                />
                <span style={styles.label}>Active (students can take this exam)</span>
              </label>
            </div>

            <button type="submit" style={styles.btnPrimary} className="btn-primary">
              Next: Add Questions →
            </button>
          </form>
        </div>
      )}

      {currentStep === 2 && (
        <>
          <div style={styles.card}>
            <h2 style={{ marginTop: 0, color: '#333' }}>❓ Add Question</h2>
            <form onSubmit={handleQuestionSubmit}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Question Text *</label>
                <textarea
                  style={styles.textarea}
                  value={currentQuestion.questionText}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, questionText: e.target.value})}
                  placeholder="Enter your question here..."
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Question Type *</label>
                  <select
                    style={styles.select}
                    value={currentQuestion.questionType}
                    onChange={(e) => setCurrentQuestion({
                      ...currentQuestion,
                      questionType: e.target.value,
                      options: e.target.value === 'multiple-choice' ? ['', '', '', ''] : [],
                      correctAnswer: ''
                    })}
                    required
                  >
                    <option value="multiple-choice">Multiple Choice</option>
                    <option value="true-false">True/False</option>
                    <option value="short-answer">Short Answer</option>
                  </select>
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Marks *</label>
                  <input
                    type="number"
                    style={styles.input}
                    value={currentQuestion.marks}
                    onChange={(e) => setCurrentQuestion({...currentQuestion, marks: e.target.value})}
                    min="1"
                    required
                  />
                </div>
              </div>

              {currentQuestion.questionType === 'multiple-choice' && (
                <>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Options * (at least 2 required)</label>
                    {currentQuestion.options.map((option, index) => (
                      <div key={index} style={{ marginBottom: '10px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <span style={{ fontWeight: 'bold', color: '#667eea', minWidth: '30px' }}>
                          {String.fromCharCode(65 + index)}.
                        </span>
                        <input
                          type="text"
                          style={styles.input}
                          value={option}
                          onChange={(e) => {
                            const newOptions = [...currentQuestion.options];
                            newOptions[index] = e.target.value;
                            setCurrentQuestion({...currentQuestion, options: newOptions});
                          }}
                          placeholder={`Option ${String.fromCharCode(65 + index)}`}
                        />
                      </div>
                    ))}
                  </div>

                  <div style={styles.formGroup}>
                    <label style={styles.label}>Correct Answer *</label>
                    <select
                      style={styles.select}
                      value={currentQuestion.correctAnswer}
                      onChange={(e) => setCurrentQuestion({
                        ...currentQuestion,
                        correctAnswer: e.target.value // ✅ STORES THE ACTUAL OPTION TEXT
                      })}
                      required
                    >
                      <option value="">-- Select Correct Answer --</option>
                      {currentQuestion.options.map((option, index) => (
                        option.trim() && (
                          <option key={index} value={option}>
                            {String.fromCharCode(65 + index)}: {option}
                          </option>
                        )
                      ))}
                    </select>
                  </div>
                </>
              )}

              {currentQuestion.questionType === 'true-false' && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>Correct Answer *</label>
                  <select
                    style={styles.select}
                    value={currentQuestion.correctAnswer}
                    onChange={(e) => setCurrentQuestion({...currentQuestion, correctAnswer: e.target.value})}
                    required
                  >
                    <option value="">-- Select Correct Answer --</option>
                    <option value="True">True</option>
                    <option value="False">False</option>
                  </select>
                </div>
              )}

              {currentQuestion.questionType === 'short-answer' && (
                <div style={styles.formGroup}>
                  <label style={styles.label}>Expected Answer *</label>
                  <textarea
                    style={styles.textarea}
                    value={currentQuestion.correctAnswer}
                    onChange={(e) => setCurrentQuestion({...currentQuestion, correctAnswer: e.target.value})}
                    placeholder="Enter the expected answer or keywords..."
                    required
                  />
                </div>
              )}

              <button type="submit" style={styles.btnSuccess} className="btn-success">
                ✅ Add Question
              </button>
            </form>
          </div>

          {questions.length > 0 && (
            <div style={styles.card}>
              <h2 style={{ marginTop: 0, color: '#333' }}>
                📝 Questions Added ({questions.length})
              </h2>
              {questions.map((q, index) => (
                <div key={q.questionID || q.id || index} style={styles.questionCard}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '15px' }}>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ margin: '0 0 10px', color: '#333' }}>
                        Q{index + 1}. {q.questionText}
                      </h4>
                      <div style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>
                        <span style={{ 
                          padding: '4px 10px', 
                          background: '#e8eaf6', 
                          borderRadius: '12px',
                          marginRight: '10px',
                          fontWeight: '600'
                        }}>
                          {q.questionType === 'multiple-choice' ? '📋 Multiple Choice' :
                           q.questionType === 'true-false' ? '✅ True/False' : '📝 Short Answer'}
                        </span>
                        <span style={{ fontWeight: 'bold' }}>{q.marks} mark{q.marks !== 1 ? 's' : ''}</span>
                      </div>
                      {q.options?.length > 0 && (
                        <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                          {q.options.map((opt, i) => (
                            <li key={i} style={{
                              color: opt === q.correctAnswer ? '#28a745' : '#666',
                              fontWeight: opt === q.correctAnswer ? 'bold' : 'normal'
                            }}>
                              {opt} {opt === q.correctAnswer && '✓'}
                            </li>
                          ))}
                        </ul>
                      )}
                      {q.questionType === 'short-answer' && q.correctAnswer && (
                        <div style={{ marginTop: '10px', padding: '10px', 
                          backgroundColor: '#e8f5e9', borderRadius: '6px',
                          border: '1px solid #a5d6a7' }}>
                          <strong style={{ color: '#2e7d32' }}>Expected: </strong>
                          <span style={{ color: '#666' }}>{q.correctAnswer}</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => deleteQuestion(q.questionID || q.id)}
                      style={styles.btnDanger}
                      className="btn-danger"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '30px' }}>
            <button
              onClick={finishExam}
              style={{
                ...styles.btnSuccess,
                padding: '15px 40px',
                fontSize: '18px'
              }}
              className="btn-success"
            >
              🎉 Finish & Save Exam ({questions.length} question{questions.length !== 1 ? 's' : ''})
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default CreateExam;