import React, { useState, useRef } from 'react';
import TextToSpeech from './TextToSpeech';
import AudioRecorder from './AudioRecorder';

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

  const buildQuestionText = () => {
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
    text += 'Say repeat to hear the question again. Say next to go to the next question. Say submit to finish the exam.';

    return text;
  };

  return (
    <div
      style={{
        padding: '25px',
        border: '3px solid #7b1fa2',
        borderRadius: '10px',
        backgroundColor: '#f3e5f5',
      }}
    >
      {/* Header */}
      <div
        style={{
          backgroundColor: '#7b1fa2',
          color: '#fff',
          padding: '15px',
          borderRadius: '8px',
          marginBottom: '15px',
          textAlign: 'center',
        }}
      >
        <h2 style={{ margin: '0 0 5px' }}>
          ♿ Voice-Based Exam Interface
        </h2>
        <p style={{ margin: 0 }}>
          Question {questionIndex + 1} of {totalQuestions}
        </p>
      </div>

      {/* Question Text Display */}
      <div
        style={{
          padding: '15px',
          backgroundColor: '#fff',
          borderRadius: '8px',
          marginBottom: '15px',
          border: '2px solid #7b1fa2',
        }}
      >
        <h3 style={{ fontSize: '24px', marginBottom: '10px', color: '#4a148c' }}>
          Question {questionIndex + 1}
        </h3>
        <p style={{ fontSize: '20px', lineHeight: '1.8' }}>
          {question.questionText}
        </p>

        {/* Multiple Choice Options Display */}
        {question.questionType === 'multiple-choice' && question.options && (
          <div style={{ marginTop: '15px' }}>
            <p style={{ fontWeight: 'bold', fontSize: '18px' }}>Options:</p>
            {question.options.map((option, idx) => (
              <p
                key={idx}
                style={{
                  fontSize: '18px',
                  padding: '8px',
                  backgroundColor:
                    answer === option ? '#d4edda' : '#f5f5f5',
                  borderRadius: '5px',
                  marginBottom: '8px',
                }}
              >
                <strong>{String.fromCharCode(65 + idx)}.</strong> {option}
              </p>
            ))}
          </div>
        )}

        {/* True/False Display */}
        {question.questionType === 'true-false' && (
          <div style={{ marginTop: '15px' }}>
            <p style={{ fontWeight: 'bold', fontSize: '18px' }}>Options:</p>
            <p style={{ fontSize: '18px', padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '5px', marginBottom: '8px' }}>
              <strong>A.</strong> True
            </p>
            <p style={{ fontSize: '18px', padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '5px' }}>
              <strong>B.</strong> False
            </p>
          </div>
        )}
      </div>

      {/* Read Aloud Section */}
      <div style={{ marginBottom: '15px' }}>
        <TextToSpeech
          text={buildQuestionText()}
          label={`question ${questionIndex + 1}`}
        />
      </div>

      {/* Answer Section */}
      <div style={{ marginBottom: '15px' }}>
        {question.questionType === 'short-answer' ? (
          <AudioRecorder
            onTranscribed={(text) => onAnswerChange(text)}
          />
        ) : (
          <div
            style={{
              padding: '15px',
              backgroundColor: '#e8f5e9',
              borderRadius: '8px',
              border: '2px solid #4caf50',
            }}
          >
            <p style={{ fontWeight: 'bold', fontSize: '18px', marginTop: 0 }}>
              Your Answer:
            </p>
            <p style={{ fontSize: '18px', margin: '10px 0 0' }}>
              {answer ? (
                <span style={{ backgroundColor: '#fff9c4', padding: '8px', borderRadius: '5px' }}>
                  {answer}
                </span>
              ) : (
                <span style={{ color: '#999', fontStyle: 'italic' }}>
                  No answer recorded yet
                </span>
              )}
            </p>
          </div>
        )}
      </div>

      {/* Voice Commands Help */}
      <div
        style={{
          padding: '15px',
          backgroundColor: '#fff3e0',
          borderRadius: '8px',
          border: '2px solid #ff9800',
          marginBottom: '15px',
        }}
      >
        <button
          onClick={() => setHelpVisible(!helpVisible)}
          style={{
            padding: '10px 15px',
            backgroundColor: '#ff9800',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            fontWeight: 'bold',
            cursor: 'pointer',
            width: '100%',
            textAlign: 'left',
          }}
        >
          {helpVisible ? '▼' : '▶'} Voice Commands Help
        </button>

        {helpVisible && (
          <div style={{ marginTop: '10px' }}>
            <p style={{ fontWeight: 'bold' }}>Available voice commands:</p>
            <ul style={{ fontSize: '16px' }}>
              <li><strong>"Repeat"</strong> - Hear the question again</li>
              <li><strong>"Next"</strong> - Go to the next question</li>
              <li><strong>"Previous"</strong> - Go back to the previous question</li>
              <li><strong>"Submit"</strong> - Submit the exam</li>
              <li><strong>"Help"</strong> - Hear this help message</li>
            </ul>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          onClick={onPrevious}
          disabled={!canGoPrevious}
          style={{
            padding: '12px 24px',
            backgroundColor: !canGoPrevious ? '#ccc' : '#6c757d',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            fontWeight: 'bold',
            cursor: !canGoPrevious ? 'not-allowed' : 'pointer',
            fontSize: '16px',
          }}
        >
          ← Previous
        </button>

        <button
          onClick={onRepeat}
          style={{
            padding: '12px 24px',
            backgroundColor: '#2196f3',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            fontWeight: 'bold',
            cursor: 'pointer',
            fontSize: '16px',
          }}
        >
          🔄 Repeat Question
        </button>

        <button
          onClick={onNext}
          disabled={!canGoNext}
          style={{
            padding: '12px 24px',
            backgroundColor: !canGoNext ? '#ccc' : '#2196f3',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            fontWeight: 'bold',
            cursor: !canGoNext ? 'not-allowed' : 'pointer',
            fontSize: '16px',
          }}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

export default VoiceExamInterface;