import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API_URL = 'http://localhost:5000/api';

// ══════════════════════════════════════════════════════════════════════════════
// AUDIO & SPEECH UTILITIES
// ══════════════════════════════════════════════════════════════════════════════

let activeAudio = null;

const speak = (text, onDone) => {
  if (!text || !text.trim()) return;
  
  console.log('🔊 SPEAKING:', text.substring(0, 100) + '...');
  
  if (activeAudio) {
    try { activeAudio.pause(); activeAudio.src = ''; } catch(e) {}
    activeAudio = null;
  }
  window.speechSynthesis?.cancel();

  const encoded = encodeURIComponent(text.substring(0, 500));
  const audio   = new Audio(`${API_URL}/tts/speak?text=${encoded}&lang=en`);
  activeAudio   = audio;
  audio.volume  = 1.0;

  audio.onended = () => { activeAudio = null; if (onDone) onDone(); };
  audio.onerror = () => {
    activeAudio = null;
    console.log('🔊 Audio failed, using browser TTS fallback');
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.88; u.lang = 'en-US'; u.volume = 1.0;
    if (onDone) u.onend = onDone;
    setTimeout(() => window.speechSynthesis.speak(u), 50);
  };
  audio.play().catch(() => {
    activeAudio = null;
    console.log('🔊 Audio play failed, using browser TTS fallback');
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.88; u.lang = 'en-US'; u.volume = 1.0;
    if (onDone) u.onend = onDone;
    setTimeout(() => window.speechSynthesis.speak(u), 50);
  });
};

const stopSpeaking = () => {
  if (activeAudio) {
    try { activeAudio.pause(); activeAudio.src = ''; } catch(e) {}
    activeAudio = null;
  }
  window.speechSynthesis?.cancel();
  console.log('🔇 Speech stopped');
};

// ══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ══════════════════════════════════════════════════════════════════════════════

