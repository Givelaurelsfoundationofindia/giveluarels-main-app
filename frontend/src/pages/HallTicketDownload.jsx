import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { devLog, devWarn, devError } from '../utils/logger';
import { formatDobNumeric } from '../utils/dateUtils';
import { EXAM_SCHEDULE } from '../config/examSchedule';

const HallTicketDownload = () => {
  const navigate = useNavigate();
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  // The student photo is served from a private Supabase bucket via a signed
  // URL that expires after an hour (see backend resolveMediaUrl) - if it's
  // expired, missing, or the network request otherwise fails, fall back to
  // the same icon placeholder used when there's no photo at all rather than
  // pointing at a hard-coded image file that may not exist in /public.
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false);
  const hallticketRef = useRef(null);

  useEffect(() => {
    const authData = localStorage.getItem('hallticket_auth');
    const studentInfo = localStorage.getItem('hallticket_student');
    
    if (!authData || !studentInfo) {
      navigate('/hallticket/login');
      return;
    }
    
    try {
      const auth = JSON.parse(authData);
      const student = JSON.parse(studentInfo);
      
      // Check if authentication is still valid (24 hours)
      if (Date.now() - auth.timestamp > 24 * 60 * 60 * 1000) {
        localStorage.removeItem('hallticket_auth');
        localStorage.removeItem('hallticket_student');
        navigate('/hallticket/login');
        return;
      }
      
      setStudentData(student);
    } catch (error) {
      devError('Error loading student data:', error);
      navigate('/hallticket/login');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const formatDate = (dateString) => formatDobNumeric(dateString, 'N/A');

  const downloadHallTicket = async () => {
    if (!hallticketRef.current) return;
    
    setDownloading(true);
    
    try {
      const element = hallticketRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`HallTicket_${studentData.registrationId}.pdf`);
    } catch (error) {
      devError('Error generating PDF:', error);
      alert('Error generating hall ticket. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('hallticket_auth');
    localStorage.removeItem('hallticket_student');
    navigate('/hallticket/login');
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your hall ticket...</p>
      </div>
    );
  }

  if (!studentData) {
    return null;
  }

  return (
    <>
      <div className="hallticket-container">
        <div className="action-buttons">
          <button onClick={handleLogout} className="btn-logout">
            <i className="fas fa-sign-out-alt"></i> Logout
          </button>
          <button onClick={downloadHallTicket} className="btn-download-pdf" disabled={downloading}>
            {downloading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i> Generating...
              </>
            ) : (
              <>
                <i className="fas fa-download"></i> Download PDF
              </>
            )}
          </button>
        </div>


        <div ref={hallticketRef} className="hallticket-card">
          <div className="hallticket-header">
            <div className="logo-section">
              <img 
                src="/images/gtst-logo.png"
                style={{height: '100px'}} 
                alt="GTST+ Logo" 
                className="logo-left"
                onError={(e) => e.target.style.display = 'none'}
              />
              <div className="title-section">
              <h1>GTST+ Scholarship Exam 2026</h1>
              <h2>Hall Ticket / Admit Card</h2>
              <p className="subtitle">South India , State & District Levels</p>
            </div>
              <img 
                src="/images/Give-laurels2.png" 
                alt="Give Laurels Logo"
                style={{height: '100px'}} 
                className="logo-right"
                onError={(e) => e.target.style.display = 'none'}
              />
            </div>
          </div>

         <div className="photo-section">
  {studentData.photoUrl && !photoLoadFailed ? (
    <img
      src={studentData.photoUrl.startsWith('http')
        ? studentData.photoUrl
        : `${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}${studentData.photoUrl}`}
      alt="Student"
      className="student-photo"
      onError={() => setPhotoLoadFailed(true)}
    />
  ) : (
    <div className="photo-placeholder">
      <i className="fas fa-user-circle"></i>
    </div>
  )}
</div>

          <div className="details-section">
            <h3>Student Information</h3>
            <table className="details-table">
              <tbody>
                {studentData.hallTicketNumber && (
                  <tr><td className="label">Hall Ticket No:</td><td className="value"><strong>{studentData.hallTicketNumber}</strong></td></tr>
                )}
                <tr><td className="label">Registration ID:</td><td className="value"><strong>{studentData.registrationId}</strong></td></tr>
                <tr><td className="label">Student Name:</td><td className="value">{studentData.fullName}</td></tr>
                <tr><td className="label">Gender:</td><td className="value">{studentData.gender}</td></tr>
                <tr><td className="label">Date of Birth:</td><td className="value">{formatDate(studentData.dob)}</td></tr>
                <tr><td className="label">Class:</td><td className="value">{studentData.studentClass}</td></tr>
                <tr><td className="label">Medium:</td><td className="value">{studentData.medium}</td></tr>
                <tr><td className="label">School Type:</td><td className="value">{studentData.schoolType || (String(studentData.schoolType || '').toLowerCase().includes('gov') ? 'Government School' : 'Private School')}</td></tr>
                <tr><td className="label">School Name:</td><td className="value">{studentData.schoolName}</td></tr>
                <tr><td className="label">School Address:</td><td className="value">{studentData.schoolAddress}</td></tr>
                <tr><td className="label">City/Village:</td><td className="value">{studentData.cityVillage}</td></tr>
                <tr><td className="label">District:</td><td className="value">{studentData.district}</td></tr>
                <tr><td className="label">State:</td><td className="value">{studentData.state}</td></tr>
              </tbody>
            </table>
          </div>

          <div className="exam-details">
            <h3>Exam Information</h3>
            <div className="exam-info-grid">
              <div className="info-item"><div><span className="info-label">Final Exam Date:</span><span className="info-value">{EXAM_SCHEDULE.finalExam}</span></div></div>
              <div className="info-item"><div><span className="info-label">Exam Time:</span><span className="info-value">10:00 AM - 11:00 AM</span></div></div>
              <div className="info-item"><div><span className="info-label">Duration:</span><span className="info-value">60 Minutes</span></div></div>
              <div className="info-item"><div><span className="info-label">Total Questions:</span><span className="info-value">60 MCQs</span></div></div>
              <div className="info-item"><div><span className="info-label">Maximum Marks:</span><span className="info-value">60</span></div></div>
              <div className="info-item"><div><span className="info-label">Marking Scheme:</span><span className="info-value">+1 per correct, No negative marking</span></div></div>
            </div>
          </div>

          <div className="instructions">
            <h3> Important Instructions</h3>
            <ul>
              <li><i className="fas fa-wifi"></i> Use stable internet connection (WIFI or 4G/5G)</li>
              <li><i className="fas fa-mobile-alt"></i> Keep registered mobile number handy for OTP</li>
              <li><i className="fas fa-camera"></i> Ensure device camera is functional (proctoring)</li>
              <li><i className="fas fa-clock"></i> Login 15 minutes before exam starts (09:45 AM)</li>
              <li><i className="fas fa-sync-alt"></i> Do NOT refresh the page during exam</li>
              <li><i className="fas fa-paper-plane"></i> Submit answers before timer ends (11:00 AM)</li>
            </ul>
          </div>

          <div className="footer-section">
            <div className="signature">
              <p>_____________________</p>
              <p>Authorized Signatory</p>
              <p>Give Laurels Foundation of India</p>
            </div>
          </div>

          <div className="note">
            <p><strong>Note:</strong> This hall ticket is system generated. Please check all details carefully.</p>
          </div>
        </div>
      </div>

      <style>{`
        .hallticket-container {
          max-width: 1000px;
          margin: 0 auto;
          padding: 20px;
          background: #f0f2f5;
          min-height: calc(40vh - 80px);
        }
        
        .action-buttons {
          display: flex;
          justify-content: flex-end;
          gap: 15px;
          margin-bottom: 20px;
        }
        
        .btn-logout, .btn-download-pdf {
          padding: 10px 20px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          transition: all 0.3s;
        }
        
        .btn-logout { background: #6c757d; color: white; }
        .btn-download-pdf { background: linear-gradient(135deg, #1a237e, #0d1b4a); color: white; }
        
        .hallticket-card {
          background: white;
          border-radius: 12px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.1);
          padding: 30px;
        }
        
        .hallticket-header {
          text-align: center;
          border-bottom: 2px solid #ff6f00;
          padding-bottom: 20px;
          margin-bottom: 20px;
        }
        
        .logo-section {
          display: flex;
          justify-content: space-between;
          margin-bottom: 15px;
        }
        
        .logo-left, .logo-right { height: 100px; object-fit: contain; }
        
        .title-section h1 { color: #1a237e; font-size: 24px; margin: 10px 0 5px; }
        .title-section h2 { color: #ff6f00; font-size: 20px; margin: 5px 0; }
        
        .photo-section { display: flex; justify-content: flex-end; margin-bottom: 20px; }
        .student-photo { width: 120px; height: 140px; object-fit: cover; border-radius: 8px; }
        
        .details-section h3, .exam-details h3, .instructions h3 {
          color: #1a237e;
          border-left: 4px solid #ff6f00;
          padding-left: 15px;
          margin: 20px 0 15px;
        }
        
        .details-table { width: 100%; border-collapse: collapse; }
        .details-table tr { border-bottom: 1px solid #eee; }
        .details-table td { padding: 10px; }
        .details-table .label { width: 35%; font-weight: 600; color: #555; }
        
        .exam-info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 15px 0; }
        .info-item { display: flex; align-items: center; gap: 12px; padding: 12px; background: #f8f9fa; border-radius: 8px; }
        .info-item i { font-size: 24px; color: #ff6f00; }
        
        .instructions ul { list-style: none; padding: 0; }
        .instructions li { padding: 8px 0; display: flex; align-items: center; gap: 10px; }
        .instructions li i { color: #ff6f00; width: 25px; }
        
        .footer-section { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; }
        .note { margin-top: 20px; padding: 12px; background: #fff3cd; border-left: 4px solid #ffc107; font-size: 12px; border-radius: 4px; }
        
        .loading-container { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 400px; }
        .spinner { width: 50px; height: 50px; border: 4px solid #f3f3f3; border-top: 4px solid #ff6f00; border-radius: 50%; animation: spin 1s linear infinite; }
        
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        
        @media (max-width: 768px) {
          .hallticket-card { padding: 15px; }
          .exam-info-grid { grid-template-columns: 1fr; }
          .logo-left, .logo-right { height: 40px; }
          .title-section h1 { font-size: 18px; }
          .title-section h2 { font-size: 16px; }
        }
      `}</style>
    </>
  );
};

export default HallTicketDownload;