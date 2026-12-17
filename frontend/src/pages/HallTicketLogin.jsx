import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import { devLog, devWarn, devError } from '../utils/logger';

const HallTicketLogin = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    registrationId: '',
    mobile: '',
    dob: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', isError: false });

  const showToast = (message, isError = false) => {
    setToast({ show: true, message, isError });
    setTimeout(() => setToast({ show: false, message: '', isError: false }), 3000);
  };

  const handleInputChange = (field, value) => {
    if (field === 'mobile') {
      value = value.replace(/\D/g, '').slice(0, 10);
    }
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!formData.registrationId) {
      showToast('Please enter Registration ID', true);
      return;
    }
    if (!formData.mobile || formData.mobile.length !== 10) {
      showToast('Please enter valid 10-digit mobile number', true);
      return;
    }
    if (!formData.dob) {
      showToast('Please enter Date of Birth', true);
      return;
    }

    setLoading(true);

    try {
      const response = await axiosInstance.post('/hallticket/verify', {
        registrationId: formData.registrationId,
        mobile: formData.mobile,
        dob: formData.dob
      });

      if (response.data.success) {
        // Store authentication data
        localStorage.setItem('hallticket_auth', JSON.stringify({
          authenticated: true,
          registrationId: formData.registrationId,
          timestamp: Date.now()
        }));
        localStorage.setItem('hallticket_student', JSON.stringify(response.data.data));
        
        showToast('✅ Login successful! Redirecting...', false);
        
        setTimeout(() => {
          navigate('/hallticket/download');
        }, 1000);
      } else {
        showToast(response.data.message || 'Invalid credentials. Please check and try again.', true);
      }
    } catch (error) {
      devError('Login error:', error);
      if (error.response?.data?.message) {
        showToast(error.response.data.message, true);
      } else {
        showToast('Login failed. Please try again later.', true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="hallticket-login-wrapper">
        <div className="container">
          <div className="login-card">
            <div className="login-header">
              <img loading="lazy" 
                src="/images/gtst-logo.png" 
                alt="GTST+ Logo" 
                style={{height: '100px', marginBottom: '15px'}}
                className="login-logo"
                onError={(e) => e.target.style.display = 'none'}
              />
              <h1>Hall Ticket Download</h1>
              <p>Please enter your credentials to download the hall ticket</p>
            </div>

            <form onSubmit={handleLogin} className="login-form">
              <div className="form-group">
                <label className="required">Registration ID</label>
                <div className="input-icon">
                  <i className="fas fa-id-card"></i>
                  <input
                    type="text"
                    value={formData.registrationId}
                    onChange={(e) => handleInputChange('registrationId', e.target.value)}
                    placeholder="Enter your Registration ID"
                    className="form-control"
                  />
                </div>
                <small className="input-hint">Registration ID is mentioned in your payment receipt/SMS</small>
              </div>

              <div className="form-group">
                <label className="required">Mobile Number</label>
                <div className="input-icon">
                  <i className="fas fa-mobile-alt"></i>
                  <input
                    type="tel"
                    value={formData.mobile}
                    onChange={(e) => handleInputChange('mobile', e.target.value)}
                    placeholder="10-digit mobile number"
                    maxLength="10"
                    className="form-control"
                  />
                </div>
                <small className="input-hint">Registered mobile number used during registration</small>
              </div>

              <div className="form-group">
                <label className="required">Date of Birth</label>
                <div className="input-icon">
                  <i className="fas fa-calendar"></i>
                  <input
                    type="date"
                    value={formData.dob}
                    onChange={(e) => handleInputChange('dob', e.target.value)}
                    className="form-control"
                  />
                </div>
                <small className="input-hint">As entered during registration (YYYY-MM-DD)</small>
              </div>

              <button 
                type="submit" 
                className="btn-login"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i> Verifying...
                  </>
                ) : (
                  <>
                    <i className="fas fa-download"></i> Download Hall Ticket
                  </>
                )}
              </button>
            </form>

            <div className="login-footer">
              <p>⚠️ <strong>Note:</strong> Hall ticket will be available only for successfully registered and paid students.</p>
              <p>📞 For support: +91 9347823942 | ✉️ info@givelaurelsfoundation.com</p>
            </div>
          </div>
        </div>
      </div>

      {toast.show && (
        <div className="toast-msg" style={{
          opacity: 1,
          backgroundColor: toast.isError ? '#d32f2f' : '#2e7d32'
        }}>
          {toast.message}
        </div>
      )}

      <style>{`
        .hallticket-login-wrapper {
          min-height: calc(100vh - 200px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 20px;
          background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
        }
        
        .login-card {
          max-width: 500px;
          width: 100%;
          background: white;
          border-radius: 20px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.1);
          overflow: hidden;
          animation: slideUp 0.5s ease;
        }
        
        .login-header {
          background: linear-gradient(135deg, #1a237e, #0d1b4a);
          color: white;
          padding: 30px;
          text-align: center;
        }
        
        .login-logo {
          height: 60px;
          margin-bottom: 15px;
        }
        
        .login-header h1 {
          margin: 10px 0;
          font-size: 1.8rem;
        }
        
        .login-header p {
          margin: 0;
          opacity: 0.9;
          font-size: 0.9rem;
        }
        
        .login-form {
          padding: 30px;
        }
        
        .form-group {
          margin-bottom: 25px;
        }
        
        .form-group label {
          display: block;
          margin-bottom: 8px;
          font-weight: 600;
          color: #333;
        }
        
        .form-group label.required:after {
          content: '*';
          color: #d32f2f;
          margin-left: 5px;
        }
        
        .input-icon {
          position: relative;
          display: flex;
          align-items: center;
        }
        
        .input-icon i {
          position: absolute;
          left: 15px;
          color: #999;
          font-size: 16px;
        }
        
        .input-icon .form-control {
          width: 100%;
          padding: 12px 15px 12px 45px;
          border: 2px solid #e0e0e0;
          border-radius: 12px;
          font-size: 16px;
          transition: all 0.3s;
        }
        
        .input-icon .form-control:focus {
          outline: none;
          border-color: #ff6f00;
          box-shadow: 0 0 0 3px rgba(255,111,0,0.1);
        }
        
        .input-hint {
          display: block;
          margin-top: 5px;
          font-size: 0.75rem;
          color: #666;
        }
        
        .btn-login {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #ff6f00, #ff8f00);
          color: white;
          border: none;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }
        
        .btn-login:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(255,111,0,0.3);
        }
        
        .btn-login:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        
        .login-footer {
          padding: 20px 30px;
          background: #f8f9fa;
          border-top: 1px solid #e0e0e0;
          font-size: 0.8rem;
          text-align: center;
          color: #666;
        }
        
        .login-footer p {
          margin: 5px 0;
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @media (max-width: 600px) {
          .login-header h1 {
            font-size: 1.4rem;
          }
          
          .login-form {
            padding: 20px;
          }
          
          .input-icon .form-control {
            font-size: 14px;
          }
        }
      `}</style>
    </>
  );
};

export default HallTicketLogin;