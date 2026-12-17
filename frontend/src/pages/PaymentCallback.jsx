import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import { devLog, devWarn, devError } from '../utils/logger';

const PaymentCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [status, setStatus] = useState('processing');
  const [message, setMessage] = useState('Verifying payment...');

  useEffect(() => {
    const verifyPayment = async (paymentData) => {
      try {
        const response = await axiosInstance.post('/payment/verify', paymentData);
        
        if (response.data.success) {
          const pendingReg = localStorage.getItem('gtst_pending_registration');
          if (pendingReg) {
            const regData = JSON.parse(pendingReg);
            
            localStorage.setItem('gtst_last_successful_registration', JSON.stringify({
              registrationId: regData.registrationId,
              studentName: regData.studentName,
              studentClass: regData.studentClass,
              photoUrl: regData.photoUrl,
              aadhaarUrl: regData.aadhaarUrl,
              paymentId: paymentData.easepayId || paymentData.txnid,
              amount: regData.amount,
              timestamp: Date.now()
            }));
            
            localStorage.setItem('gtst_registration_completed', JSON.stringify({
              fullName: regData.studentName,
              class: regData.studentClass,
              photoUrl: regData.photoUrl,
              aadhaarUrl: regData.aadhaarUrl,
              registrationId: regData.registrationId,
              transactionId: regData.registrationId
            }));
            
            localStorage.removeItem('gtst_pending_registration');
          }
          
          setStatus('success');
          setMessage('Payment successful! Redirecting...');
          
          setTimeout(() => {
            navigate('/payment-success', { replace: true });
          }, 2000);
        } else {
          setStatus('error');
          setMessage('Payment verification failed');
        }
      } catch (error) {
        devError('Payment verification error:', error);
        setStatus('error');
        setMessage('Payment verification failed');
      }
    };

    // Get parameters from URL
    const params = new URLSearchParams(location.search);
    const txnid = params.get('txnid');
    const status_param = params.get('status');
    const easepayId = params.get('easepayid');
    const hash = params.get('hash');
    
    if (txnid) {
      verifyPayment({ txnid, status: status_param, easepayId, hash });
    } else {
      setStatus('error');
      setMessage('Invalid payment response');
    }
  }, [location, navigate]);
  
  return (
    <div className="payment-callback-container">
      <div className={`payment-status ${status}`}>
        {status === 'processing' && (
          <>
            <div className="spinner"></div>
            <h2>Processing Payment...</h2>
            <p>{message}</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="success-icon">✓</div>
            <h2>Payment Successful!</h2>
            <p>{message}</p>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="error-icon">✗</div>
            <h2>Payment Failed</h2>
            <p>{message}</p>
            <button onClick={() => navigate('/register')}>Try Again</button>
          </>
        )}
      </div>
      
      <style>{`
        .payment-callback-container {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          background: linear-gradient(135deg, #1a237e, #0d1b4a);
          padding: clamp(20px, 3vw, 40px);
        }
        
        .payment-status {
          text-align: center;
          padding: clamp(30px, 4vw, 50px) clamp(25px, 4vw, 50px);
          background: white;
          border-radius: 20px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.2);
          min-width: clamp(280px, 40vw, 400px);
          max-width: 500px;
          width: 100%;
          animation: fadeIn 0.5s ease;
        }
        
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .payment-status h2 {
          font-size: clamp(22px, 3vw, 32px);
          color: #1a237e;
          margin: clamp(15px, 2vh, 20px) 0 clamp(10px, 1.5vh, 15px);
          font-weight: 700;
        }
        
        .payment-status p {
          font-size: clamp(14px, 1.2vw, 18px);
          color: #555;
          margin: 0 0 clamp(15px, 2vh, 20px);
          line-height: 1.6;
        }
        
        .spinner {
          width: clamp(50px, 6vw, 60px);
          height: clamp(50px, 6vw, 60px);
          border: 4px solid #f3f3f3;
          border-top: 4px solid #1a237e;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto clamp(15px, 2vh, 20px);
        }
        
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        .success-icon {
          width: clamp(60px, 7vw, 80px);
          height: clamp(60px, 7vw, 80px);
          background: #4caf50;
          color: white;
          font-size: clamp(35px, 4vw, 45px);
          line-height: clamp(60px, 7vw, 80px);
          border-radius: 50%;
          margin: 0 auto clamp(15px, 2vh, 20px);
          animation: popIn 0.5s ease;
        }
        
        @keyframes popIn {
          0% {
            transform: scale(0);
          }
          70% {
            transform: scale(1.15);
          }
          100% {
            transform: scale(1);
          }
        }
        
        .error-icon {
          width: clamp(60px, 7vw, 80px);
          height: clamp(60px, 7vw, 80px);
          background: #f44336;
          color: white;
          font-size: clamp(35px, 4vw, 45px);
          line-height: clamp(60px, 7vw, 80px);
          border-radius: 50%;
          margin: 0 auto clamp(15px, 2vh, 20px);
          animation: popIn 0.5s ease;
        }
        
        .payment-status button {
          margin-top: clamp(15px, 2vh, 20px);
          padding: clamp(10px, 1.2vw, 14px) clamp(30px, 4vw, 45px);
          background: linear-gradient(135deg, #1a237e, #0d1b4a);
          color: white;
          border: none;
          border-radius: 30px;
          cursor: pointer;
          font-size: clamp(14px, 1.2vw, 18px);
          font-weight: 600;
          transition: all 0.3s ease;
        }
        
        .payment-status button:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 20px rgba(26, 35, 126, 0.3);
        }
        
        .payment-status.success h2 {
          color: #2e7d32;
        }
        
        .payment-status.error h2 {
          color: #c62828;
        }
        
        /* ===== RESPONSIVE BREAKPOINTS ===== */
        
        /* Tablet (768px - 1024px) */
        @media (max-width: 1024px) {
          .payment-status {
            min-width: 300px;
            padding: 35px 30px;
          }
        }
        
        /* Mobile (up to 768px) */
        @media (max-width: 768px) {
          .payment-callback-container {
            padding: 15px 12px;
          }
          
          .payment-status {
            padding: 30px 20px;
            border-radius: 16px;
            min-width: 260px;
          }
          
          .payment-status h2 {
            font-size: 24px;
          }
          
          .payment-status p {
            font-size: 15px;
          }
          
          .spinner {
            width: 50px;
            height: 50px;
          }
          
          .success-icon,
          .error-icon {
            width: 60px;
            height: 60px;
            font-size: 32px;
            line-height: 60px;
          }
        }
        
        /* Small Mobile (up to 480px) */
        @media (max-width: 480px) {
          .payment-callback-container {
            padding: 10px 8px;
          }
          
          .payment-status {
            padding: 25px 16px;
            border-radius: 14px;
            min-width: 220px;
          }
          
          .payment-status h2 {
            font-size: 20px;
            margin: 12px 0 8px;
          }
          
          .payment-status p {
            font-size: 13px;
            margin-bottom: 12px;
          }
          
          .spinner {
            width: 40px;
            height: 40px;
            border-width: 3px;
            margin-bottom: 12px;
          }
          
          .success-icon,
          .error-icon {
            width: 50px;
            height: 50px;
            font-size: 28px;
            line-height: 50px;
            margin-bottom: 12px;
          }
          
          .payment-status button {
            padding: 8px 20px;
            font-size: 13px;
            margin-top: 10px;
          }
        }
        
        /* Extra Small Mobile (up to 360px) */
        @media (max-width: 360px) {
          .payment-status {
            padding: 20px 14px;
            border-radius: 12px;
          }
          
          .payment-status h2 {
            font-size: 17px;
          }
          
          .payment-status p {
            font-size: 12px;
          }
          
          .spinner {
            width: 35px;
            height: 35px;
          }
          
          .success-icon,
          .error-icon {
            width: 42px;
            height: 42px;
            font-size: 22px;
            line-height: 42px;
          }
        }
        
        /* Landscape Mobile */
        @media (max-height: 500px) and (orientation: landscape) {
          .payment-callback-container {
            padding: 10px 20px;
          }
          
          .payment-status {
            padding: 20px 30px;
            min-width: 300px;
          }
          
          .payment-status h2 {
            font-size: 20px;
            margin: 10px 0 5px;
          }
          
          .payment-status p {
            font-size: 13px;
            margin-bottom: 10px;
          }
          
          .spinner {
            width: 35px;
            height: 35px;
            margin-bottom: 10px;
          }
          
          .success-icon,
          .error-icon {
            width: 40px;
            height: 40px;
            font-size: 22px;
            line-height: 40px;
            margin-bottom: 10px;
          }
          
          .payment-status button {
            padding: 6px 18px;
            font-size: 12px;
            margin-top: 8px;
          }
        }
      `}</style>
    </div>
  );
};

export default PaymentCallback;