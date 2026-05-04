import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function StudentDashboard() {
  const navigate = useNavigate();

  // Immediately redirect students to their exam list
  useEffect(() => {
    navigate('/my-exams', { replace: true });
  }, [navigate]);

  return (
    <div style={{
      display: 'flex', justifyContent: 'center',
      alignItems: 'center', minHeight: '100vh',
      fontSize: '18px', color: '#1a237e',
    }}>
      ⏳ Redirecting to your exams...
    </div>
  );
}

export default StudentDashboard;
