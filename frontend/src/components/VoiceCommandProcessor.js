import React, { useState, useRef, useEffect } from 'react';

function VoiceCommandProcessor({ onCommand, isListening }) {
  const [recognitionActive, setRecognitionActive] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn('Speech Recognition not supported');
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setRecognitionActive(true);
    };

    recognition.onresult = (event) => {
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript.toLowerCase().trim();

        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        }
      }

      if (finalTranscript) {
        // Parse voice commands
        if (finalTranscript.includes('repeat')) {
          onCommand('repeat');
        } else if (finalTranscript.includes('next')) {
          onCommand('next');
        } else if (finalTranscript.includes('previous')) {
          onCommand('previous');
        } else if (finalTranscript.includes('submit')) {
          onCommand('submit');
        } else if (finalTranscript.includes('help')) {
          onCommand('help');
        }
      }
    };

    recognition.onerror = (event) => {
      console.error('Recognition error:', event.error);
    };

    recognition.onend = () => {
      setRecognitionActive(false);
    };

    return () => {
      if (recognition) {
        recognition.stop();
      }
    };
  }, [onCommand]);

  useEffect(() => {
    if (isListening && recognitionRef.current && !recognitionActive) {
      recognitionRef.current.start();
    } else if (!isListening && recognitionRef.current && recognitionActive) {
      recognitionRef.current.stop();
    }
  }, [isListening, recognitionActive]);

  return null;
}

export default VoiceCommandProcessor;