function TakeExam() {
  const { examId } = useParams();
  const navigate   = useNavigate();
  const { getToken, isVisuallyImpaired, userData } = useAuth();
  const isVI = !!(isVisuallyImpaired || userData?.isVisuallyImpaired);

  // ─────────────────────────────────────────────────────────────────────────────
  // STATE
  // ─────────────────────────────────────────────────────────────────────────────
  
  const [exam,         setExam]         = useState(null);
  const [questions,    setQuestions]    = useState([]);
  const [answers,      setAnswers]      = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading,      setLoading]      = useState(true);
  const [started,      setStarted]      = useState(false);
  const [timeLeft,     setTimeLeft]     = useState(0);
  const [submitting,   setSubmitting]   = useState(false);

  const [isRecording,    setIsRecording]    = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceStatus,    setVoiceStatus]    = useState('');
  const [transcript,     setTranscript]     = useState('');

  // ─────────────────────────────────────────────────────────────────────────────
  // REFS
  // ─────────────────────────────────────────────────────────────────────────────
  
  const timerRef         = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef   = useRef([]);
  const streamRef        = useRef(null);
  const submitConfirmRef = useRef(false);

  // ─────────────────────────────────────────────────────────────────────────────
  // FETCH EXAM DATA
  // ─────────────────────────────────────────────────────────────────────────────
  
  useEffect(() => {
    const fetchExam = async () => {
      try {
        const token = await getToken();
        console.log('========================================');
        console.log('🎓 FETCHING EXAM DATA');
        console.log('========================================');
        console.log('Exam ID:', examId);
        console.log('API URL:', `${API_URL}/student/exam/${examId}`);
        
        // ✅ FETCH EXAM + QUESTIONS IN ONE CALL
        const response = await axios.get(`${API_URL}/student/exam/${examId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        console.log('✅ Response received');
        console.log('Response data:', response.data);
        
        const examData = response.data;
        let questionsData = examData.questions || [];
        
        console.log('📊 Exam Title:', examData.title);
        console.log('📊 Duration:', examData.duration, 'minutes');
        console.log('📊 Total Marks:', examData.totalMarks);
        console.log('📝 Questions Count:', questionsData.length);
        
        // ✅ NORMALIZE QUESTIONS
        questionsData = questionsData.map((q, idx) => {
          console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
          console.log(`📋 QUESTION ${idx + 1} - RAW DATA`);
          console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
          console.log('Raw question object:', JSON.stringify(q, null, 2));
          
          // ✅ Get question ID
          const qId = q.questionID || q.questionId || q._id || q.id || `q_${idx}`;
          console.log('Question ID:', qId);
          
          // ✅ Get and normalize options
          let options = [];
          if (Array.isArray(q.options)) {
            options = q.options.filter(opt => opt && opt.trim && opt.trim().length > 0);
            console.log('Options (array):', options);
          } else if (q.options) {
            options = [q.options];
            console.log('Options (converted to array):', options);
          } else {
            console.log('⚠️ No options found');
          }
          
          // ✅ Normalize question type
          let qType = (q.questionType || 'short-answer').toLowerCase().trim();
          console.log('Question type (raw):', qType);
          
          if (qType === 'multiplechoice' || qType === 'multiple_choice' || qType === 'multiple choice') {
            qType = 'multiple-choice';
          } else if (qType === 'truefalse' || qType === 'true_false' || qType === 'true false') {
            qType = 'true-false';
          } else if (qType === 'shortanswer' || qType === 'short_answer' || qType === 'short answer') {
            qType = 'short-answer';
          }
          
          console.log('Question type (normalized):', qType);
          
          // ✅ Build normalized question object
          const normalized = {
            questionID: qId,
            questionId: qId,
            _id: qId,
            id: qId,
            questionText: q.questionText || q.question || '',
            questionType: qType,
            options: options,
            marks: parseInt(q.marks || 1),
            correctAnswer: q.correctAnswer || '' // For debugging only
          };
          
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
          console.log('✅ QUESTION NORMALIZED:');
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
          console.log('ID:', normalized.questionID);
          console.log('Text:', normalized.questionText);
          console.log('Type:', normalized.questionType);
          console.log('Options:', normalized.options);
          console.log('Marks:', normalized.marks);
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
          
          return normalized;
        });
        
        console.log('========================================');
        console.log('✅ EXAM DATA LOADED SUCCESSFULLY');
        console.log('========================================');
        console.log('Total Questions:', questionsData.length);
        console.log('Exam Title:', examData.title);
        console.log('========================================\n');
        
        setExam(examData);
        setQuestions(questionsData);
        setTimeLeft((examData.duration || 30) * 60);
        
      } catch (error) {
        console.error('========================================');
        console.error('❌ ERROR FETCHING EXAM');
        console.error('========================================');
        console.error('Error:', error);
        console.error('Error message:', error.message);
        console.error('Response status:', error.response?.status);
        console.error('Response data:', error.response?.data);
        console.error('========================================\n');
        
        alert(error.response?.data?.error || 'Failed to load exam. Please try again.');
        navigate('/student-dashboard');
      } finally {
        setLoading(false);
      }
    };
    
    fetchExam();
  }, [examId, getToken, navigate]);

  // ─────────────────────────────────────────────────────────────────────────────
  // HELPER FUNCTIONS
  // ─────────────────────────────────────────────────────────────────────────────

  const getQ = useCallback((idx) => {
    const q = questions[idx >= 0 ? idx : currentIndex];
    if (!q) {
      console.warn('⚠️ No question at index:', idx >= 0 ? idx : currentIndex);
      return null;
    }
    return q;
  }, [questions, currentIndex]);

  const buildQuestionText = useCallback((q, index) => {
    if (!q) return '';
    
    console.log('🏗️ Building speech for question', index + 1);
    
    let txt = `Question ${index + 1} of ${questions.length}. `;
    txt    += `${q.questionText}. `;
    txt    += `Worth ${q.marks} mark${q.marks !== 1 ? 's' : ''}. `;

    if (q.questionType === 'multiple-choice') {
      txt += 'This is a multiple choice question. ';
      
      if (q.options && q.options.length > 0) {
        txt += 'The available options are: ';
        q.options.forEach((option, i) => {
          const letter = String.fromCharCode(65 + i);
          const number = i + 1;
          txt += `Option ${letter}, number ${number}: ${option}. `;
        });
        txt += 'To select your answer, press ';
        q.options.forEach((_, i) => {
          const number = i + 1;
          const letter = String.fromCharCode(65 + i);
          txt += `${number} for ${letter}${i < q.options.length - 1 ? ', ' : ''}`;
        });
        txt += ' on your keyboard. ';
      } else {
        txt += 'No options available for this question. ';
        console.warn('⚠️ No options for multiple choice question');
      }
      
    } else if (q.questionType === 'true-false') {
      txt += 'This is a true or false question. ';
      txt += 'Press T for True or F for False. ';
      
    } else if (q.questionType === 'short-answer') {
      txt += 'This is a short answer question. ';
      txt += 'Press M to record your answer, or type it in the text box. ';
    }

    const qID = q.questionID || q.questionId || q._id || q.id;
    if (answers[qID]) {
      txt += `Your current answer is: ${answers[qID]}. `;
    } else {
      txt += 'This question has not been answered yet. ';
    }

    return txt;
  }, [questions, answers]);

  // ─────────────────────────────────────────────────────────────────────────────
  // AUTO-READ QUESTION (for VI users)
  // ─────────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!started || !isVI) return;
    
    const q = getQ(currentIndex);
    if (!q) return;

    console.log('🔊 Auto-reading question', currentIndex + 1);
    const fullText = buildQuestionText(q, currentIndex);
    
    const timer = setTimeout(() => {
      speak(fullText);
    }, 600);
    
    return () => { 
      clearTimeout(timer); 
      stopSpeaking(); 
    };
  }, [currentIndex, started, isVI, getQ, buildQuestionText]);

  // ─────────────────────────────────────────────────────────────────────────────
  // RESET VOICE STATE ON QUESTION CHANGE
  // ─────────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    setVoiceStatus('');
    setIsRecording(false);
    setIsTranscribing(false);
    const q = getQ(currentIndex);
    setTranscript(q ? (answers[q.questionID] || '') : '');
  }, [currentIndex]); // eslint-disable-line

  // ─────────────────────────────────────────────────────────────────────────────
  // SUBMIT EXAM
  // ─────────────────────────────────────────────────────────────────────────────

  const submitExam = useCallback(async () => {
    setSubmitting(true);
    clearInterval(timerRef.current);
    stopSpeaking();
    
    try {
      const token = await getToken();
      
      console.log('========================================');
      console.log('📤 SUBMITTING EXAM');
      console.log('========================================');
      console.log('Exam ID:', examId);
      console.log('Student answers object:', answers);
      console.log('Number of answers:', Object.keys(answers).length);
      
      // ✅ FORMAT ANSWERS FOR BACKEND
      const formattedAnswers = Object.keys(answers).map(questionID => {
        const answer = answers[questionID];
        
        console.log(`\nQuestion ${questionID}:`);
        console.log('  Answer:', answer);
        console.log('  Type:', typeof answer);
        
        return {
          questionId: questionID,        // lowercase 'd'
          questionID: questionID,        // uppercase 'D'
          selectedAnswer: answer || '',  // The actual answer text
          responseText: answer || ''     // Also here for compatibility
        };
      });

      console.log('\n📦 Formatted answers array:');
      console.log(JSON.stringify(formattedAnswers, null, 2));
      console.log('\n📡 Sending to:', `${API_URL}/answers/${examId}/submit-all`);

      const response = await axios.post(
        `${API_URL}/answers/${examId}/submit-all`,
        { answers: formattedAnswers },
        {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
        }
      );

      console.log('✅ Submission successful!');
      console.log('Response:', response.data);
      console.log('========================================\n');

      const result = response.data.result;
      
      if (isVI) {
        speak(`Exam submitted successfully! Your score is ${result.score} out of ${result.totalPossible}. Percentage: ${result.percentage} percent. Grade: ${result.grade}. Status: ${result.passed ? 'Passed' : 'Failed'}.`);
      }
      
      setTimeout(() => {
        alert(
          `✅ Exam Submitted Successfully!\n\n` +
          `Score: ${result.score}/${result.totalPossible}\n` +
          `Percentage: ${result.percentage}%\n` +
          `Grade: ${result.grade}\n` +
          `Status: ${result.passed ? 'PASSED ✅' : 'FAILED ❌'}`
        );
        navigate('/student-dashboard');
      }, isVI ? 4000 : 0);
      
    } catch (error) {
      console.error('========================================');
      console.error('❌ SUBMISSION ERROR');
      console.error('========================================');
      console.error('Error:', error);
      console.error('Error message:', error.message);
      console.error('Response status:', error.response?.status);
      console.error('Response data:', error.response?.data);
      console.error('========================================\n');
      
      alert(error.response?.data?.error || 'Submission failed. Please try again.');
      setSubmitting(false);
    }
  }, [answers, examId, getToken, navigate, isVI]);

  // ─────────────────────────────────────────────────────────────────────────────
  // TIMER
  // ─────────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!started) return;
    
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { 
          clearInterval(timerRef.current); 
          submitExam(); 
          return 0; 
        }
        if (prev === 300 && isVI) speak('Warning! 5 minutes remaining!');
        if (prev === 60  && isVI) speak('Warning! 1 minute remaining!');
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timerRef.current);
  }, [started, submitExam, isVI]);

  // ─────────────────────────────────────────────────────────────────────────────
  // VOICE RECORDING
  // ─────────────────────────────────────────────────────────────────────────────

  const startRecording = useCallback(async () => {
    console.log('🎤 Starting recording...');

    const q = questions[currentIndex];
    if (!q) {
      setVoiceStatus('❌ Question not loaded yet');
      return;
    }

    const qID = q.questionID || q.questionId || q._id || q.id;
    if (!qID) {
      setVoiceStatus('❌ Question ID missing');
      console.error('Question has no ID:', q);
      return;
    }

    try {
      stopSpeaking();
      audioChunksRef.current = [];
      setVoiceStatus('🔴 Recording... speak clearly');
      setIsRecording(true);

      if (isVI) setTimeout(() => speak('Recording started. Speak your answer now.'), 300);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 16000 },
      });
      streamRef.current = stream;

      const mimeType =
        MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' :
        MediaRecorder.isTypeSupported('audio/webm')             ? 'audio/webm' :
                                                                   'audio/ogg';

      const recorder = new MediaRecorder(stream, { mimeType });

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        console.log('Recording stopped, chunks:', audioChunksRef.current.length);
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        console.log('Blob size:', blob.size, 'bytes');
        await sendToWhisper(blob, mimeType, qID);
      };

      recorder.start(250);
      mediaRecorderRef.current = recorder;

    } catch (err) {
      console.error('Microphone error:', err);
      setIsRecording(false);
      setVoiceStatus('❌ Microphone error: ' + err.message);
      if (isVI) speak('Microphone error. Check permissions.');
    }
  }, [currentIndex, questions, isVI]); // eslint-disable-line

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      try {
        mediaRecorderRef.current.stop();
        streamRef.current?.getTracks().forEach(t => t.stop());
      } catch(e) {
        console.error('Stop recording error:', e);
      }
      setIsRecording(false);
      setVoiceStatus('⏳ Processing...');
      if (isVI) speak('Recording stopped. Processing.');
    }
  }, [isRecording, isVI]);

  const sendToWhisper = useCallback(async (blob, mimeType, questionID) => {
    console.log(`Sending to Whisper: blob=${blob.size} bytes, qID=${questionID}`);
    setIsTranscribing(true);
    setVoiceStatus('⏳ Converting voice to text...');

    try {
      const token    = await getToken();
      const formData = new FormData();
      const ext      = mimeType.includes('ogg') ? 'ogg' : 'webm';
      formData.append('audio', blob, `answer.${ext}`);

      const response = await axios.post(
        `${API_URL}/whisper/transcribe`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization:  `Bearer ${token}`,
          },
          timeout: 180000,
        }
      );

      console.log('Whisper response:', response.data);
      const { text, source } = response.data;

      if (text && text.trim() && source !== 'fallback') {
        const clean = text.trim();
        setTranscript(clean);
        setAnswers(prev => ({ ...prev, [questionID]: clean }));
        setVoiceStatus(`✅ Recorded: "${clean}"`);
        if (isVI) speak(`Your answer: ${clean}. Press N for next question.`);
      } else {
        setVoiceStatus('⚠️ Could not understand. Please type.');
        if (isVI) speak('Could not understand. Please type your answer.');
      }
    } catch (err) {
      console.error('Whisper error:', err);
      setVoiceStatus('⚠️ Voice processing failed. Please type.');
    } finally {
      setIsTranscribing(false);
    }
  }, [getToken, isVI]);

  // ─────────────────────────────────────────────────────────────────────────────
  // ANSWER CHANGE HANDLER
  // ─────────────────────────────────────────────────────────────────────────────

  const handleAnswerChange = useCallback((questionID, value, voiceFeedback = null) => {
    if (!questionID) { 
      console.warn('⚠️ handleAnswerChange: no questionID'); 
      return; 
    }
    
    console.log('========================================');
    console.log('✅ ANSWER CHANGED');
    console.log('========================================');
    console.log('Question ID:', questionID);
    console.log('New Answer:', value);
    console.log('Answer Type:', typeof value);
    console.log('Answer Length:', value?.length || 0);
    console.log('========================================\n');
    
    setAnswers(prev => {
      const updated = { ...prev, [questionID]: value || '' };
      console.log('Updated answers object:', updated);
      return updated;
    });
    
    setTranscript(value || '');
    
    if (isVI && voiceFeedback) {
      speak(voiceFeedback);
    }
  }, [isVI]);

  // ─────────────────────────────────────────────────────────────────────────────
  // SPEECH HELPERS
  // ─────────────────────────────────────────────────────────────────────────────

  const readCurrentQuestion = useCallback(() => {
    const q = getQ(currentIndex);
    if (!q) return;
    const fullText = buildQuestionText(q, currentIndex);
    speak(fullText);
  }, [currentIndex, getQ, buildQuestionText]);

  const readOptions = useCallback(() => {
    const q = getQ(currentIndex);
    if (!q) return;
    
    let txt = '';
    if (q.questionType === 'multiple-choice' && q.options?.length) {
      txt = 'The options are: ';
      q.options.forEach((option, i) => {
        const letter = String.fromCharCode(65 + i);
        const number = i + 1;
        txt += `${number}. Option ${letter}: ${option}. `;
      });
      txt += 'Press the number to select. ';
    } else if (q.questionType === 'true-false') {
      txt = 'Press T for True or F for False. ';
    } else {
      txt = 'Press M to record your answer.';
    }
    speak(txt);
  }, [currentIndex, getQ]);

  const handleBrowserSpeech = useCallback(() => {
    const q   = getQ(currentIndex);
    if (!q)   return;
    const qID = q.questionID || q.questionId || q._id || q.id;

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setVoiceStatus('❌ Browser speech not supported');
      return;
    }

    setVoiceStatus('🎤 Speak now...');
    if (isVI) speak('Speak your answer now.');

    const rec = new SR();
    rec.lang  = 'en-US';
    rec.continuous     = false;
    rec.interimResults = false;

    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      const conf = Math.round(e.results[0][0].confidence * 100);
      setTranscript(text);
      setAnswers(prev => ({ ...prev, [qID]: text }));
      setVoiceStatus(`✅ Recognized (${conf}%): "${text}"`);
      if (isVI) speak(`Your answer: ${text}.`);
    };
    rec.onerror = (e) => {
      setVoiceStatus(`❌ Speech error: ${e.error}`);
    };
    rec.start();
  }, [currentIndex, getQ, isVI]);

  // ─────────────────────────────────────────────────────────────────────────────
  // KEYBOARD SHORTCUTS
  // ─────────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!started) return;
    
    console.log('⌨️ Keyboard listener active');
    
    const onKey = (e) => {
      if (['TEXTAREA','INPUT'].includes(e.target.tagName)) return;
      
      const q = getQ(currentIndex);
      if (!q) return;
      
      const qID = q.questionID || q.questionId || q._id || q.id;
      const key = e.key.toLowerCase();
      
      console.log('⌨️ Key pressed:', key, '| Type:', q.questionType, '| Options:', q.options?.length || 0);

      // ═══════════════════════════════════════════════════════════════════════════
      // MULTIPLE CHOICE: Press 1, 2, 3, 4
      // ═══════════════════════════════════════════════════════════════════════════
      
      if (q.questionType === 'multiple-choice' && ['1', '2', '3', '4'].includes(key)) {
        e.preventDefault();
        const idx = parseInt(key) - 1;
        
        if (q.options && q.options[idx] !== undefined) {
          const letter = String.fromCharCode(65 + idx);
          const answer = q.options[idx];
          
          console.log(`✅ Selected option ${letter} (key ${key}):`, answer);
          
          const voiceFeedback = `You selected option ${letter}: ${answer}. Answer recorded.`;
          handleAnswerChange(qID, answer, voiceFeedback);
        } else {
          console.warn('❌ Invalid option index:', idx);
          if (isVI) speak('Invalid option.');
        }
        return;
      }

      // ═══════════════════════════════════════════════════════════════════════════
      // TRUE/FALSE: Press T or F
      // ═══════════════════════════════════════════════════════════════════════════
      
      if (q.questionType === 'true-false') {
        if (key === 't') {
          e.preventDefault();
          console.log('✅ Selected: True');
          handleAnswerChange(qID, 'True', 'You selected True. Answer recorded.');
          return;
        }
        if (key === 'f') {
          e.preventDefault();
          console.log('✅ Selected: False');
          handleAnswerChange(qID, 'False', 'You selected False. Answer recorded.');
          return;
        }
      }

      // ═══════════════════════════════════════════════════════════════════════════
      // NAVIGATION
      // ═══════════════════════════════════════════════════════════════════════════
      
      if (key === 'n' || key === 'arrowright') {
        e.preventDefault();
        if (currentIndex < questions.length - 1) {
          console.log('➡️ Next question');
          setCurrentIndex(i => i + 1);
          if (isVI) speak('Next question');
        } else {
          if (isVI) speak('Last question. Press S twice to submit.');
        }
        return;
      }

      if (key === 'p' || key === 'arrowleft') {
        e.preventDefault();
        if (currentIndex > 0) {
          console.log('⬅️ Previous question');
          setCurrentIndex(i => i - 1);
          if (isVI) speak('Previous question');
        } else {
          if (isVI) speak('First question');
        }
        return;
      }

      // ═══════════════════════════════════════════════════════════════════════════
      // VI SHORTCUTS
      // ═══════════════════════════════════════════════════════════════════════════
      
      if (isVI) {
        if (key === 'r' || key === ' ') {
          e.preventDefault();
          readCurrentQuestion();
          return;
        }

        if (key === 'o') {
          e.preventDefault();
          readOptions();
          return;
        }

        if (key === 'h') {
          e.preventDefault();
          speak('Keyboard shortcuts: R or Space repeats question. O reads options. N or right arrow for next. P or left arrow for previous. 1 to 4 selects options. T for True, F for False. M for microphone. S twice to submit. Escape stops speech.');
          return;
        }

        if (key === 'escape') {
          stopSpeaking();
          return;
        }
      }

      // ═══════════════════════════════════════════════════════════════════════════
      // MICROPHONE
      // ═══════════════════════════════════════════════════════════════════════════
      
      if (key === 'm') {
        e.preventDefault();
        if (q.questionType === 'short-answer') {
          if (isRecording) {
            stopRecording();
          } else {
            startRecording();
          }
        } else {
          if (isVI) speak('Microphone is only for short answer questions.');
        }
        return;
      }

      // ═══════════════════════════════════════════════════════════════════════════
      // SUBMIT
      // ═══════════════════════════════════════════════════════════════════════════
      
      if (key === 's') {
        e.preventDefault();
        if (submitConfirmRef.current) {
          if (isVI) speak('Submitting exam now.');
          submitConfirmRef.current = false;
          submitExam();
        } else {
          submitConfirmRef.current = true;
          if (isVI) speak('Press S again within 5 seconds to confirm submission.');
          setTimeout(() => { submitConfirmRef.current = false; }, 5000);
        }
        return;
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      console.log('⌨️ Keyboard listener removed');
      window.removeEventListener('keydown', onKey);
    };
  }, [started, currentIndex, questions, isVI, isRecording,
      getQ, handleAnswerChange, readCurrentQuestion, readOptions, 
      startRecording, stopRecording, submitExam]);

  // ─────────────────────────────────────────────────────────────────────────────
  // UTILITY
  // ─────────────────────────────────────────────────────────────────────────────

  const fmt = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  const handleSubmit = async () => {
    const unanswered = questions.length - Object.keys(answers).length;
    if (unanswered > 0) {
      if (!window.confirm(`${unanswered} question(s) unanswered. Submit anyway?`)) return;
    } else {
      if (!window.confirm('Submit exam now?')) return;
    }
    await submitExam();
  };

  // ══════════════════════════════════════════════════════════════════════════════
  // RENDER: LOADING
  // ══════════════════════════════════════════════════════════════════════════════

  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column',
      justifyContent:'center', alignItems:'center', gap:'20px',
      background:'linear-gradient(135deg,#1a237e,#4a148c)' }}>
      <div style={{ width:'60px', height:'60px',
        border:'5px solid rgba(255,255,255,0.3)',
        borderTop:'5px solid #fff', borderRadius:'50%',
        animation:'spin 1s linear infinite' }} />
      <p style={{ color:'#fff', fontSize:'20px', fontWeight:'bold' }}>Loading exam...</p>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  // ══════════════════════════════════════════════════════════════════════════════
  // RENDER: NO EXAM/QUESTIONS
  // ══════════════════════════════════════════════════════════════════════════════

  if (!exam || questions.length === 0) return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column',
      justifyContent:'center', alignItems:'center', gap:'16px',
      fontFamily:"'Segoe UI',sans-serif" }}>
      <div style={{ fontSize:'60px' }}>😕</div>
      <h2>Exam not found or has no questions</h2>
      <button onClick={() => navigate('/student-dashboard')}
        style={{ padding:'12px 28px', backgroundColor:'#1a237e', color:'#fff',
          border:'none', borderRadius:'8px', fontWeight:'bold', cursor:'pointer' }}>
        ← Go Back to Dashboard
      </button>
    </div>
  );

  // ══════════════════════════════════════════════════════════════════════════════
  // RENDER: START SCREEN
  // ══════════════════════════════════════════════════════════════════════════════

  if (!started) return (
    <div style={{ maxWidth:'860px', margin:'40px auto', padding:'28px',
      fontFamily:"'Segoe UI',sans-serif" }}>
      
      {/* HEADER */}
      <div style={{ background:'linear-gradient(135deg,#1a237e,#4a148c)',
        borderRadius:'16px', padding:'28px', color:'#fff', marginBottom:'24px' }}>
        <div style={{ fontSize:'36px', marginBottom:'8px' }}>{isVI ? '♿' : '📝'}</div>
        <h1 style={{ margin:'0 0 8px' }}>{exam.title}</h1>
        {exam.description && <p style={{ margin:0, opacity:0.85 }}>{exam.description}</p>}
      </div>

      {/* STATS */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',
        gap:'14px', marginBottom:'24px' }}>
        {[
          { icon:'⏱', label:'Duration',  val:`${exam.duration} min` },
          { icon:'⭐', label:'Marks',     val:exam.totalMarks },
          { icon:'📝', label:'Questions', val:questions.length },
          { icon:isVI?'♿':'📋', label:'Mode', val:isVI?'Voice':'Text' },
        ].map(s => (
          <div key={s.label} style={{ backgroundColor:'#fff', borderRadius:'12px',
            padding:'18px', textAlign:'center', border:'2px solid #e8eaf6' }}>
            <div style={{ fontSize:'28px' }}>{s.icon}</div>
            <div style={{ fontSize:'11px', color:'#888', margin:'4px 0' }}>{s.label}</div>
            <div style={{ fontSize:'20px', fontWeight:'900', color:'#1a237e' }}>{s.val}</div>
          </div>
        ))}
      </div>

      {/* KEYBOARD SHORTCUTS */}
      <div style={{ padding:'22px', backgroundColor:'#e8f5e9',
        borderRadius:'14px', border:'3px solid #4CAF50', marginBottom:'24px' }}>
        <h3 style={{ color:'#2e7d32', marginTop:0 }}>⌨️ Keyboard Shortcuts</h3>
        <ul style={{ fontSize:'15px', lineHeight:'2.2', margin:0 }}>
          <li><strong>1, 2, 3, 4</strong> - Select multiple choice (A, B, C, D)</li>
          <li><strong>T</strong> or <strong>F</strong> - True/False</li>
          <li><strong>N</strong> or <strong>→</strong> - Next question</li>
          <li><strong>P</strong> or <strong>←</strong> - Previous question</li>
          <li><strong>M</strong> - Record voice (short answer)</li>
          <li><strong>S + S</strong> - Submit (press twice)</li>
        </ul>
      </div>

      {/* VI FEATURES */}
      {isVI && (
        <div style={{ padding:'22px', backgroundColor:'#f3e5f5',
          borderRadius:'14px', border:'3px solid #7b1fa2', marginBottom:'24px' }}>
          <h3 style={{ color:'#4a148c', marginTop:0 }}>♿ Voice Features</h3>
          <ul style={{ fontSize:'15px', lineHeight:'2.4', margin:0 }}>
            <li>🔊 Questions and options read aloud automatically</li>
            <li>🎯 Voice confirms your selections</li>
            <li>🎤 Press <strong>M</strong> to record answers</li>
            <li>🔁 Press <strong>R</strong> or <strong>Space</strong> to repeat question</li>
            <li>📋 Press <strong>O</strong> to repeat options only</li>
            <li>❓ Press <strong>H</strong> for help</li>
            <li>⏹ Press <strong>Escape</strong> to stop speech</li>
          </ul>
        </div>
      )}

      {/* START BUTTON */}
      <button
        onClick={() => {
          setStarted(true);
          console.log('▶️ EXAM STARTED');
          if (isVI) setTimeout(() =>
            speak(`Exam started. ${questions.length} questions. ${exam.duration} minutes. Press H for help.`), 700);
        }}
        style={{ display:'block', margin:'0 auto', padding:'18px 60px',
          fontSize:'20px', background:'linear-gradient(135deg,#4CAF50,#2e7d32)',
          color:'#fff', border:'none', borderRadius:'12px', cursor:'pointer',
          fontWeight:'bold', boxShadow:'0 6px 20px rgba(76,175,80,0.4)' }}>
        ▶ Start Exam
      </button>
    </div>
  );

  // ══════════════════════════════════════════════════════════════════════════════
  // RENDER: EXAM IN PROGRESS
  // ══════════════════════════════════════════════════════════════════════════════

  const currentQ  = questions[currentIndex] || null;
  const qID       = currentQ ? (currentQ.questionID || currentQ.questionId || currentQ._id || currentQ.id || '') : '';
  const currentA  = qID ? (answers[qID] || '') : '';
  const answered  = Object.keys(answers).length;

  if (!currentQ || !qID) {
    return (
      <div style={{ padding:'40px', textAlign:'center', fontFamily:"'Segoe UI',sans-serif" }}>
        <div style={{ fontSize:'40px', marginBottom:'16px' }}>⏳</div>
        <h3>Loading question {currentIndex + 1}...</h3>
        <button onClick={() => setCurrentIndex(0)}
          style={{ marginTop:'16px', padding:'10px 24px', backgroundColor:'#1a237e',
            color:'#fff', border:'none', borderRadius:'8px', cursor:'pointer' }}>
          Go to Question 1
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth:'1000px', margin:'0 auto', padding:'16px',
      fontFamily:"'Segoe UI',sans-serif" }}>

      {/* HEADER BAR */}
      <div style={{ position:'sticky', top:0, zIndex:100,
        background: timeLeft <= 300 ? '#c62828' : 'linear-gradient(135deg,#1a237e,#283593)',
        color:'#fff', padding:'14px 20px', borderRadius:'10px',
        marginBottom:'16px', display:'flex', justifyContent:'space-between',
        alignItems:'center', flexWrap:'wrap', gap:'10px',
        boxShadow:'0 4px 16px rgba(0,0,0,0.2)' }}>
        <div style={{ fontWeight:'bold', fontSize:'15px' }}>
          {exam.title}
          {isVI && <span style={{ marginLeft:'10px', padding:'2px 10px',
            backgroundColor:'rgba(255,255,255,0.2)', borderRadius:'12px',
            fontSize:'12px' }}>♿ Voice</span>}
        </div>
        <div style={{ fontSize:'28px', fontWeight:'900', fontFamily:'monospace' }}>
          ⏱ {fmt(timeLeft)}
        </div>
        <div style={{ fontSize:'14px', fontWeight:'bold' }}>
          Q{currentIndex+1}/{questions.length} | ✅{answered}
        </div>
      </div>

      {/* TIME WARNING */}
      {timeLeft < 300 && timeLeft > 0 && (
        <div style={{ padding:'12px', backgroundColor:'#fff3cd', color:'#856404',
          borderRadius:'8px', marginBottom:'14px', fontWeight:'bold',
          textAlign:'center', border:'2px solid #ffc107' }}>
          ⚠️ Less than 5 minutes remaining!
        </div>
      )}

      {/* QUICK KEYS */}
      <div style={{ padding:'10px 14px', 
        backgroundColor: isVI ? '#e8eaf6' : '#e3f2fd',
        borderRadius:'8px', marginBottom:'14px', 
        border: isVI ? '2px solid #3949ab' : '2px solid #1976d2',
        fontSize:'12px', 
        color: isVI ? '#1a237e' : '#1565c0', 
        fontWeight:'bold',
        display:'flex', flexWrap:'wrap', gap:'10px', alignItems:'center' }}>
        <span>⌨️ Keys:</span>
        {[
          ['1-4','Select'],
          ['T/F','True/False'],
          ['N','Next'],
          ['P','Prev'],
          ...(isVI ? [['R','Repeat'],['O','Options'],['H','Help']] : []),
          ['M','🎤'],
          ['S+S','Submit']
        ].map(([k,l]) => (
          <span key={k}>
            <kbd style={{ padding:'1px 5px', 
              backgroundColor: isVI ? '#1a237e' : '#1976d2',
              color:'#fff', borderRadius:'3px', fontSize:'11px' }}>{k}</kbd> {l}
          </span>
        ))}
      </div>

      {/* QUESTION CARD */}
      <div style={{ padding:'24px',
        border: isVI ? '3px solid #7b1fa2' : '2px solid #e0e0e0',
        borderRadius:'14px',
        backgroundColor: isVI ? '#fdf4ff' : '#fff',
        marginBottom:'18px',
        boxShadow:'0 3px 12px rgba(0,0,0,0.08)' }}>

        {/* QUESTION HEADER */}
        <div style={{ display:'flex', justifyContent:'space-between',
          alignItems:'center', marginBottom:'16px', flexWrap:'wrap', gap:'10px' }}>
          <h2 style={{ margin:0, color:'#1a237e' }}>
            Question {currentIndex+1} / {questions.length}
          </h2>
          <div style={{ display:'flex', gap:'8px', alignItems:'center', flexWrap:'wrap' }}>
            {isVI && (
              <>
                <button onClick={readCurrentQuestion}
                  style={{ padding:'9px 18px', backgroundColor:'#7b1fa2',
                    color:'#fff', border:'none', borderRadius:'8px',
                    fontWeight:'bold', fontSize:'14px', cursor:'pointer' }}>
                  🔊 Repeat (R)
                </button>
                <button onClick={readOptions}
                  style={{ padding:'9px 18px', backgroundColor:'#1976d2',
                    color:'#fff', border:'none', borderRadius:'8px',
                    fontWeight:'bold', fontSize:'14px', cursor:'pointer' }}>
                  📋 Options (O)
                </button>
              </>
            )}
            <span style={{ padding:'6px 14px', backgroundColor:'#1a237e',
              color:'#fff', borderRadius:'20px', fontWeight:'bold', fontSize:'14px' }}>
              {currentQ.marks} mark{currentQ.marks !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* QUESTION TEXT */}
        <div style={{ fontSize: isVI ? '22px' : '18px', lineHeight:'1.8',
          color:'#333', padding:'16px',
          backgroundColor: isVI ? '#ede7f6' : '#f5f5f5',
          borderRadius:'10px',
          borderLeft:`5px solid ${isVI ? '#7b1fa2' : '#1a237e'}`,
          marginBottom:'20px' }}>
          {currentQ.questionText}
        </div>

        {/* MULTIPLE CHOICE */}
        {currentQ.questionType === 'multiple-choice' && currentQ.options?.length > 0 && (
          <div>
            <p style={{ fontWeight:'bold', fontSize:'16px', color:'#555',
              marginBottom:'12px' }}>
              Choose your answer:
              <span style={{ color:'#1976d2', marginLeft:'8px',
                fontSize:'14px', fontWeight:'normal' }}>
                (Click or press 1-4)
              </span>
            </p>
            {currentQ.options.map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const number = idx + 1;
              const isSelected = currentA === opt;
              
              return (
                <label key={idx} style={{ display:'flex', alignItems:'center', gap:'12px',
                  padding:'14px 16px', marginBottom:'10px', cursor:'pointer',
                  backgroundColor: isSelected ? '#e8f5e9' : '#fff',
                  border:`2px solid ${isSelected ? '#4CAF50' : '#e0e0e0'}`,
                  borderRadius:'10px', fontSize:'17px', transition:'all 0.2s' }}>
                  <input type="radio" name={`q-${qID}`} value={opt}
                    checked={isSelected}
                    onChange={() => {
                      console.log(`✅ Option ${letter} clicked:`, opt);
                      handleAnswerChange(qID, opt, `Option ${letter}: ${opt}. Recorded.`);
                    }}
                    style={{ width:'20px', height:'20px', accentColor:'#4CAF50', cursor:'pointer' }} />
                  <strong style={{ color:'#1a237e', minWidth:'60px', fontSize:'16px' }}>
                    ({number}) {letter}.
                  </strong>
                  <span style={{ flex:1 }}>{opt}</span>
                  {isSelected && <span style={{ fontSize:'24px', color:'#4CAF50' }}>✓</span>}
                </label>
              );
            })}
          </div>
        )}

        {/* TRUE/FALSE */}
        {currentQ.questionType === 'true-false' && (
          <div>
            <p style={{ fontWeight:'bold', fontSize:'16px', color:'#555',
              marginBottom:'12px' }}>
              True or False:
              <span style={{ color:'#1976d2', marginLeft:'8px',
                fontSize:'14px', fontWeight:'normal' }}>
                (Click or press T/F)
              </span>
            </p>
            {['True','False'].map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isSelected = currentA === opt;
              
              return (
                <label key={opt} style={{ display:'flex', alignItems:'center', gap:'14px',
                  padding:'16px', marginBottom:'10px', cursor:'pointer',
                  backgroundColor: isSelected
                    ? (opt==='True' ? '#e8f5e9' : '#ffebee') : '#fff',
                  border:`2px solid ${isSelected
                    ? (opt==='True' ? '#4CAF50' : '#f44336') : '#e0e0e0'}`,
                  borderRadius:'10px', fontSize:'18px', transition:'all 0.2s' }}>
                  <input type="radio" name={`q-${qID}`} value={opt}
                    checked={isSelected}
                    onChange={() => {
                      console.log(`✅ ${opt} clicked`);
                      handleAnswerChange(qID, opt, `${opt}. Recorded.`);
                    }}
                    style={{ width:'22px', height:'22px', cursor:'pointer' }} />
                  <span style={{ fontWeight:'bold', fontSize:'20px', flex:1 }}>
                    ({letter}) {opt === 'True' ? '✅' : '❌'} {opt}
                  </span>
                  {isSelected && <span style={{ fontSize:'28px',
                    color: opt === 'True' ? '#4CAF50' : '#f44336' }}>✓</span>}
                </label>
              );
            })}
          </div>
        )}

        {/* SHORT ANSWER */}
        {currentQ.questionType === 'short-answer' && (
          <div>
            {isVI ? (
              <div style={{ padding:'20px', backgroundColor:'#f3e5f5',
                border:'3px solid #7b1fa2', borderRadius:'12px', marginBottom:'14px' }}>
                <h4 style={{ margin:'0 0 14px', color:'#4a148c', fontSize:'17px' }}>
                  🎤 Voice Answer
                  <span style={{ marginLeft:'8px', fontSize:'13px',
                    fontWeight:'normal', color:'#7b1fa2' }}>
                    (Press M)
                  </span>
                </h4>

                {voiceStatus && (
                  <div style={{ padding:'10px 14px', borderRadius:'8px',
                    marginBottom:'14px', fontWeight:'bold', fontSize:'14px',
                    backgroundColor:
                      voiceStatus.startsWith('✅') ? '#e8f5e9' :
                      voiceStatus.startsWith('❌') ? '#ffebee' :
                      voiceStatus.startsWith('⚠️') ? '#fff3e0' : '#e3f2fd',
                    color:
                      voiceStatus.startsWith('✅') ? '#2e7d32' :
                      voiceStatus.startsWith('❌') ? '#c62828' :
                      voiceStatus.startsWith('⚠️') ? '#e65100' : '#1565c0' }}>
                    {voiceStatus}
                  </div>
                )}

                {isTranscribing && (
                  <div style={{ display:'flex', alignItems:'center', gap:'12px',
                    padding:'12px', backgroundColor:'#e3f2fd', color:'#1565c0',
                    borderRadius:'8px', marginBottom:'14px', fontWeight:'bold' }}>
                    <div style={{ width:'22px', height:'22px', flexShrink:0,
                      border:'3px solid #1565c0', borderTop:'3px solid transparent',
                      borderRadius:'50%', animation:'spin 0.8s linear infinite' }} />
                    Processing...
                  </div>
                )}

                {isRecording && (
                  <div style={{ display:'flex', alignItems:'center', gap:'10px',
                    padding:'10px 14px', backgroundColor:'#ffebee',
                    borderRadius:'8px', marginBottom:'14px',
                    color:'#c62828', fontWeight:'bold' }}>
                    <div style={{ width:'16px', height:'16px', borderRadius:'50%',
                      backgroundColor:'#f44336',
                      animation:'blink 1s ease-in-out infinite' }} />
                    🔴 Recording...
                  </div>
                )}

                <div style={{ display:'flex', gap:'10px', flexWrap:'wrap',
                  marginBottom:'16px' }}>
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isTranscribing}
                    style={{ padding:'13px 26px',
                      backgroundColor: isTranscribing ? '#bdbdbd'
                        : isRecording ? '#d32f2f' : '#7b1fa2',
                      color:'#fff', border:'none', borderRadius:'9px',
                      fontWeight:'bold', fontSize:'15px',
                      cursor: isTranscribing ? 'not-allowed' : 'pointer' }}>
                    {isRecording ? '⏹ Stop (M)' : '🎤 Record (M)'}
                  </button>

                  <button onClick={handleBrowserSpeech}
                    disabled={isRecording || isTranscribing}
                    style={{ padding:'13px 20px', backgroundColor:'#1565c0',
                      color:'#fff', border:'none', borderRadius:'9px',
                      fontWeight:'bold', fontSize:'14px',
                      cursor:(isRecording||isTranscribing)?'not-allowed':'pointer',
                      opacity:(isRecording||isTranscribing)?0.5:1 }}>
                    🌐 Browser Speech
                  </button>

                  {(transcript || currentA) && (
                    <button
                      onClick={() => {
                        setTranscript('');
                        setAnswers(prev => { const n={...prev}; delete n[qID]; return n; });
                        setVoiceStatus('');
                      }}
                      style={{ padding:'13px 18px', backgroundColor:'#757575',
                        color:'#fff', border:'none', borderRadius:'9px',
                        fontWeight:'bold', cursor:'pointer' }}>
                      🗑 Clear
                    </button>
                  )}
                </div>

                <label style={{ display:'block', fontWeight:'bold',
                  marginBottom:'8px', color:'#4a148c', fontSize:'15px' }}>
                  ✏️ Your Answer:
                </label>
                <textarea
                  value={transcript || currentA}
                  onChange={e => {
                    setTranscript(e.target.value);
                    handleAnswerChange(qID, e.target.value);
                  }}
                  placeholder="Voice answer appears here..."
                  style={{ width:'100%', minHeight:'120px', padding:'12px',
                    fontSize:'16px', border:'2px solid #7b1fa2',
                    borderRadius:'8px', resize:'vertical',
                    fontFamily:'inherit', boxSizing:'border-box' }}
                />
              </div>
            ) : (
              <div>
                <label style={{ display:'block', fontWeight:'bold',
                  marginBottom:'8px', fontSize:'16px', color:'#555' }}>
                  Your Answer:
                </label>
                <textarea
                  value={currentA}
                  onChange={e => handleAnswerChange(qID, e.target.value)}
                  placeholder="Type your answer..."
                  style={{ width:'100%', minHeight:'140px', padding:'14px',
                    fontSize:'16px', border:'2px solid #ccc', borderRadius:'10px',
                    resize:'vertical', fontFamily:'inherit', boxSizing:'border-box' }}
                  onFocus={e => e.target.style.borderColor='#1a237e'}
                  onBlur={e  => e.target.style.borderColor='#ccc'} />
              </div>
            )}
          </div>
        )}

        {/* ANSWER STATUS */}
        <div style={{ marginTop:'16px', padding:'12px 14px',
          backgroundColor: currentA ? '#e8f5e9' : '#fff3e0',
          borderRadius:'8px', fontWeight:'bold', fontSize:'14px',
          border:`2px solid ${currentA ? '#4CAF50' : '#ff9800'}`,
          display:'flex', alignItems:'center', gap:'10px' }}>
          {currentA ? (
            <>
              <span style={{ fontSize:'20px' }}>✅</span>
              <span>Answered: "{currentA.substring(0,80)}{currentA.length>80?'…':''}"</span>
            </>
          ) : (
            <>
              <span style={{ fontSize:'20px' }}>⚠️</span>
              <span>Not answered yet</span>
            </>
          )}
        </div>
      </div>

      {/* NAVIGATION BUTTONS */}
      <div style={{ display:'flex', gap:'10px', flexWrap:'wrap',
        marginBottom:'20px', alignItems:'center' }}>
        <button
          onClick={() => {
            if (currentIndex > 0) {
              setCurrentIndex(i => i-1);
              if (isVI) speak('Previous');
            }
          }}
          disabled={currentIndex === 0}
          style={{ padding:'13px 28px',
            backgroundColor: currentIndex===0 ? '#e0e0e0' : '#607d8b',
            color: currentIndex===0 ? '#bbb' : '#fff',
            border:'none', borderRadius:'9px', fontWeight:'bold',
            cursor: currentIndex===0 ? 'not-allowed':'pointer', fontSize:'15px' }}>
          ← Prev (P)
        </button>

        {currentIndex < questions.length-1 ? (
          <button onClick={() => {
            setCurrentIndex(i => i+1);
            if (isVI) speak('Next');
          }}
            style={{ padding:'13px 28px', backgroundColor:'#1976d2',
              color:'#fff', border:'none', borderRadius:'9px',
              fontWeight:'bold', cursor:'pointer', fontSize:'15px' }}>
            Next (N) →
          </button>
        ) : (
          <button onClick={handleSubmit} disabled={submitting}
            style={{ padding:'13px 28px',
              backgroundColor: submitting ? '#bdbdbd' : '#4CAF50',
              color:'#fff', border:'none', borderRadius:'9px', fontWeight:'bold',
              cursor: submitting?'not-allowed':'pointer', fontSize:'15px' }}>
            {submitting ? '⏳ Submitting...' : '✓ Submit (S+S)'}
          </button>
        )}

        <button onClick={handleSubmit} disabled={submitting}
          style={{ marginLeft:'auto', padding:'13px 22px',
            backgroundColor:'#ff7043', color:'#fff', border:'none',
            borderRadius:'9px', fontWeight:'bold', cursor:'pointer' }}>
          📤 Submit Early
        </button>
      </div>

      {/* QUESTION NAVIGATOR */}
      <div style={{ padding:'20px', backgroundColor:'#fff',
        borderRadius:'12px', border:'2px solid #e0e0e0' }}>
        <h3 style={{ marginTop:0, color:'#1a237e', fontSize:'16px' }}>
          📍 Question Navigator
        </h3>
        <div style={{ display:'flex', flexWrap:'wrap', gap:'8px', marginBottom:'14px' }}>
          {questions.map((q, idx) => {
            const id = q.questionID || q.questionId || q._id || q.id || idx;
            const isAnswered = !!answers[id];
            const isCurrent = idx === currentIndex;
            
            return (
              <button key={idx}
                onClick={() => {
                  setCurrentIndex(idx);
                  setTranscript(answers[id] || '');
                  setVoiceStatus('');
                  if (isVI) speak(`Question ${idx + 1}`);
                }}
                style={{ width:'44px', height:'44px', borderRadius:'50%',
                  border: isCurrent ? '3px solid #1a237e' : '2px solid #bdbdbd',
                  backgroundColor: isAnswered ? '#4CAF50'
                    : isCurrent ? '#e8eaf6' : '#fff',
                  color: isAnswered ? '#fff'
                    : isCurrent ? '#1a237e' : '#666',
                  fontWeight:'bold', cursor:'pointer', transition:'all 0.2s',
                  fontSize:'14px' }}>
                {idx+1}
              </button>
            );
          })}
        </div>
        <div style={{ display:'flex', gap:'20px', fontSize:'13px', color:'#777', flexWrap:'wrap' }}>
          <span>🟢 {answered} answered</span>
          <span>⚪ {questions.length - answered} remaining</span>
        </div>
      </div>

      {/* ANIMATIONS */}
      <style>{`
        @keyframes spin  { to { transform: rotate(360deg); } }
        @keyframes blink { 50% { opacity: 0.2; } }
      `}</style>
    </div>
  );
}

export default TakeExam;