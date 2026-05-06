import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { UserPlus } from 'lucide-react';

const Register = () => {
  const [role, setRole] = useState('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const endpoint = role === 'admin' ? '/auth/admin/register' : '/auth/student/register';
      const response = await api.post(endpoint, { username, password });
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('role', role);
      localStorage.setItem('user', JSON.stringify(response.data[role]));

      if (role === 'admin') navigate('/admin');
      else navigate('/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="flex flex-col items-center mb-6">
          <div style={{ background: 'var(--success-color)', padding: '1rem', borderRadius: '50%', color: 'white', marginBottom: '1rem' }}>
            <UserPlus size={32} />
          </div>
          <h2>Create Account</h2>
          <p style={{ color: 'var(--text-muted)' }}>Get started with ExamProctor</p>
        </div>

        {error && <div style={{ color: 'var(--danger-color)', marginBottom: '1rem', textAlign: 'center', backgroundColor: '#fee2e2', padding: '0.5rem', borderRadius: '0.25rem' }}>{error}</div>}

        <div className="flex gap-2 mb-6 justify-center">
          <button 
            type="button" 
            className={`btn ${role === 'student' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setRole('student')}
            style={{flex: 1}}
          >
            Student
          </button>
          <button 
            type="button" 
            className={`btn ${role === 'admin' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setRole('admin')}
            style={{flex: 1}}
          >
            Admin
          </button>
        </div>

        <form onSubmit={handleRegister}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Choose a username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input 
              type="password" 
              className="form-input" 
              placeholder="Create a password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary w-full" style={{ marginTop: '0.5rem' }}>
            Sign Up
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--primary-color)', textDecoration: 'none', fontWeight: 600 }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
