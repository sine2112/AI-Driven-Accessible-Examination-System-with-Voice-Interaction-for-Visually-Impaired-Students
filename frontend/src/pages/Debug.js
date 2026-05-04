import React, { useState, useEffect } from 'react';

function Debug() {
  const [voices, setVoices] = useState([]);
  const [testText, setTestText] = useState('Hello, this is a test. Can you hear me?');
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    const synth = window.speechSynthesis;
    
    const updateVoices = () => {
      const availableVoices = synth.getVoices();
      console.log('=== AVAILABLE VOICES ===');
      availableVoices.forEach((voice, idx) => {
        console.log(`${idx}: ${voice.name} (${voice.lang}) - Default: ${voice.default}`);
      });
      setVoices(availableVoices);
    };

    synth.onvoiceschanged = updateVoices;
    updateVoices();
  }, []);

  const testSpeak = (voiceIdx) => {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(testText);
    if (voices.length > 0 && voiceIdx !== undefined) {
      utterance.voice = voices[voiceIdx];
    }
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = (e) => {
      console.error('Error:', e.error);
      setIsSpeaking(false);
    };

    console.log('Testing voice:', voices[voiceIdx]?.name || 'Default');
    synth.speak(utterance);
  };

  return (
    <div style={{ maxWidth: '800px', margin: '50px auto', padding: '20px' }}>
      <h1>🔧 Text-to-Speech Debug Page</h1>

      <div style={{ backgroundColor: '#f0f0f0', padding: '20px', borderRadius: '10px', marginBottom: '20px' }}>
        <h2>Browser Information:</h2>
        <p><strong>User Agent:</strong> {navigator.userAgent}</p>
        <p><strong>TTS Support:</strong> {typeof window.speechSynthesis !== 'undefined' ? '✅ Yes' : '❌ No'}</p>
        <p><strong>Available Voices:</strong> {voices.length}</p>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h2>Test Text:</h2>
        <textarea
          value={testText}
          onChange={(e) => setTestText(e.target.value)}
          style={{
            width: '100%',
            minHeight: '80px',
            padding: '10px',
            fontSize: '16px',
            border: '2px solid #333',
            borderRadius: '5px',
          }}
        />
      </div>

      <div>
        <h2>Available Voices ({voices.length}):</h2>
        {voices.length === 0 ? (
          <p style={{ color: '#dc3545', fontWeight: 'bold' }}>
            ⚠️ No voices available. This is a common issue on Linux. See solutions below.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '10px' }}>
            {voices.map((voice, idx) => (
              <div
                key={idx}
                style={{
                  padding: '15px',
                  backgroundColor: '#e3f2fd',
                  borderRadius: '5px',
                  border: '1px solid #1976d2',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{voice.name}</strong>
                    <br />
                    <small>
                      Lang: {voice.lang} | Default: {voice.default ? 'Yes' : 'No'} | Local: {voice.localService ? 'Yes' : 'No'}
                    </small>
                  </div>
                  <button
                    onClick={() => testSpeak(idx)}
                    disabled={isSpeaking}
                    style={{
                      padding: '10px 20px',
                      backgroundColor: '#28a745',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                    }}
                  >
                    🔊 Test
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ marginTop: '30px', padding: '20px', backgroundColor: '#fff3cd', borderRadius: '10px' }}>
        <h2>🐧 Linux Solutions:</h2>
        <ol style={{ fontSize: '16px', lineHeight: '1.8' }}>
          <li>
            <strong>Install Speech Dispatcher (Ubuntu/Debian):</strong>
            <pre style={{ backgroundColor: '#333', color: '#0f0', padding: '10px', borderRadius: '5px', overflow: 'auto' }}>
{`sudo apt-get update
sudo apt-get install speech-dispatcher espeak`}
            </pre>
          </li>
          <li>
            <strong>Install Festival (Alternative):</strong>
            <pre style={{ backgroundColor: '#333', color: '#0f0', padding: '10px', borderRadius: '5px', overflow: 'auto' }}>
{`sudo apt-get install festival festival-dev`}
            </pre>
          </li>
          <li>
            <strong>Start Speech Dispatcher Service:</strong>
            <pre style={{ backgroundColor: '#333', color: '#0f0', padding: '10px', borderRadius: '5px', overflow: 'auto' }}>
{`speech-dispatcher
# or
sudo systemctl start speech-dispatcher`}
            </pre>
          </li>
          <li>
            <strong>Check if voices are working:</strong>
            <pre style={{ backgroundColor: '#333', color: '#0f0', padding: '10px', borderRadius: '5px', overflow: 'auto' }}>
{`espeak "Hello, can you hear me?"`}
            </pre>
          </li>
          <li>
            <strong>For Chrome/Chromium:</strong> Make sure speech-dispatcher is installed and running
          </li>
          <li>
            <strong>For Firefox:</strong> Go to about:config and search for "speech". Make sure TTS is enabled.
          </li>
          <li>
            <strong>Restart your browser</strong> after installing speech packages
          </li>
        </ol>
      </div>
    </div>
  );
}

export default Debug;
