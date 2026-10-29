import React from 'react';
import { useNavigate } from 'react-router-dom';

function WelcomePage() {
  const navigate = useNavigate();

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(-45deg,#1a237e,#283593,#1565c0,#4a148c)',
      backgroundSize: '400% 400%',
      animation: 'gradientShift 8s ease infinite',
      display: 'flex', alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Segoe UI', Arial, sans-serif",
      position: 'relative', overflow: 'hidden',
    }}>

      {/* Floating background icons */}
      <div style={{
        position: 'absolute', top: 0, left: 0,
        right: 0, bottom: 0, pointerEvents: 'none', zIndex: 1,
      }}>
        {['📚','✏️','🎓','📝','🔊','♿','🎤','⭐'].map((icon, i) => (
          <span key={i} style={{
            position: 'absolute',
            left:  `${8 + i * 12}%`,
            top:   `${10 + (i % 4) * 20}%`,
            fontSize: `${20 + (i % 3) * 12}px`,
            opacity: 0.25,
            animation: `float ${3 + i * 0.4}s ease-in-out infinite`,
            animationDelay: `${i * 0.5}s`,
          }}>
            {icon}
          </span>
        ))}
      </div>

      {/* Main card */}
      <div style={{
        position: 'relative', zIndex: 10,
        textAlign: 'center', maxWidth: '1100px',
        padding: '50px 25px', animation: 'fadeInUp 1s ease',
        width: '100%',
      }}>

        {/* ── Dilla University Logo ── */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginBottom: '25px',
          animation: 'fadeInUp 0.8s ease',
        }}>
          <div style={{
            width: '120px',
            height: '120px',
            borderRadius: '50%',
            border: '4px solid #FFD700',
            boxShadow: '0 0 25px rgba(255,215,0,0.7), 0 0 50px rgba(255,215,0,0.3)',
            overflow: 'hidden',
            backgroundColor: '#fff',
            marginBottom: '12px',
          }}>
            <img
              src="/logo.png"
              alt="Dilla University Logo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          </div>
          <span style={{
            color: '#FFD700',
            fontSize: '22px',
            fontWeight: 'bold',
            letterSpacing: '2px',
            textShadow: '2px 2px 8px rgba(0,0,0,0.5)',
          }}>
            🎓 Dilla University
          </span>
        </div>

        {/* Title */}
        <h1 style={{
          fontSize: 'clamp(32px, 6vw, 58px)',
          fontWeight: '900', color: '#fff',
          margin: '0 0 12px',
          textShadow: '2px 2px 10px rgba(0,0,0,0.4)',
          letterSpacing: '1px',
        }}>
          Accessible Exam System
        </h1>

        <p style={{
          fontSize: 'clamp(16px, 3vw, 22px)',
          color: '#e3f2fd', marginBottom: '45px',
          fontStyle: 'italic',
        }}>
          Empowering Every Student to Succeed
        </p>

        {/* Feature Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '18px', marginBottom: '50px',
        }}>
          {[
            {
              icon: '🔊', title: 'Voice-Based Exams',
              desc: 'Questions read aloud with AI voice technology',
              color: '#4CAF50',
            },
            {
              icon: '🎤', title: 'Voice Answers',
              desc: 'Record answers using Whisper AI transcription',
              color: '#2196F3',
            },
            {
              icon: '⌨️', title: 'Keyboard Navigation',
              desc: 'Full keyboard control for visually impaired students',
              color: '#9C27B0',
            },
            {
              icon: '📊', title: 'Instant Results',
              desc: 'Auto-graded with detailed performance feedback',
              color: '#FF9800',
            },
          ].map((f, i) => (
            <div key={i} style={{
              backgroundColor: 'rgba(255,255,255,0.12)',
              backdropFilter: 'blur(10px)',
              borderRadius: '14px', padding: '28px 20px',
              color: '#fff',
              borderTop: `4px solid ${f.color}`,
              animation: `fadeInUp 0.8s ease ${i * 0.15}s both`,
            }}>
              <div style={{ fontSize: '40px', marginBottom: '10px' }}>
                {f.icon}
              </div>
              <h3 style={{
                margin: '0 0 8px', fontSize: '17px',
                color: f.color, fontWeight: 'bold',
              }}>
                {f.title}
              </h3>
              <p style={{
                margin: 0, fontSize: '13px',
                color: '#e3f2fd', lineHeight: '1.5',
              }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div style={{
          display: 'flex', gap: '20px',
          justifyContent: 'center', flexWrap: 'wrap',
          marginBottom: '35px',
        }}>
          <button
            onClick={() => navigate('/login')}
            style={{
              padding: '18px 55px', fontSize: '20px',
              fontWeight: 'bold', backgroundColor: '#fff',
              color: '#1a237e', border: 'none',
              borderRadius: '50px', cursor: 'pointer',
              boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
              transition: 'all 0.3s ease', letterSpacing: '0.5px',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.35)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.25)';
            }}
          >
            🔐 Login to Your Account
          </button>

          <button
            onClick={() => navigate('/register')}
            style={{
              padding: '18px 55px', fontSize: '20px',
              fontWeight: 'bold', backgroundColor: 'transparent',
              color: '#fff', border: '3px solid #fff',
              borderRadius: '50px', cursor: 'pointer',
              transition: 'all 0.3s ease', letterSpacing: '0.5px',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.15)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            📝 Create New Account
          </button>
        </div>

        {/* Accessibility note */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '12px',
          backgroundColor: 'rgba(255,255,255,0.12)',
          borderRadius: '10px', padding: '14px 24px',
          color: '#e3f2fd', marginBottom: '20px', maxWidth: '600px',
        }}>
          <span style={{ fontSize: '24px' }}>♿</span>
          <p style={{ margin: 0, fontSize: '14px', textAlign: 'left' }}>
            This system is fully accessible for visually impaired students.
            Screen reader compatible and fully keyboard navigable.
          </p>
        </div>

        <p style={{
          color: 'rgba(255,255,255,0.5)',
          fontSize: '13px', marginTop: '10px',
        }}>
          © 2025 Dilla University | Accessible Exam System | Designed for All Students
        </p>
      </div>

      <style>{`
        @keyframes gradientShift {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes float {
          0%,100% { transform: translateY(0px); }
          50%      { transform: translateY(-18px); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(25px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%,100% { transform: scale(1); }
          50%      { transform: scale(1.08); }
        }
      `}</style>
    </div>
  );
}

export default WelcomePage;
