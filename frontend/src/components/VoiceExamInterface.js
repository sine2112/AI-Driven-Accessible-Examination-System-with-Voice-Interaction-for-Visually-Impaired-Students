import React, { useState, useEffect, useRef, useCallback } from 'react';
import TextToSpeech from './TextToSpeech';
import AudioRecorder from './AudioRecorder';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// ── Frontend audio cache ──────────────────────────────────────────────────
const audioCache = new Map();

function VoiceExamInterface({
  question,
  questionIndex,
  totalQuestions,
  answer,
  onAnswerChange,
  onRepeat,
  onNext,
  onPrevious,
  canGoNext,
  canGoPrevious,
  marks,
}) {
  const [helpVisible, setHelpVisible] = useState(false);
  const [isSpeaking,  setIsSpeaking]  = useState(false);
  const [isLoading,   setIsLoading]   = useState(false);

  const audioRef = useRef(null);
  const abortRef = useRef(null);
  const blobUrl  = useRef(null);

  // ── Build question text ───────────────────────────────────────────────
  const buildQuestionText = useCallback(() => {
    let text = `Question ${questionIndex + 1} of ${totalQuestions}. `;
    text += question.questionText + '. ';

    if (question.questionType === 'multiple-choice' && question.options) {
      text += 'Your choices are: ';
      question.options.forEach((option, idx) => {
        text += `${String.fromCharCode(65 + idx)}. ${option}. `;
      });
    }

    if (question.questionType === 'true-false') {
      text += 'Your choices are: True or False. ';
    }

    text += `This question is worth ${marks} marks. `;
    text += 'Say repeat to hear the question again. ';
    text += 'Say next to go to the next question. ';
    text += 'Say submit to finish the exam.';

    return text;
  }, [question, questionIndex, totalQuestions, marks]);

  // ── Stop audio ────────────────────────────────────────────────────────
  const stopAudio = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (blobUrl.current) {
      URL.revokeObjectURL(blobUrl.current);
      blobUrl.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsLoading(false);
  }, []);

  // ── Female browser fallback voice ─────────────────────────────────────
  const browserFemaleSpeak = useCallback((textToSpeak) => {
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    const voices    = window.speechSynthesis.getVoices();

    // ── Female voices ONLY ────────────────────────────────────────────
    const femaleNames = [
      'Google US English',
      'Google UK English Female',
      'Microsoft Aria Online (Natural)',
      'Microsoft Zira',
      'Samantha',
      'Karen',
      'Moira',
      'Tessa',
      'Fiona',
      'Veena',
    ];

    let femaleVoice = null;
    for (const name of femaleNames) {
      femaleVoice = voices.find(
        v => v.name === name || v.name.includes(name)
      );
      if (femaleVoice) break;
    }

    // Avoid male voices
    if (!femaleVoice) {
      const maleNames = ['David', 'Mark', 'Daniel', 'Alex', 'Fred', 'Tom'];
      femaleVoice = voices.find(
        v => v.lang.startsWith('en') &&
             !maleNames.some(m => v.name.includes(m))
      );
    }

    if (!femaleVoice) {
      femaleVoice = voices.find(v => v.lang.startsWith('en'));
    }

    if (femaleVoice) {
      utterance.voice = femaleVoice;
      console.log(`🎙️ Female voice: ${femaleVoice.name}`);
    }

    utterance.lang   = 'en-US';
    utterance.rate   = 0.95;
    utterance.pitch  = 1.1;
    utterance.volume = 1.0;

    utterance.onstart = () => { setIsSpeaking(true);  setIsLoading(false); };
    utterance.onend   = () => { setIsSpeaking(false); };
    utterance.onerror = () => { setIsSpeaking(false); };

    window.speechSynthesis.speak(utterance);
  }, []);

  // ── Read question using gTTS backend ──────────────────────────────────
  const readQuestion = useCallback(async () => {
    const text     = buildQuestionText();
    const cacheKey = text;

    stopAudio();
    setIsLoading(true);

    try {
      let audioBlob;

      // ── Check cache ───────────────────────────────────────────────
      if (audioCache.has(cacheKey)) {
        console.log('⚡ Cache hit!');
        audioBlob = audioCache.get(cacheKey);
      } else {
        const controller = new AbortController();
        abortRef.current = controller;

        const encodedText = encodeURIComponent(text);
        const url = `${API_URL}/tts/speak?text=${encodedText}`;

        const response = await fetch(url, {
          signal: controller.signal,
        });

        // Backend says use browser voice
        if (response.status === 503) {
          console.warn('⚠️ Backend unavailable - using female browser voice');
          setIsLoading(false);
          browserFemaleSpeak(text);
          return;
        }

        if (!response.ok) throw new Error(`Server: ${response.status}`);

        audioBlob = await response.blob();

        // Save to cache
        if (audioCache.size >= 50) {
          const firstKey = audioCache.keys().next().value;
          audioCache.delete(firstKey);
        }
        audioCache.set(cacheKey, audioBlob);
      }

      // ── Play gTTS audio ───────────────────────────────────────────
      const objUrl     = URL.createObjectURL(audioBlob);
      blobUrl.current  = objUrl;
      const audio      = new Audio(objUrl);
      audioRef.current = audio;
      audio.volume     = 1.0;

      audio.onplay  = () => { setIsSpeaking(true);  setIsLoading(false); };
      audio.onended = () => {
        setIsSpeaking(false);
        setIsLoading(false);
        URL.revokeObjectURL(objUrl);
        blobUrl.current = null;
      };
      audio.onerror = () => {
        URL.revokeObjectURL(objUrl);
        blobUrl.current = null;
        setIsLoading(false);
        browserFemaleSpeak(text);
      };

      await audio.play();

    } catch (err) {
      if (err.name === 'AbortError') {
        setIsLoading(false);
        return;
      }
      console.warn('⚠️ Backend failed - female browser voice:', err.message);
      setIsLoading(false);
      browserFemaleSpeak(text);
    }
  }, [buildQuestionText, stopAudio, browserFemaleSpeak]);

  // ── Auto read when question changes ──────────────────────────────────
  useEffect(() => {
    stopAudio();
    const timer = setTimeout(() => readQuestion(), 400);
    return () => {
      clearTimeout(timer);
      stopAudio();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionIndex]);

  // ── Cleanup on unmount ────────────────────────────────────────────────
  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  // ── Handlers ──────────────────────────────────────────────────────────
  const handleRepeat = useCallback(() => {
    stopAudio();
    setTimeout(() => readQuestion(), 150);
    if (onRepeat) onRepeat();
  }, [stopAudio, readQuestion, onRepeat]);

  const handleNext = useCallback(() => {
    stopAudio();
    if (onNext) onNext();
  }, [stopAudio, onNext]);

  const handlePrevious = useCallback(() => {
    stopAudio();
    if (onPrevious) onPrevious();
  }, [stopAudio, onPrevious]);

  return (
    <div style={{
      padding: '25px',
      border: '3px solid #7b1fa2',
      borderRadius: '12px',
      backgroundColor: '#f3e5f5',
    }}>

      {/* ── Header ── */}
      <div style={{
        backgroundColor: '#7b1fa2',
        color: '#fff', padding: '15px',
        borderRadius: '10px', marginBottom: '18px',
        textAlign: 'center',
      }}>
        <h2 style={{ margin: '0 0 5px', fontSize: '22px' }}>
          ♿ Voice-Based Exam Interface
        </h2>
        <p style={{ margin: 0, fontSize: '16px', opacity: 0.9 }}>
          Question {questionIndex + 1} of {totalQuestions}
        </p>

        {isLoading && (
          <div style={{
            marginTop: '8px', display: 'flex',
            justifyContent: 'center', alignItems: 'center', gap: '8px',
          }}>
            <SmallSpinner />
            <span style={{ fontSize: '13px', opacity: 0.9 }}>
              Loading audio...
            </span>
          </div>
        )}

        {isSpeaking && !isLoading && (
          <div style={{
            marginTop: '8px', display: 'flex',
            justifyContent: 'center', alignItems: 'center', gap: '8px',
          }}>
            <MiniWave />
            <span style={{ fontSize: '13px', opacity: 0.9 }}>
              🔊 Reading question...
            </span>
          </div>
        )}
      </div>

      {/* ── Question Text ── */}
      <div style={{
        padding: '18px', backgroundColor: '#fff',
        borderRadius: '10px', marginBottom: '18px',
        border: '2px solid #7b1fa2',
      }}>
        <h3 style={{
          fontSize: '22px', color: '#4a148c',
          margin: '0 0 12px',
        }}>
          Question {questionIndex + 1}
        </h3>
        <p style={{ fontSize: '20px', lineHeight: '1.8', margin: 0 }}>
          {question.questionText}
        </p>

        {/* Multiple Choice */}
        {question.questionType === 'multiple-choice' && question.options && (
          <div style={{ marginTop: '15px' }}>
            <p style={{
              fontWeight: 'bold', fontSize: '17px', margin: '0 0 10px',
            }}>
              Options:
            </p>
            {question.options.map((option, idx) => (
              <div key={idx} style={{
                fontSize: '18px', padding: '10px 14px',
                backgroundColor: answer === option ? '#d4edda' : '#f5f5f5',
                borderRadius: '8px', marginBottom: '8px',
                border: answer === option
                  ? '2px solid #28a745'
                  : '2px solid transparent',
                transition: 'all 0.2s',
              }}>
                <strong>{String.fromCharCode(65 + idx)}.</strong> {option}
                {answer === option && (
                  <span style={{
                    marginLeft: '10px',
                    color: '#28a745', fontWeight: 'bold',
                  }}>
                    ✅ Selected
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* True / False */}
        {question.questionType === 'true-false' && (
          <div style={{ marginTop: '15px' }}>
            <p style={{
              fontWeight: 'bold', fontSize: '17px', margin: '0 0 10px',
            }}>
              Options:
            </p>
            {['True', 'False'].map((opt, idx) => (
              <div key={opt} style={{
                fontSize: '18px', padding: '10px 14px',
                backgroundColor: answer === opt ? '#d4edda' : '#f5f5f5',
                borderRadius: '8px', marginBottom: '8px',
                border: answer === opt
                  ? '2px solid #28a745'
                  : '2px solid transparent',
              }}>
                <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                {answer === opt && (
                  <span style={{
                    marginLeft: '10px',
                    color: '#28a745', fontWeight: 'bold',
                  }}>
                    ✅ Selected
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── TTS Controls ── */}
      <div style={{ marginBottom: '18px' }}>
        <TextToSpeech
          text={buildQuestionText()}
          label={`question ${questionIndex + 1}`}
          autoPlay={false}
        />
      </div>

      {/* ── Answer Section ── */}
      <div style={{ marginBottom: '18px' }}>
        {question.questionType === 'short-answer' ? (
          <AudioRecorder
            onTranscribed={(text) => onAnswerChange(text)}
          />
        ) : (
          <div style={{
            padding: '15px', backgroundColor: '#e8f5e9',
            borderRadius: '10px', border: '2px solid #4caf50',
          }}>
            <p style={{
              fontWeight: 'bold', fontSize: '17px', margin: '0 0 10px',
            }}>
              Your Answer:
            </p>
            {answer ? (
              <div style={{
                fontSize: '18px', padding: '10px',
                backgroundColor: '#fff9c4', borderRadius: '8px',
                border: '2px solid #ffc107', fontWeight: 'bold',
              }}>
                ✅ {answer}
              </div>
            ) : (
              <p style={{
                color: '#999', fontStyle: 'italic',
                fontSize: '16px', margin: 0,
              }}>
                No answer recorded yet. Use voice commands to answer.
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── Voice Commands Help ── */}
      <div style={{
        padding: '15px', backgroundColor: '#fff3e0',
        borderRadius: '10px', border: '2px solid #ff9800',
        marginBottom: '18px',
      }}>
        <button
          onClick={() => setHelpVisible(!helpVisible)}
          style={{
            padding: '10px 15px', backgroundColor: '#ff9800',
            color: '#fff', border: 'none', borderRadius: '8px',
            fontWeight: 'bold', cursor: 'pointer',
            width: '100%', textAlign: 'left', fontSize: '15px',
          }}
        >
          {helpVisible ? '▼' : '▶'} 🎙️ Voice Commands Help
        </button>

        {helpVisible && (
          <div style={{ marginTop: '12px' }}>
            <p style={{
              fontWeight: 'bold', fontSize: '15px', margin: '0 0 8px',
            }}>
              Available voice commands:
            </p>
            <ul style={{
              fontSize: '15px', margin: 0, paddingLeft: '20px',
            }}>
              <li style={{ marginBottom: '6px' }}>
                <strong>"Repeat"</strong> — Hear the question again
              </li>
              <li style={{ marginBottom: '6px' }}>
                <strong>"Next"</strong> — Go to the next question
              </li>
              <li style={{ marginBottom: '6px' }}>
                <strong>"Previous"</strong> — Go to the previous question
              </li>
              <li style={{ marginBottom: '6px' }}>
                <strong>"Submit"</strong> — Submit the exam
              </li>
              <li style={{ marginBottom: '6px' }}>
                <strong>"True" / "False"</strong> — Answer true/false
              </li>
              <li>
                <strong>"A", "B", "C", "D"</strong> — Select multiple choice
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* ── Navigation Buttons ── */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button
          onClick={handlePrevious}
          disabled={!canGoPrevious}
          style={{
            padding: '14px 24px',
            backgroundColor: !canGoPrevious ? '#ccc' : '#6c757d',
            color: '#fff', border: 'none', borderRadius: '8px',
            fontWeight: 'bold',
            cursor: !canGoPrevious ? 'not-allowed' : 'pointer',
            fontSize: '16px', transition: 'background-color 0.2s',
          }}
        >
          ← Previous
        </button>

        <button
          onClick={handleRepeat}
          style={{
            padding: '14px 24px', backgroundColor: '#2196f3',
            color: '#fff', border: 'none', borderRadius: '8px',
            fontWeight: 'bold', cursor: 'pointer', fontSize: '16px',
            boxShadow: '0 4px 12px rgba(33,150,243,0.3)',
          }}
        >
          🔄 Repeat Question
        </button>

        <button
          onClick={handleNext}
          disabled={!canGoNext}
          style={{
            padding: '14px 24px',
            backgroundColor: !canGoNext ? '#ccc' : '#2196f3',
            color: '#fff', border: 'none', borderRadius: '8px',
            fontWeight: 'bold',
            cursor: !canGoNext ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            boxShadow: !canGoNext
              ? 'none' : '0 4px 12px rgba(33,150,243,0.3)',
          }}
        >
          Next →
        </button>

        {/* Stop Audio Button */}
        {(isSpeaking || isLoading) && (
          <button
            onClick={stopAudio}
            style={{
              padding: '14px 24px', backgroundColor: '#dc3545',
              color: '#fff', border: 'none', borderRadius: '8px',
              fontWeight: 'bold', cursor: 'pointer', fontSize: '16px',
              boxShadow: '0 4px 12px rgba(220,53,69,0.3)',
            }}
          >
            ⏹ Stop Audio
          </button>
        )}
      </div>

      <style>{`
        @keyframes soundWave {
          0%, 100% { height: 4px;  }
          50%       { height: 16px; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function SmallSpinner() {
  return (
    <span style={{
      display: 'inline-block',
      width: '14px', height: '14px',
      border: '2px solid rgba(255,255,255,0.4)',
      borderTop: '2px solid #fff',
      borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    }} />
  );
}

function MiniWave() {
  return (
    <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
      {[0, 1, 2, 3].map(i => (
        <div key={i} style={{
          width: '3px',
          backgroundColor: 'rgba(255,255,255,0.9)',
          borderRadius: '3px',
          animation: 'soundWave 0.7s ease-in-out infinite',
          animationDelay: `${i * 0.12}s`,
        }} />
      ))}
    </div>
  );
}

export default VoiceExamInterface;