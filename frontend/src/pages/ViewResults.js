import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function ViewResults() {
  const { examId } = useParams();
  const { getToken, userRole } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResults();
  }, [examId]);

  const fetchResults = async () => {
    try {
      const token = await getToken();
      let response;

      if (examId) {
        response = await axios.get(`${API_URL}/answers/${examId}/results`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        response = await axios.get(`${API_URL}/answers/my-results`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      setResults(response.data);
    } catch (error) {
      console.error('Error fetching results:', error);
    }
    setLoading(false);
  };

  if (loading) return <p style={{ textAlign: 'center', marginTop: '50px' }}>Loading results...</p>;

  return (
    <div style={{ maxWidth: '900px', margin: '30px auto', padding: '20px' }}>
      <h1>{examId ? 'Exam Results' : 'My Results'}</h1>

      {results.length === 0 ? (
        <p>No results available.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }} role="table" aria-label="Exam results">
          <thead>
            <tr style={{ backgroundColor: '#1a237e', color: '#fff' }}>
              {examId && <th style={{ padding: '12px', border: '1px solid #333' }}>Student</th>}
              {!examId && <th style={{ padding: '12px', border: '1px solid #333' }}>Exam</th>}
              <th style={{ padding: '12px', border: '1px solid #333' }}>Score</th>
              <th style={{ padding: '12px', border: '1px solid #333' }}>Total</th>
              <th style={{ padding: '12px', border: '1px solid #333' }}>Percentage</th>
              <th style={{ padding: '12px', border: '1px solid #333' }}>Grade</th>
              <th style={{ padding: '12px', border: '1px solid #333' }}>Date</th>
            </tr>
          </thead>
          <tbody>
            {results.map((result, idx) => (
              <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? '#f8f9fa' : '#fff' }}>
                {examId && <td style={{ padding: '12px', border: '1px solid #ddd' }}>{result.studentName}</td>}
                {!examId && <td style={{ padding: '12px', border: '1px solid #ddd' }}>{result.examTitle}</td>}
                <td style={{ padding: '12px', border: '1px solid #ddd' }}>{result.score}</td>
                <td style={{ padding: '12px', border: '1px solid #ddd' }}>{result.totalPossible}</td>
                <td style={{ padding: '12px', border: '1px solid #ddd' }}>{result.percentage}%</td>
                <td style={{ padding: '12px', border: '1px solid #ddd', fontWeight: 'bold', color: result.percentage >= 50 ? 'green' : 'red' }}>{result.grade}</td>
                <td style={{ padding: '12px', border: '1px solid #ddd' }}>{new Date(result.submittedAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default ViewResults;