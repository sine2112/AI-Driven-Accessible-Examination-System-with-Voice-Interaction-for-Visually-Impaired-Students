import React, { useState, useRef, useEffect, useCallback } from 'react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// ── Frontend audio cache ──────────────────────────────────────────────────
const audioCache = new Map();

function TextToSpeech({ text, label = 'text', autoPlay = false }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');

  const audioRef = useRef(null);
  const abortRef = useRef(null);
  const blobUrl  = useRef(null);

  // ── Stop everything ───────────────────────────────────────────────────
  const stopAll = useCallback(() => {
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
    setLoading(false);
  }, []);

  // ── Cleanup on unmount ────────────────────────────────────────────────
  useEffect(() => {
    return () => stopAll();
  }, [stopAll]);

  // ── Auto play when text changes ───────────────────────────────────────
  useEffect(() => {
    if (autoPlay && text && text.trim()) {
      const timer = setTimeout(() => speak(), 200);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, autoPlay]);

  // ── Female browser voice fallback ─────────────────────────────────────
  // Only used when backend fails
  const browserFemaleSpeak = useCallback((textToSpeak) => {
    if (!('speechSynthesis' in window)) {
      setError('Speech not supported in this browser.');
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    const voices    = window.speechSynthesis.getVoices();

    // ── Prefer FEMALE voices only ─────────────────────────────────────
    const femaleVoiceNames = [
      'Google US English',
      'Google UK English Female',
      'Microsoft Aria Online (Natural)',
      'Microsoft Zira',
      'Samantha',
      'Karen',
      'Moira',
      'Tessa',
      'Veena',
      'Fiona',
    ];

    let femaleVoice = null;
    for (const name of femaleVoiceNames) {
      femaleVoice = voices.find(
        v => v.name === name || v.name.includes(name)
      );
      if (femaleVoice) break;
    }

    // Fallback: any English voice that is NOT male named
    if (!femaleVoice) {
      const maleNames = ['David', 'Mark', 'Daniel', 'Alex', 'Fred', 'Tom'];
      femaleVoice = voices.find(
        v => v.lang.startsWith('en') &&
             !maleNames.some(m => v.name.includes(m))
      );
    }

    // Last resort: any English voice
    if (!femaleVoice) {
      femaleVoice = voices.find(v => v.lang.startsWith('en'));
    }

    if (femaleVoice) {
      utterance.voice = femaleVoice;
      console.log(`🎙️ Using voice: ${femaleVoice.name}`);
    }

    utterance.lang   = 'en-US';
    utterance.rate   = 0.95;
    utterance.pitch  = 1.1;   // Slightly higher = more female
    utterance.volume = 1.0;

    utterance.onstart = () => { setIsSpeaking(true);  setLoading(false); };
    utterance.onend   = () => { setIsSpeaking(false); };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setError('Speech failed. Please try again.');
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  // ── Main speak function ───────────────────────────────────────────────
  const speak = useCallback(async () => {
    if (!text || text.trim() === '') {
      setError('No text to read');
      return;
    }

    stopAll();
    setError('');
    setLoading(true);

    const cacheKey = text.trim();

    try {
      let audioBlob;

      // ── Check frontend cache - instant! ──────────────────────────────
      if (audioCache.has(cacheKey)) {
        console.log('⚡ Frontend cache hit!');
        audioBlob = audioCache.get(cacheKey);
      } else {
        // ── Fetch from backend gTTS ───────────────────────────────────
        const controller = new AbortController();
        abortRef.current = controller;

        const encodedText = encodeURIComponent(text.trim());
        const url = `${API_URL}/tts/speak?text=${encodedText}`;

        const response = await fetch(url, {
          signal: controller.signal,
        });

        // ── If backend says use browser - use female browser voice ────
        if (response.status === 503) {
          console.warn('⚠️ Backend unavailable - using female browser voice');
          setLoading(false);
          browserFemaleSpeak(text);
          return;
        }

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        audioBlob = await response.blob();

        // ── Save to frontend cache ────────────────────────────────────
        if (audioCache.size >= 50) {
          const firstKey = audioCache.keys().next().value;
          audioCache.delete(firstKey);
        }
        audioCache.set(cacheKey, audioBlob);
      }

      // ── Play the gTTS audio ───────────────────────────────────────────
      const objUrl     = URL.createObjectURL(audioBlob);
      blobUrl.current  = objUrl;
      const audio      = new Audio(objUrl);
      audioRef.current = audio;
      audio.volume     = 1.0;

      audio.onplay  = () => { setIsSpeaking(true);  setLoading(false); };
      audio.onended = () => {
        setIsSpeaking(false);
        setLoading(false);
        URL.revokeObjectURL(objUrl);
        blobUrl.current = null;
      };
      audio.onerror = () => {
        console.warn('⚠️ Audio failed - using female browser voice');
        URL.revokeObjectURL(objUrl);
        blobUrl.current = null;
        setLoading(false);
        browserFemaleSpeak(text);
      };

      await audio.play();

    } catch (err) {
      if (err.name === 'AbortError') {
        setLoading(false);
        return;
      }
      console.warn('⚠️ Backend failed - using female browser voice:', err.message);
      setLoading(false);
      browserFemaleSpeak(text);
    }
  }, [text, stopAll, browserFemaleSpeak]);

  const stop = useCallback(() => {
    stopAll();
  }, [stopAll]);

  return (
    <div style={{
      marginTop: '15px', padding: '18px',
      border: '3px solid #1976d2',
      borderRadius: '10px',
      backgroundColor: '#e3f2fd',
    }}>

      {/* Error */}
      {error && (
        <div style={{
          marginBottom: '12px', padding: '10px',
          backgroundColor: '#ffebee', color: '#c62828',
          borderRadius: '8px', fontWeight: 'bold', fontSize: '14px',
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span>❌ {error}</span>
          <button
            onClick={() => setError('')}
            style={{
              background: 'none', border: 'none',
              cursor: 'pointer', color: '#c62828',
              fontWeight: 'bold', fontSize: '16px',
            }}
          >✕</button>
        </div>
      )}

      {/* Buttons */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>

        {/* Read / Stop Button */}
        <button
          id="read-aloud-button"
          onClick={isSpeaking ? stop : speak}
          disabled={loading}
          style={{
            padding: '14px 28px',
            backgroundColor: loading
              ? '#9e9e9e'
              : isSpeaking
              ? '#dc3545'
              : '#1976d2',
            color: '#fff', border: 'none',
            borderRadius: '8px', fontWeight: 'bold',
            cursor: loading ? 'wait' : 'pointer',
            fontSize: '16px',
            display: 'flex', alignItems: 'center', gap: '8px',
            transition: 'background-color 0.2s',
            boxShadow: loading ? 'none'
              : '0 4px 12px rgba(25,118,210,0.3)',
          }}
        >
          {loading ? (
            <><Spinner /> Loading audio...</>
          ) : isSpeaking ? (
            '⏹ Stop Reading'
          ) : (
            '🔊 Read Question Aloud'
          )}
        </button>

        {/* Replay Button */}
        {!loading && (
          <button
            onClick={speak}
            style={{
              padding: '14px 20px',
              backgroundColor: '#4CAF50',
              color: '#fff', border: 'none',
              borderRadius: '8px', fontWeight: 'bold',
              cursor: 'pointer', fontSize: '16px',
              transition: 'background-color 0.2s',
              boxShadow: '0 4px 12px rgba(76,175,80,0.3)',
            }}
          >
            🔄 Replay
          </button>
        )}
      </div>

      {/* Speaking animation */}
      {isSpeaking && (
        <div style={{
          marginTop: '12px', display: 'flex',
          alignItems: 'center', gap: '10px',
        }}>
          <SoundWave />
          <span style={{
            color: '#1976d2', fontWeight: 'bold', fontSize: '14px',
          }}>
            🔊 Reading aloud...
          </span>
        </div>
      )}

      {loading && (
        <p style={{
          marginTop: '8px', color: '#666',
          fontSize: '13px', margin: '8px 0 0',
        }}>
          ⏳ Preparing audio...
        </p>
      )}

      <style>{`
        @keyframes soundWave {
          0%, 100% { height: 6px;  }
          50%       { height: 22px; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function Spinner() {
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

function SoundWave() {
  return (
    <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
      {[0, 1, 2, 3, 4].map(i => (
        <div key={i} style={{
          width: '4px',
          backgroundColor: '#1976d2',
          borderRadius: '4px',
          animation: 'soundWave 0.7s ease-in-out infinite',
          animationDelay: `${i * 0.12}s`,
        }} />
      ))}
    </div>
  );
}

export default TextToSpeech;