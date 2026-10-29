import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function ManageUsers() {
  const { getToken } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = await getToken();
      const response = await axios.get(`${API_URL}/auth/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
    setLoading(false);
  };

  const updateRole = async (uid, newRole) => {
    try {
      const token = await getToken();
      await axios.put(`${API_URL}/auth/users/${uid}/role`, { role: newRole }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(users.map(u => u.uid === uid ? { ...u, role: newRole } : u));
    } catch (error) {
      console.error('Error updating role:', error);
    }
  };

  const deleteUser = async (uid) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    try {
      const token = await getToken();
      await axios.delete(`${API_URL}/auth/users/${uid}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(users.filter(u => u.uid !== uid));
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  if (loading) return <p style={{ textAlign: 'center', marginTop: '50px' }}>Loading users...</p>;

  return (
    <div style={{ maxWidth: '1000px', margin: '30px auto', padding: '20px' }}>
      <h1>Manage Users</h1>
      <p>Total Users: {users.length}</p>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }}>
        <thead>
          <tr style={{ backgroundColor: '#1a237e', color: '#fff' }}>
            <th style={{ padding: '12px', border: '1px solid #333' }}>Name</th>
            <th style={{ padding: '12px', border: '1px solid #333' }}>Email</th>
            <th style={{ padding: '12px', border: '1px solid #333' }}>Role</th>
            <th style={{ padding: '12px', border: '1px solid #333' }}>Disability</th>
            <th style={{ padding: '12px', border: '1px solid #333' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user, idx) => (
            <tr key={user.uid} style={{ backgroundColor: idx % 2 === 0 ? '#f8f9fa' : '#fff' }}>
              <td style={{ padding: '12px', border: '1px solid #ddd' }}>{user.name}</td>
              <td style={{ padding: '12px', border: '1px solid #ddd' }}>{user.email}</td>
              <td style={{ padding: '12px', border: '1px solid #ddd' }}>
                <select
                  value={user.role}
                  onChange={(e) => updateRole(user.uid, e.target.value)}
                  style={{ padding: '5px', fontSize: '14px' }}
                >
                  <option value="student">Student</option>
                  <option value="instructor">Instructor</option>
                  <option value="admin">Admin</option>
                </select>
              </td>
              <td style={{ padding: '12px', border: '1px solid #ddd' }}>{user.disabilityType || 'None'}</td>
              <td style={{ padding: '12px', border: '1px solid #ddd' }}>
                <button
                  onClick={() => deleteUser(user.uid)}
                  style={{ padding: '5px 15px', backgroundColor: '#dc3545', color: '#fff', border: 'none', borderRadius: '3px', cursor: 'pointer' }}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ManageUsers;