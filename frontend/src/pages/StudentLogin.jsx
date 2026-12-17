import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import { devLog, devWarn, devError } from '../utils/logger';
import { EXAM_SCHEDULE } from '../config/examSchedule';

const StudentLogin = ({ onLogin }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    registrationId: '',
    dob: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!formData.registrationId || !formData.dob) {
      setError('Please enter both Hall Ticket Number and Date of Birth');
      setLoading(false);
      return;
    }

    try {
      const response = await axiosInstance.post('/student/login', {
        registrationId: formData.registrationId.toUpperCase(),
        dob: formData.dob
      });

      devLog('Login response:', response.data);

      if (response.data.success) {
        // Store student data in localStorage for exam system
        localStorage.setItem('gtst_student', JSON.stringify(response.data.data));
        localStorage.setItem('gtst_student_logged_in', 'true');
        
        // Call the onLogin callback if provided (for your exam system)
        if (onLogin) {
          onLogin(response.data.data);
        }
        
        // Redirect to exam dashboard
        navigate('/exam-dashboard');
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      devError('Login error:', err);
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="student-login-container">
      <div className="student-login-card">
        <div className="login-header">
          <img loading="lazy" src="/images/gtst-logo1.png" alt="GTST+" className="login-logo" />
          <h2>Student Login</h2>
          <p>Enter your Hall Ticket Number and Date of Birth to access the exam</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label>Hall Ticket Number (Registration ID)</label>
            <input
              type="text"
              name="registrationId"
              value={formData.registrationId}
              onChange={handleInputChange}
              placeholder="Enter your Hall Ticket Number"
              className="login-input"
              autoCapitalize="characters"
              autoFocus
            />
            <small>Example: GATP26600001</small>
          </div>

          <div className="form-group">
            <label>Date of Birth</label>
            <input
              type="date"
              name="dob"
              value={formData.dob}
              onChange={handleInputChange}
              className="login-input"
            />
            <small>Enter your date of birth as registered</small>
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? 'Verifying...' : 'Login to Exam'}
          </button>
        </form>

        <div className="login-footer">
          <p>Having trouble? Contact support: <strong>+91 9347823942</strong></p>
          <p className="note">Note: Final Exam is scheduled for {EXAM_SCHEDULE.finalExam}</p>
        </div>
      </div>

      <style jsx>{`
        .student-login-container {
          min-height: calc(100vh - 200px);
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 40px 20px;
        }
        .student-login-card {
          max-width: 500px;
          width: 100%;
          background: white;
          border-radius: 20px;
          padding: 40px;
          box-shadow: 0 20px 40px rgba(0,0,0,0.1);
        }
        .login-header {
          text-align: center;
          margin-bottom: 30px;
        }
        .login-logo {
          height: 60px;
          margin-bottom: 15px;
        }
        .login-header h2 {
          color: #1a237e;
          margin-bottom: 10px;
        }
        .login-header p {
          color: #666;
          font-size: 14px;
        }
        .login-form .form-group {
          margin-bottom: 20px;
        }
        .login-form label {
          display: block;
          margin-bottom: 8px;
          font-weight: 600;
          color: #333;
        }
        .login-input {
          width: 100%;
          padding: 12px 15px;
          border: 1px solid #ddd;
          border-radius: 8px;
          font-size: 16px;
          transition: all 0.3s;
        }
        .login-input:focus {
          outline: none;
          border-color: #ff6f00;
          box-shadow: 0 0 0 3px rgba(255,111,0,0.1);
        }
        .login-form small {
          display: block;
          margin-top: 5px;
          color: #666;
          font-size: 12px;
        }
        .login-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #1a237e, #0d1b4a);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
        }
        .login-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(26,35,126,0.3);
        }
        .login-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        .error-message {
          background: #fee;
          color: #d32f2f;
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 20px;
          font-size: 14px;
        }
        .login-footer {
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #eee;
          text-align: center;
          font-size: 12px;
          color: #666;
        }
        .note {
          margin-top: 10px;
          font-size: 11px;
          color: #999;
        }
      `}</style>
    </div>
  );
};

export default StudentLogin;