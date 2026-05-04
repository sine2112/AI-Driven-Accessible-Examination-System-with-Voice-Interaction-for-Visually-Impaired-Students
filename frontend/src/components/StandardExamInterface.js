import React from 'react';

function StandardExamInterface({
  question,
  questionIndex,
  totalQuestions,
  answer,
  onAnswerChange,
  onNext,
  onPrevious,
  canGoNext,
  canGoPrevious,
  marks,
}) {
  return (
    <div
      style={{
        padding: '25px',
        border: '3px solid #333',
        borderRadius: '10px',
        backgroundColor: '#f8f9fa',
      }}
    >
      {/* Header */}
      <div
        style={{
          backgroundColor: '#1a237e',
          color: '#fff',
          padding: '15px',
          borderRadius: '8px',
          marginBottom: '15px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span>Standard Exam Mode</span>
        <span>
          Question {questionIndex + 1} / {totalQuestions}
        </span>
      </div>

      {/* Question */}
      <div
        style={{
          padding: '15px',
          backgroundColor: '#fff',
          borderRadius: '8px',
          marginBottom: '15px',
          border: '2px solid #333',
        }}
      >
        <h3 style={{ fontSize: '22px', marginBottom: '10px' }}>
          Question {questionIndex + 1} ({marks} marks)
        </h3>
        <p style={{ fontSize: '18px', lineHeight: '1.8' }}>
          {question.questionText}
        </p>

        {/* Multiple Choice */}
        {question.questionType === 'multiple-choice' && question.options && (
          <div style={{ marginTop: '15px' }}>
            <p style={{ fontWeight: 'bold', fontSize: '16px' }}>Select an option:</p>
            {question.options.map((option, idx) => (
              <label
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px',
                  marginBottom: '8px',
                  backgroundColor: answer === option ? '#d4edda' : '#f5f5f5',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  fontSize: '16px',
                }}
              >
                <input
                  type="radio"
                  name={`question-${question.questionID}`}
                  value={option}
                  checked={answer === option}
                  onChange={() => onAnswerChange(option)}
                  style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                />
                <strong>{String.fromCharCode(65 + idx)}.</strong> {option}
              </label>
            ))}
          </div>
        )}

        {/* True/False */}
        {question.questionType === 'true-false' && (
          <div style={{ marginTop: '15px' }}>
            <p style={{ fontWeight: 'bold', fontSize: '16px' }}>Select True or False:</p>
            {['True', 'False'].map((option) => (
              <label
                key={option}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px',
                  marginBottom: '8px',
                  backgroundColor: answer === option ? '#d4edda' : '#f5f5f5',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  fontSize: '16px',
                }}
              >
                <input
                  type="radio"
                  name={`question-${question.questionID}`}
                  value={option}
                  checked={answer === option}
                  onChange={() => onAnswerChange(option)}
                  style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                />
                {option}
              </label>
            ))}
          </div>
        )}

        {/* Short Answer */}
        {question.questionType === 'short-answer' && (
          <div style={{ marginTop: '15px' }}>
            <label style={{ fontWeight: 'bold', fontSize: '16px', display: 'block', marginBottom: '8px' }}>
              Your Answer:
            </label>
            <textarea
              value={answer || ''}
              onChange={(e) => onAnswerChange(e.target.value)}
              placeholder="Type your answer here..."
              style={{
                width: '100%',
                minHeight: '120px',
                padding: '12px',
                fontSize: '16px',
                border: '2px solid #333',
                borderRadius: '5px',
                resize: 'vertical',
              }}
            />
          </div>
        )}
      </div>

      {/* Navigation */}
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

export default StandardExamInterface;