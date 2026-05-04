import React, { useState, useRef } from 'react';

function SpeechToText({ onResult, placeholder = 'Speak your answer...' }) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Speech recognition is not supported in this browser. Use Google Chrome.');
      return;
    }

    setError('');

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let finalText = '';
      let interimText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript + ' ';
        } else {
          interimText += result[0].transcript;
        }
      }

      if (finalText) {
        const updatedTranscript = (transcript + ' ' + finalText).trim();
        setTranscript(updatedTranscript);
        if (onResult) onResult(updatedTranscript);
      }

      setInterimTranscript(interimText);
    };

    recognition.onerror = (event) => {
      setError(`Speech recognition error: ${event.error}`);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  const clearText = () => {
    setTranscript('');
    setInterimTranscript('');
    if (onResult) onResult('');
  };

  const handleManualChange = (e) => {
    const value = e.target.value;
    setTranscript(value);
    if (onResult) onResult(value);
  };

  return (
    <div
      style={{
        marginTop: '15px',
        padding: '15px',
        backgroundColor: '#f3e5f5',
        border: '2px solid #7b1fa2',
        borderRadius: '8px',
      }}
    >
      <h4 style={{ marginTop: 0, color: '#4a148c' }}>🎤 Voice Answer</h4>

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
          {error}
        </div>
      )}

      {isListening && (
        <div
          style={{
            marginBottom: '10px',
            padding: '10px',
            backgroundColor: '#c8e6c9',
            color: '#2e7d32',
            borderRadius: '5px',
            fontWeight: 'bold',
          }}
        >
          🔴 Recording... Speak now
        </div>
      )}

      {interimTranscript && (
        <div
          style={{
            marginBottom: '10px',
            padding: '8px',
            backgroundColor: '#fff9c4',
            borderRadius: '5px',
            fontStyle: 'italic',
            color: '#555',
          }}
        >
          Hearing: {interimTranscript}
        </div>
      )}

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
        <button
          onClick={isListening ? stopListening : startListening}
          style={{
            padding: '12px 20px',
            backgroundColor: isListening ? '#d32f2f' : '#7b1fa2',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          {isListening ? '⏹ Stop Recording' : '🎤 Start Recording'}
        </button>

        <button
          onClick={clearText}
          style={{
            padding: '12px 20px',
            backgroundColor: '#757575',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          🗑 Clear
        </button>
      </div>

      <textarea
        value={transcript}
        onChange={handleManualChange}
        placeholder={placeholder}
        style={{
          width: '100%',
          minHeight: '120px',
          padding: '12px',
          fontSize: '16px',
          border: '2px solid #7b1fa2',
          borderRadius: '5px',
          resize: 'vertical',
        }}
      />
    </div>
  );
}

export default SpeechToText;