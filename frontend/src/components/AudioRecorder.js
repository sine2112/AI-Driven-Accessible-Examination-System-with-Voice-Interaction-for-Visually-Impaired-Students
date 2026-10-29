import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function AudioRecorder({ onTranscribed, micRef }) {
  const { getToken }       = useAuth();
  const [isRecording,     setIsRecording]     = useState(false);
  const [isTranscribing,  setIsTranscribing]  = useState(false);
  const [error,           setError]           = useState('');
  const [success,         setSuccess]         = useState('');
  const [transcript,      setTranscript]      = useState('');
  const [audioBlob,       setAudioBlob]       = useState(null);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef   = useRef([]);
  const streamRef        = useRef(null);

  // ── Expose toggle function to parent via micRef ───────────────────────────
  useEffect(() => {
    if (micRef) {
      micRef.current = () => {
        if (isRecording) stopRecording();
        else startRecording();
      };
    }
  }, [isRecording, micRef]);

  const startRecording = async () => {
    try {
      setError('');
      setSuccess('');
      audioChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setSuccess('✅ Recording saved. Click "Send to Whisper" to transcribe.');
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      setSuccess('🔴 Recording... Speak clearly, then press Stop.');
    } catch (err) {
      setError('❌ Microphone error: ' + err.message);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      setIsRecording(false);
    }
  };

  const transcribeAudio = async () => {
    if (!audioBlob) {
      setError('No audio recorded. Please record first.');
      return;
    }
    setIsTranscribing(true);
    setError('');
    setSuccess('');
    try {
      const token    = await getToken();
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');

      const response = await axios.post(
        `${API_URL}/whisper/transcribe`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}`,
          },
          timeout: 120000,
        }
      );

      const text = response.data.text;
      setTranscript(text);
      setSuccess(`✅ Transcribed successfully!`);
      if (onTranscribed) onTranscribed(text);
    } catch (err) {
      setError('❌ ' + (err.response?.data?.error || err.message));
    } finally {
      setIsTranscribing(false);
    }
  };

  const clearAll = () => {
    setAudioBlob(null);
    setTranscript('');
    setError('');
    setSuccess('');
    audioChunksRef.current = [];
  };

  return (
    <div style={{ marginTop: '20px', padding: '20px',
                  backgroundColor: '#f3e5f5', border: '3px solid #7b1fa2',
                  borderRadius: '10px' }}>
      <h4 style={{ marginTop: 0, color: '#4a148c', fontSize: '18px' }}>
        🎤 Voice Answer Recording (Whisper AI)
        {' '}<span style={{ fontSize: '13px', fontWeight: 'normal',
                            color: '#7b1fa2' }}>(Press M to toggle)</span>
      </h4>

      {error && (
        <div style={{ padding: '10px', backgroundColor: '#ffebee',
                      color: '#c62828', borderRadius: '6px',
                      marginBottom: '12px', fontWeight: 'bold' }}>
          {error}
        </div>
      )}
      {success && (
        <div style={{ padding: '10px', backgroundColor: '#e8f5e9',
                      color: '#2e7d32', borderRadius: '6px',
                      marginBottom: '12px', fontWeight: 'bold' }}>
          {success}
        </div>
      )}
      {isTranscribing && (
        <div style={{ padding: '10px', backgroundColor: '#e3f2fd',
                      color: '#1565c0', borderRadius: '6px',
                      marginBottom: '12px', fontWeight: 'bold' }}>
          ⏳ Transcribing with Whisper AI... Please wait (30-60 seconds)
        </div>
      )}

      {/* Buttons */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap',
                    marginBottom: '15px' }}>
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isTranscribing}
          style={{
            padding: '12px 24px',
            backgroundColor: isRecording ? '#d32f2f' : '#7b1fa2',
            color: '#fff', border: 'none', borderRadius: '8px',
            fontWeight: 'bold', fontSize: '15px',
            cursor: isTranscribing ? 'not-allowed' : 'pointer',
          }}
        >
          {isRecording ? '⏹ Stop Recording' : '🎤 Start Recording'}
        </button>

        {audioBlob && !isRecording && (
          <button
            onClick={transcribeAudio}
            disabled={isTranscribing}
            style={{
              padding: '12px 24px',
              backgroundColor: isTranscribing ? '#bdbdbd' : '#1976d2',
              color: '#fff', border: 'none', borderRadius: '8px',
              fontWeight: 'bold', fontSize: '15px',
              cursor: isTranscribing ? 'not-allowed' : 'pointer',
            }}
          >
            {isTranscribing ? '⏳ Processing...' : '🚀 Send to Whisper'}
          </button>
        )}

        {(audioBlob || transcript) && (
          <button
            onClick={clearAll}
            disabled={isTranscribing || isRecording}
            style={{ padding: '12px 20px', backgroundColor: '#757575',
                     color: '#fff', border: 'none', borderRadius: '8px',
                     fontWeight: 'bold', fontSize: '15px', cursor: 'pointer' }}
          >
            🗑 Clear
          </button>
        )}
      </div>

      {/* Transcript area */}
      <label style={{ fontWeight: 'bold', display: 'block',
                      marginBottom: '8px', fontSize: '15px', color: '#4a148c' }}>
        Transcribed Answer (you can edit):
      </label>
      <textarea
        value={transcript}
        onChange={(e) => {
          setTranscript(e.target.value);
          if (onTranscribed) onTranscribed(e.target.value);
        }}
        placeholder="Your transcribed answer will appear here. You can also type directly."
        style={{ width: '100%', minHeight: '110px', padding: '12px',
                 fontSize: '16px', border: '2px solid #7b1fa2',
                 borderRadius: '6px', resize: 'vertical',
                 fontFamily: 'inherit' }}
      />
    </div>
  );
}

export default AudioRecorder;
