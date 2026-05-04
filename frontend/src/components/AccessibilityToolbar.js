import React, { useState } from 'react';

function AccessibilityToolbar() {
  const [highContrast, setHighContrast] = useState(false);
  const [fontSize, setFontSize] = useState(16);

  const toggleContrast = () => {
    setHighContrast(!highContrast);
    if (!highContrast) {
      document.body.style.backgroundColor = '#000';
      document.body.style.color = '#FFD700';
    } else {
      document.body.style.backgroundColor = '#fff';
      document.body.style.color = '#333';
    }
  };

  const increaseFontSize = () => {
    const newSize = Math.min(fontSize + 2, 32);
    setFontSize(newSize);
    document.body.style.fontSize = `${newSize}px`;
  };

  const decreaseFontSize = () => {
    const newSize = Math.max(fontSize - 2, 12);
    setFontSize(newSize);
    document.body.style.fontSize = `${newSize}px`;
  };

  return (
    <div 
      className="accessibility-toolbar" 
      role="toolbar" 
      aria-label="Accessibility controls"
      style={{
        display: 'flex',
        gap: '10px',
        padding: '10px',
        backgroundColor: '#f0f0f0',
        borderBottom: '2px solid #333',
        flexWrap: 'wrap',
        alignItems: 'center',
      }}
    >
      <span style={{ fontWeight: 'bold', marginRight: '10px' }}>Accessibility:</span>
      
      <button
        onClick={toggleContrast}
        aria-label={highContrast ? 'Disable high contrast' : 'Enable high contrast'}
        style={{
          padding: '8px 16px',
          cursor: 'pointer',
          backgroundColor: highContrast ? '#FFD700' : '#333',
          color: highContrast ? '#000' : '#fff',
          border: '2px solid #333',
          borderRadius: '5px',
          fontWeight: 'bold',
        }}
      >
        {highContrast ? '☀ Normal Mode' : '🌙 High Contrast'}
      </button>

      <button
        onClick={increaseFontSize}
        aria-label="Increase font size"
        style={{
          padding: '8px 16px',
          cursor: 'pointer',
          border: '2px solid #333',
          borderRadius: '5px',
          fontWeight: 'bold',
          fontSize: '18px',
        }}
      >
        A+
      </button>

      <button
        onClick={decreaseFontSize}
        aria-label="Decrease font size"
        style={{
          padding: '8px 16px',
          cursor: 'pointer',
          border: '2px solid #333',
          borderRadius: '5px',
          fontWeight: 'bold',
          fontSize: '14px',
        }}
      >
        A-
      </button>

      <span aria-live="polite" style={{ marginLeft: '10px' }}>
        Font Size: {fontSize}px
      </span>
    </div>
  );
}

export default AccessibilityToolbar;