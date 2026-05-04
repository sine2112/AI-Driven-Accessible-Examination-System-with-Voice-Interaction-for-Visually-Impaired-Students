import React, { useState, useRef } from 'react';

const API_URL = 'http://localhost:5000/api';

function TextToSpeech({ text, label = 'text' }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const audioRef = useRef(null);

  const speak = async () => {
    if (!text || text.trim() === '') {
      setError('No text to read');
      return;
    }

    setError('');
    setLoading(true);

    try {
      // Stop any currently playing audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      const encodedText = encodeURIComponent(text);

      // Backend TTS endpoint
      const url = `${API_URL}/tts/speak?text=${encodedText}&lang=en`;

      const audio = new Audio(url);
      audioRef.current = audio;
      audio.volume = 1.0;

      audio.oncanplaythrough = () => {
        setLoading(false);
      };

      audio.onplay = () => {
        setIsSpeaking(true);
        setLoading(false);
      };

      audio.onended = () => {
        setIsSpeaking(false);
        setLoading(false);
      };

      audio.onerror = (e) => {
        console.error("Audio Playback Error:", e);
        setError('Failed to play audio. Make sure your backend server is running.');
        setIsSpeaking(false);
        setLoading(false);
      };

      await audio.play();
    } catch (err) {
      console.error("TTS Error:", err);
      setError('Audio playback failed: ' + err.message);
      setIsSpeaking(false);
      setLoading(false);
    }
  };

  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsSpeaking(false);
    setLoading(false);
  };

  return (
    <div
      style={{
        marginTop: '15px',
        padding: '15px',
        border: '3px solid #1976d2',
        borderRadius: '8px',
        backgroundColor: '#e3f2fd',
      }}
    >
      {error && (
        <div
          style={{
            marginBottom: '10px',
            padding: '10px',
            backgroundColor: '#ffebee',
            color: '#c62828',
            borderRadius: '5px',
            fontWeight: 'bold',
          }}
        >
          ❌ {error}
        </div>
      )}

      {/* ✅ UPDATED BUTTON WITH ID */}
      <button
        id="read-aloud-button"
        onClick={isSpeaking ? stop : speak}
        disabled={loading}
        style={{
          padding: '14px 28px',
          backgroundColor: loading ? '#999' : (isSpeaking ? '#dc3545' : '#28a745'),
          color: '#fff',
          border: 'none',
          borderRadius: '5px',
          fontWeight: 'bold',
          cursor: loading ? 'wait' : 'pointer',
          fontSize: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        {loading
          ? '⏳ Loading Audio...'
          : (isSpeaking ? '⏹ Stop Reading' : '🔊 Read Question Aloud')}
      </button>

      {isSpeaking && (
        <p
          style={{
            marginTop: '10px',
            color: '#28a745',
            fontWeight: 'bold',
            animation: 'pulse 1.5s infinite'
          }}
        >
          🔊 Reading aloud...
        </p>
      )}

      <style>{`
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.6; }
          100% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export default TextToSpeech;