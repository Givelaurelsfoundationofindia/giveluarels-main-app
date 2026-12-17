// ExamDetails.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';
import { EXAM_SCHEDULE } from '../config/examSchedule';

const ExamDetails = () => {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  });

  useEffect(() => {
    const examDate = new Date(`${EXAM_SCHEDULE.mainExamIso}T10:00:00`).getTime();

    const timer = setInterval(() => {
      const now = new Date().getTime();
      const distance = examDate - now;

      if (distance < 0) {
        clearInterval(timer);
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const patternItems = [
    {
      title: 'Duration',
      value: '60 Minutes',
      image: '/images/during.png',
      titleColor: '#6D28D9',
      valueColor: '#6D28D9'
    },
    {
      title: 'Total Questions',
      value: '60 MCQs',
      image: '/images/total.png',
      titleColor: '#EC4899',
      valueColor: '#EC4899'
    },
    {
      title: 'Maximum Marks',
      value: '60',
      image: '/images/max.png',
      titleColor: '#16A34A',
      valueColor: '#16A34A'
    },
    {
      title: 'Marking Scheme',
      value: '+1 per correct<br>No negative marking',
      image: '/images/Marking1.png',
      titleColor: '#2563EB',
      valueColor: '#2563EB'
    }
  ];

  const syllabusItems = [
    {
      subject: 'Mathematics',
      description: 'Number Systems, Algebra, Geometry, Mensuration, Data Handling',
      icon: 'fa-pencil-ruler',
      color: '#7C3AED'
    },
    {
      subject: 'Science',
      description: 'Physics, Chemistry, Biology, Environmental Science',
      icon: 'fa-flask',
      color: '#10B981'
    },
    {
      subject: 'English',
      description: 'Grammar, Vocabulary, Comprehension, Writing Skills',
      icon: 'fa-book-open',
      color: '#3B82F6'
    },
    {
      subject: 'Reasoning',
      description: 'Logical Reasoning, Analytical Skills, Problem Solving',
      icon: 'fa-brain',
      color: '#EC4899'
    }
  ];

  const instructions = [
    {
      icon: 'fas fa-laptop',
      text: 'The exam will be conducted online only.',
      color: '#2563EB'
    },
    {
      icon: 'fas fa-wifi',
      text: 'Ensure a stable internet connection throughout the exam.',
      color: '#10B981'
    },
    {
      icon: 'fas fa-check-circle',
      text: 'No negative marking for incorrect answers.',
      color: '#F59E0B'
    },
    {
      icon: 'fas fa-user-lock',
      text: 'Use the provided login credentials to access the exam.',
      color: '#7C3AED'
    },
    {
      icon: 'fas fa-clock',
      text: 'Complete the exam within the allotted time.',
      color: '#EF4444'
    },
    {
      icon: 'fas fa-paper-plane',
      text: 'Answers once submitted cannot be changed.',
      color: '#06B6D4'
    },
    {
      icon: 'fas fa-video',
      text: 'Keep your camera on for proctoring purposes.',
      color: '#EC4899'
    },
    {
      icon: 'fas fa-ban',
      text: 'No external help or resources are allowed during the exam.',
      color: '#F97316'
    },
    {
      icon: 'fas fa-microphone',
      text: 'Allow microphone access for audio proctoring and voice verification.',
      color: '#8B5CF6'
    }
  ];

  return (
    <>
      <Seo
        title="Exam Pattern, Syllabus & Schedule — GTST+ Scholarship Exam"
        description="GTST+ Scholarship Exam details for Classes 6–9: exam pattern, marking scheme, full syllabus overview (Maths, Science, English, Reasoning), class-wise schedule and exam-day instructions."
        path="/exam-details"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'GTST+ Scholarship Exam', path: '/gtst' },
          { name: 'Exam Details', path: '/exam-details' },
        ])}
      />
      {/* Hero Section with REVERSED curve (upward wave) */}
      <section 
        className="hero-about"
        style={{
          // '/images/banner_about6.png' doesn't exist in the deployed build
          // (found during the SEO audit - a broken hero background). Using
          // an existing on-brand image as a stopgap; replace with the
          // intended creative when available.
          backgroundImage: `url('/HERO_IMAGE_2.png')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center -390px',
          backgroundRepeat: 'no-repeat',
          position: 'relative'
        }}
      >
        {/* Dark overlay for better text readability */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1
        }}></div>
        
        <h1 style={{ 
          position: 'relative', 
          zIndex: 2,
          fontSize: '3.5rem'
        }}>GTST+ <span style={{ color: 'var(--accent-gold)' }}>Examination</span> Details</h1>
        <p style={{ 
          position: 'relative', 
          zIndex: 2,
          fontSize: '1.3rem'
        }}>A Complete Online Examination | South India Level | State Level | District Level</p>

        {/* REVERSED CURVE: upward concave wave (smile shape) */}
        <svg className="hero-wave-exam" viewBox="0 0 1440 100" preserveAspectRatio="none">
          <path
            fill="#ffffff"
            d="M0,100 C360,20 1080,20 1440,100 L1440,120 L0,120 Z"
          />
        </svg>
      </section>

      <div className="container">
        {/* Countdown Timer */}
        <div className="countdown-box">
          <h3>⏰ Exam Starts In</h3>
          <div className="countdown-digits">
            <div>
              <span>{String(timeLeft.days).padStart(2, '0')}</span>
              Days
            </div>
            <div>
              <span>{String(timeLeft.hours).padStart(2, '0')}</span>
              Hours
            </div>
            <div>
              <span>{String(timeLeft.minutes).padStart(2, '0')}</span>
              Minutes
            </div>
            <div>
              <span>{String(timeLeft.seconds).padStart(2, '0')}</span>
              Seconds
            </div>
          </div>
          <p style={{ marginTop: '20px', opacity: 0.9 }}>
            📅 Final Exam: {EXAM_SCHEDULE.finalExam} at 10:00 AM
          </p>
        </div>

        {/* Exam Pattern */}
        <div className="section-title">
          <h2>📋 Exam Pattern</h2>
          <div className="underline"></div>
        </div>

        <div className="pattern-grid">
          {patternItems.map((item, index) => (
            <div key={index} className="pattern-card">
              <div className="pattern-icon-wrapper">
                <img loading="lazy" 
                  src={item.image} 
                  alt={item.title}
                  className="pattern-icon-img"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = `https://placehold.co/55x55?text=${item.title.charAt(0)}`;
                  }}
                />
              </div>
              <h4
                style={{
                  color: item.titleColor,
                  fontSize: "18px",
                  fontWeight: "700"
                }}
              >
                {item.title}
              </h4>
              <p
                dangerouslySetInnerHTML={{ __html: item.value }}
                style={{
                  color: item.valueColor,
                  fontSize: item.title === "Marking Scheme" ? "15px" : "18px",
                  fontWeight: "700",
                  lineHeight: "1.4"
                }}
              />
            </div>
          ))}
        </div>

        {/* Syllabus Overview */}
        <div className="section-title">
          <h2>📚 Syllabus Overview</h2>
          <div className="underline"></div>
        </div>

        <div className="syllabus-grid">
          {syllabusItems.map((item, index) => (
            <div key={index} className="syllabus-item">
              <i
                className={`fas ${item.icon} ${
                  item.subject === "Mathematics"
                    ? "math-icon"
                    : item.subject === "Science"
                    ? "science-icon"
                    : item.subject === "English"
                    ? "english-icon"
                    : "reasoning-icon"
                }`}
              ></i>
              <div>
                <h4>{item.subject}</h4>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Exam Schedule Table */}
        <div className="section-title">
          <h2>📅 Exam Schedule</h2>
          <div className="underline"></div>
        </div>

        <table className="exam-table">
          <thead>
            <tr>
              <th>Exam</th>
              <th>Class</th>
              <th>Date</th>
              <th>Time</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Mock Exam 1</td>
              <td>Classes VI-IX</td>
              <td>{EXAM_SCHEDULE.mockExam1}</td>
              <td>10:00 AM</td>
              <td>60 Minutes</td>
            </tr>
            <tr>
              <td>Final Exam</td>
              <td>Class VI</td>
              <td>{EXAM_SCHEDULE.finalExam}</td>
              <td>10:00 AM</td>
              <td>60 Minutes</td>
            </tr>
            <tr>
              <td>Final Exam</td>
              <td>Class VII</td>
              <td>{EXAM_SCHEDULE.finalExam}</td>
              <td>10:00 AM</td>
              <td>60 Minutes</td>
            </tr>
            <tr>
              <td>Final Exam</td>
              <td>Class VIII</td>
              <td>{EXAM_SCHEDULE.finalExam}</td>
              <td>10:00 AM</td>
              <td>60 Minutes</td>
            </tr>
            <tr>
              <td>Final Exam</td>
              <td>Class IX</td>
              <td>{EXAM_SCHEDULE.finalExam}</td>
              <td>10:00 AM</td>
              <td>60 Minutes</td>
            </tr>
          </tbody>
        </table>

        {/* Exam Day Instructions */}
        <div className="section-title">
          <h2>📌 Exam Day Instructions</h2>
          <div className="underline"></div>
        </div>

        <ul className="instruction-list">
          {instructions.map((item, index) => (
            <li key={index}>
              <i
                className={item.icon}
                style={{
                  color: item.color,
                  backgroundColor: `${item.color}20`,
                  border: `2px solid ${item.color}`,
                  width: "50px",
                  height: "50px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.3s ease",
                  cursor: "pointer",
                  flexShrink: 0
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = item.color;
                  e.target.style.color = "#fff";
                  e.target.style.transform = "scale(1.1)";
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = `${item.color}20`;
                  e.target.style.color = item.color;
                  e.target.style.transform = "scale(1)";
                }}
              ></i>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>

        {/* Action Buttons */}
        <div className="button-container">
          <button className="btn-print" onClick={() => window.print()}>
            <i className="fas fa-print"></i> Print Details
          </button>
        </div>

        {/* CTA Section */}
        <div className="cta-section">
          <h3>Ready to Take the GTST+ Exam?</h3>
          <p>Register now and secure your scholarship opportunity!</p>
          <Link to="/register">
            Register Now →
          </Link>
        </div>
      </div>

      {/* Comprehensive Responsive Styles */}
      <style>{`
        /* ============================================
           EXAM DETAILS RESPONSIVE STYLES
           ============================================ */

        /* ===== DESKTOP (1025px and above) ===== */
        @media (min-width: 1025px) {
          .hero-about h1 {
            font-size: 3.5rem !important;
          }
          
          .hero-about p {
            font-size: 1.3rem !important;
          }
          
          .pattern-grid {
            grid-template-columns: repeat(4, 1fr) !important;
          }
          
          .syllabus-grid {
            grid-template-columns: repeat(4, 1fr) !important;
          }
          
          .countdown-digits div {
            padding: 20px !important;
            min-width: 100px !important;
          }
          
          .countdown-digits span {
            font-size: 42px !important;
          }
        }

        /* ===== TABLET (769px - 1024px) ===== */
        @media (min-width: 769px) and (max-width: 1024px) {
          .hero-about h1 {
            font-size: 2.8rem !important;
          }
          
          .hero-about p {
            font-size: 1.1rem !important;
          }
          
          .pattern-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 15px !important;
          }
          
          .pattern-card {
            min-height: 170px !important;
            padding: 15px 12px !important;
          }
          
          .pattern-card h4 {
            font-size: 16px !important;
          }
          
          .pattern-card p {
            font-size: 16px !important;
          }
          
          .pattern-icon-img {
            width: 45px !important;
            height: 45px !important;
          }
          
          .syllabus-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 15px !important;
          }
          
          .syllabus-item {
            padding: 16px !important;
            min-height: 160px !important;
          }
          
          .syllabus-item i {
            width: 48px !important;
            height: 48px !important;
            font-size: 20px !important;
          }
          
          .syllabus-item h4 {
            font-size: 18px !important;
          }
          
          .syllabus-item p {
            font-size: 14px !important;
          }
          
          .countdown-box {
            padding: 30px !important;
          }
          
          .countdown-digits div {
            padding: 15px !important;
            min-width: 80px !important;
          }
          
          .countdown-digits span {
            font-size: 32px !important;
          }
          
          .countdown-box h3 {
            font-size: 1.5rem !important;
          }
          
          .instruction-list li {
            padding: 14px 16px !important;
            font-size: 0.95rem !important;
          }
          
          .instruction-list li i {
            width: 40px !important;
            height: 40px !important;
            font-size: 16px !important;
          }
          
          .exam-table {
            font-size: 14px !important;
          }
          
          .exam-table th,
          .exam-table td {
            padding: 10px 12px !important;
          }
          
          .cta-section {
            padding: 35px 25px !important;
          }
          
          .cta-section h3 {
            font-size: 1.5rem !important;
          }
          
          .cta-section p {
            font-size: 1rem !important;
          }
          
          .cta-section a {
            padding: 12px 30px !important;
            font-size: 0.95rem !important;
          }
        }

        /* ===== MOBILE (481px - 768px) ===== */
        @media (max-width: 768px) {
          .hero-about {
            padding: 40px 5% 50px !important;
            min-height: 250px !important;
          }
          
          .hero-about h1 {
            font-size: 2rem !important;
          }
          
          .hero-about p {
            font-size: 1rem !important;
          }
          
          .hero-wave-exam {
            height: 50px !important;
          }
          
          .container {
            padding: 30px 4% !important;
            border-radius: 15px !important;
          }
          
          .section-title h2 {
            font-size: 28px !important;
          }
          
          .underline {
            width: 60px !important;
            height: 3px !important;
          }
          
          .pattern-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 12px !important;
          }
          
          .pattern-card {
            min-height: 140px !important;
            padding: 12px 10px !important;
          }
          
          .pattern-card h4 {
            font-size: 14px !important;
          }
          
          .pattern-card p {
            font-size: 14px !important;
          }
          
          .pattern-icon-img {
            width: 40px !important;
            height: 40px !important;
          }
          
          .syllabus-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 12px !important;
          }
          
          .syllabus-item {
            padding: 15px 12px !important;
            min-height: auto !important;
            flex-direction: column !important;
            align-items: center !important;
            text-align: center !important;
          }
          
          .syllabus-item i {
            width: 45px !important;
            height: 45px !important;
            font-size: 18px !important;
            margin-bottom: 8px !important;
          }
          
          .syllabus-item h4 {
            font-size: 16px !important;
            margin-bottom: 4px !important;
          }
          
          .syllabus-item p {
            font-size: 13px !important;
          }
          
          .countdown-box {
            padding: 25px 20px !important;
            border-radius: 20px !important;
          }
          
          .countdown-box h3 {
            font-size: 1.3rem !important;
          }
          
          .countdown-digits {
            gap: 15px !important;
          }
          
          .countdown-digits div {
            padding: 12px 15px !important;
            min-width: 70px !important;
            border-radius: 14px !important;
          }
          
          .countdown-digits span {
            font-size: 28px !important;
          }
          
          .countdown-digits div {
            font-size: 12px !important;
          }
          
          .instruction-list li {
            padding: 12px 14px !important;
            font-size: 0.9rem !important;
            gap: 14px !important;
            flex-wrap: wrap !important;
          }
          
          .instruction-list li i {
            width: 36px !important;
            height: 36px !important;
            font-size: 14px !important;
          }
          
          .exam-table {
            display: block !important;
            overflow-x: auto !important;
            white-space: nowrap !important;
            font-size: 13px !important;
          }
          
          .exam-table th,
          .exam-table td {
            padding: 8px 10px !important;
          }
          
          .button-container {
            flex-direction: column !important;
            align-items: center !important;
            gap: 12px !important;
          }
          
          .btn-print,
          .btn-download {
            width: 100% !important;
            max-width: 280px !important;
            text-align: center !important;
            padding: 12px 24px !important;
            font-size: 14px !important;
          }
          
          .cta-section {
            padding: 30px 20px !important;
            border-radius: 20px !important;
          }
          
          .cta-section h3 {
            font-size: 1.3rem !important;
          }
          
          .cta-section p {
            font-size: 0.95rem !important;
            margin: 10px 0 18px !important;
          }
          
          .cta-section a {
            padding: 12px 28px !important;
            font-size: 0.9rem !important;
          }
        }

        /* ===== SMALL MOBILE (400px - 480px) ===== */
        @media (max-width: 480px) {
          .hero-about {
            padding: 30px 4% 40px !important;
            min-height: 200px !important;
          }
          
          .hero-about h1 {
            font-size: 1.6rem !important;
          }
          
          .hero-about p {
            font-size: 0.85rem !important;
          }
          
          .hero-wave-exam {
            height: 40px !important;
          }
          
          .container {
            padding: 20px 3% !important;
            border-radius: 12px !important;
          }
          
          .section-title h2 {
            font-size: 22px !important;
          }
          
          .section-title p {
            font-size: 0.9rem !important;
          }
          
          .underline {
            width: 50px !important;
          }
          
          .pattern-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 10px !important;
          }
          
          .pattern-card {
            min-height: 120px !important;
            padding: 10px 8px !important;
            border-radius: 10px !important;
          }
          
          .pattern-card h4 {
            font-size: 12px !important;
          }
          
          .pattern-card p {
            font-size: 12px !important;
          }
          
          .pattern-icon-img {
            width: 32px !important;
            height: 32px !important;
          }
          
          .pattern-icon-wrapper {
            margin-bottom: 8px !important;
          }
          
          .syllabus-grid {
            grid-template-columns: 1fr !important;
            gap: 10px !important;
          }
          
          .syllabus-item {
            padding: 12px 10px !important;
            flex-direction: row !important;
            align-items: center !important;
            text-align: left !important;
            gap: 12px !important;
          }
          
          .syllabus-item i {
            width: 40px !important;
            height: 40px !important;
            font-size: 16px !important;
            margin-bottom: 0 !important;
          }
          
          .syllabus-item h4 {
            font-size: 14px !important;
          }
          
          .syllabus-item p {
            font-size: 12px !important;
          }
          
          .countdown-box {
            padding: 20px 15px !important;
          }
          
          .countdown-box h3 {
            font-size: 1.1rem !important;
          }
          
          .countdown-digits {
            gap: 10px !important;
          }
          
          .countdown-digits div {
            padding: 10px 12px !important;
            min-width: 60px !important;
            border-radius: 12px !important;
          }
          
          .countdown-digits span {
            font-size: 22px !important;
          }
          
          .countdown-digits div {
            font-size: 10px !important;
          }
          
          .countdown-box p {
            font-size: 0.85rem !important;
            margin-top: 15px !important;
          }
          
          .instruction-list li {
            padding: 10px 12px !important;
            font-size: 0.8rem !important;
            gap: 10px !important;
          }
          
          .instruction-list li i {
            width: 30px !important;
            height: 30px !important;
            font-size: 12px !important;
          }
          
          .exam-table {
            font-size: 11px !important;
          }
          
          .exam-table th,
          .exam-table td {
            padding: 6px 8px !important;
          }
          
          .btn-print,
          .btn-download {
            padding: 10px 20px !important;
            font-size: 13px !important;
            max-width: 240px !important;
          }
          
          .cta-section {
            padding: 25px 15px !important;
          }
          
          .cta-section h3 {
            font-size: 1.1rem !important;
          }
          
          .cta-section p {
            font-size: 0.85rem !important;
          }
          
          .cta-section a {
            padding: 10px 24px !important;
            font-size: 0.85rem !important;
          }
        }

        /* ===== EXTRA SMALL MOBILE (up to 399px) ===== */
        @media (max-width: 399px) {
          .hero-about {
            padding: 25px 3% 35px !important;
          }
          
          .hero-about h1 {
            font-size: 1.3rem !important;
          }
          
          .hero-about p {
            font-size: 0.75rem !important;
          }
          
          .hero-wave-exam {
            height: 30px !important;
          }
          
          .container {
            padding: 15px 2% !important;
            border-radius: 10px !important;
          }
          
          .section-title h2 {
            font-size: 18px !important;
          }
          
          .underline {
            width: 40px !important;
            height: 2px !important;
          }
          
          .pattern-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 8px !important;
          }
          
          .pattern-card {
            min-height: 100px !important;
            padding: 8px 6px !important;
          }
          
          .pattern-card h4 {
            font-size: 11px !important;
          }
          
          .pattern-card p {
            font-size: 11px !important;
          }
          
          .pattern-icon-img {
            width: 28px !important;
            height: 28px !important;
          }
          
          .syllabus-item {
            padding: 10px 8px !important;
            gap: 10px !important;
          }
          
          .syllabus-item i {
            width: 35px !important;
            height: 35px !important;
            font-size: 14px !important;
          }
          
          .syllabus-item h4 {
            font-size: 13px !important;
          }
          
          .syllabus-item p {
            font-size: 11px !important;
          }
          
          .countdown-digits div {
            padding: 8px 10px !important;
            min-width: 50px !important;
          }
          
          .countdown-digits span {
            font-size: 18px !important;
          }
          
          .countdown-box h3 {
            font-size: 1rem !important;
          }
          
          .instruction-list li {
            font-size: 0.7rem !important;
            padding: 8px 10px !important;
            gap: 8px !important;
          }
          
          .instruction-list li i {
            width: 26px !important;
            height: 26px !important;
            font-size: 10px !important;
            border-width: 1.5px !important;
          }
          
          .exam-table {
            font-size: 10px !important;
          }
          
          .exam-table th,
          .exam-table td {
            padding: 5px 6px !important;
          }
          
          .btn-print,
          .btn-download {
            padding: 8px 16px !important;
            font-size: 12px !important;
            max-width: 200px !important;
          }
          
          .cta-section {
            padding: 20px 12px !important;
          }
          
          .cta-section h3 {
            font-size: 0.95rem !important;
          }
          
          .cta-section p {
            font-size: 0.75rem !important;
          }
          
          .cta-section a {
            padding: 8px 18px !important;
            font-size: 0.75rem !important;
          }
        }

        /* ============================================
           ADDITIONAL RESPONSIVE FIXES
           ============================================ */

        /* Make instruction icons responsive on tablet */
        @media (min-width: 769px) and (max-width: 1024px) {
          .instruction-list li i {
            width: 40px !important;
            height: 40px !important;
            font-size: 16px !important;
          }
        }

        /* Fix for very small screens */
        @media (max-width: 350px) {
          .pattern-grid {
            grid-template-columns: 1fr !important;
          }
          
          .syllabus-item {
            flex-direction: column !important;
            text-align: center !important;
          }
          
          .countdown-digits {
            flex-direction: column !important;
            align-items: center !important;
          }
          
          .countdown-digits div {
            width: 100% !important;
            max-width: 150px !important;
          }
        }

        /* Print styles */
        @media print {
          .hero-about {
            background: #1a237e !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          
          .hero-wave-exam {
            display: none !important;
          }
          
          .btn-print {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
};

export default ExamDetails;