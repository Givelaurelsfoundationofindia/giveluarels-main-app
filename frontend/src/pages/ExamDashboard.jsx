import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';


const ExamDashboard = () => {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get student data from localStorage
    const studentData = localStorage.getItem('gtst_student');
    if (studentData) {
      setStudent(JSON.parse(studentData));
      setLoading(false);
    } else {
      navigate('/student-login');
    }
  }, [navigate]);

  const handleStartExam = () => {
    // Navigate to your existing exam interface
    navigate('/secure-exam');
  };

  if (loading) {
    return <div className="loader">Loading...</div>;
  }

  if (!student) {
    return null;
  }

  return (
    <div className="dashboard-container">
      <h2>Welcome, {student.fullName}!</h2>
      
      <div className="student-info">
        <p><strong>Class:</strong> {student.classLevel}</p>
        <p><strong>School:</strong> {student.schoolName}</p>
        <p><strong>District:</strong> {student.district}</p>
        <p><strong>State:</strong> {student.state}</p>
      </div>

      <div className="exam-info-card">
        <h3>Exam Details</h3>
        <ul>
          <li>📝 Total Questions: 60</li>
          <li>⏱️ Time per question: 30 seconds</li>
          <li>🕐 Total duration: 60 minutes</li>
          <li>📊 Each question: 1 mark</li>
          <li>🎯 No negative marking</li>
        </ul>
        <button className="start-exam-btn" onClick={handleStartExam}>
          Start Exam
        </button>
      </div>

      <style jsx>{`
        .dashboard-container {
          background: white;
          border-radius: 20px;
          padding: 30px;
          max-width: 600px;
          margin: 0 auto;
          text-align: center;
        }
        .dashboard-container h2 {
          color: #1a237e;
          margin-bottom: 20px;
        }
        .student-info {
          background: #f8f9fa;
          border-radius: 15px;
          padding: 20px;
          margin: 20px 0;
          text-align: left;
        }
        .student-info p {
          margin: 8px 0;
          color: #555;
        }
        .exam-info-card {
          background: linear-gradient(135deg, #1a237e, #0d1b4a);
          border-radius: 15px;
          padding: 20px;
          margin: 20px 0;
          color: white;
        }
        .exam-info-card h3 {
          margin-bottom: 15px;
        }
        .exam-info-card ul {
          list-style: none;
          padding: 0;
          text-align: left;
        }
        .exam-info-card li {
          padding: 8px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.2);
        }
        .start-exam-btn {
          background: #ffc107;
          color: #1a237e;
          border: none;
          padding: 15px 40px;
          font-size: 1.2rem;
          border-radius: 50px;
          cursor: pointer;
          margin-top: 20px;
          font-weight: bold;
          transition: transform 0.3s;
        }
        .start-exam-btn:hover {
          transform: scale(1.05);
        }
      `}</style>
    </div>
  );
};

export default ExamDashboard;