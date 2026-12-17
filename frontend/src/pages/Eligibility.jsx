// Eligibility.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';
import { EXAM_SCHEDULE } from '../config/examSchedule';

const Eligibility = () => {
  const [openFaq, setOpenFaq] = useState(null);

  const faqs = [
    {
      question: 'Can students from any board apply?',
      answer: 'Yes! Students from CBSE, ICSE, State Boards, and any recognized board are eligible to apply.'
    },
    {
      question: 'Is there any registration fee?',
      answer: 'Yes, Government Schools: ₹99, Private Schools: ₹299 (Inclusive GST).'
    },
    {
      question: 'How many scholarships are available?',
      answer: 'We offer Scholarships up to ₹100,000 for South India toppers, ₹50,000 for state toppers and ₹25,000 for district toppers.'
    },
    {
      question: 'When will I get the exam link?',
      answer: `Registered students will receive exam links via SMS and Email before each scheduled examination. The Final Exam is on ${EXAM_SCHEDULE.finalExam} at 10:00 AM.`
    },
    {
      question: 'What is the exam pattern?',
      answer: 'The GTST+ exam consists of Multiple choice questions covering subjects Maths, Science, English and Reasoning.'
    },
    {
      question: 'What is the last date for registration?',
      answer: `The last date for registration is ${EXAM_SCHEDULE.registrationCloses}. Please ensure you register before the deadline.`
    }
  ];

  // Reuses the exact same Q&A copy shown in the accordion below — the
  // accordion only mounts the answer text for whichever item is currently
  // open, but structured data isn't affected by that (it's read from this
  // array directly, not the DOM), so search engines get the full FAQ
  // content regardless of which item a visitor has expanded.
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  const classes = [
    { 
      number: 'VI', 
      roman: 'VI',
      name: '6th Class', 
      text: 'Currently studying in Class 6',
      color: '#FF6B6B',
      bgColor: '#FFF0F0',
      borderColor: '#FF6B6B',
      icon: '🌟',
      gradient: 'linear-gradient(135deg, #FF6B6B, #EE5A24)'
    },
    { 
      number: 'VII', 
      roman: 'VII',
      name: '7th Class', 
      text: 'Currently studying in Class 7',
      color: '#4ECDC4',
      bgColor: '#F0FFFE',
      borderColor: '#4ECDC4',
      icon: '🚀',
      gradient: 'linear-gradient(135deg, #4ECDC4, #0ABDE3)'
    },
    { 
      number: 'VIII', 
      roman: 'VIII',
      name: '8th Class', 
      text: 'Currently studying in Class 8',
      color: '#FF9F43',
      bgColor: '#FFF8F0',
      borderColor: '#FF9F43',
      icon: '🎯',
      gradient: 'linear-gradient(135deg, #FF9F43, #F0932B)'
    },
    { 
      number: 'IX', 
      roman: 'IX',
      name: '9th Class', 
      text: 'Currently studying in Class 9',
      color: '#A29BFE',
      bgColor: '#F5F3FF',
      borderColor: '#A29BFE',
      icon: '🏆',
      gradient: 'linear-gradient(135deg, #A29BFE, #6C5CE7)'
    }
  ];

  const eligibilityItems = [
    'Student must be an Indian citizen',
    'Currently enrolled in Class 6, 7, 8 & 9',
    'Based on NCERT Curriculum',
    'Must have access to a smartphone/computer with internet for online exam',
    'Open for students from Andhra Pradesh, Telangana, Karnataka, Tamil Nadu & Keralam'
  ];

  // Toggle FAQ function
  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  return (
    <>
      <Seo
        title="Eligibility & FAQs — GTST+ Scholarship Exam"
        description="Check who can apply for the GTST+ Scholarship Exam (Classes 6–9, any board), registration fees, deadlines and scholarship amounts — plus answers to frequently asked questions."
        path="/eligibility"
        jsonLd={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'GTST+ Scholarship Exam', path: '/gtst' },
            { name: 'Eligibility & FAQs', path: '/eligibility' },
          ]),
          faqSchema,
        ]}
      />
      {/* Hero Section with REVERSED curve (upward wave) */}
      <section 
        className="hero-about"
        style={{
          // '/images/banner_about6.png' doesn't exist in the deployed build
          // (found during the SEO audit - a broken hero background). Using
          // an existing on-brand image as a stopgap; replace with the
          // intended creative when available.
          backgroundImage: `url('/HERO_IMAGE.png')`,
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
        }}>Am I <span style={{ color: 'var(--accent-gold)' }}>Eligible</span>?</h1>
        <p style={{ 
          position: 'relative', 
          zIndex: 2,
          fontSize: '1.3rem'
        }}>Check if you qualify for the GTST+ Scholarship 2026</p>

        {/* REVERSED CURVE: upward concave wave (smile shape) */}
        <svg className="hero-wave-eligibility" viewBox="0 0 1440 100" preserveAspectRatio="none">
          <path
            fill="#ffffff"
            d="M0,100 C360,20 1080,20 1440,100 L1440,120 L0,120 Z"
          />
        </svg>
      </section>

      <div className="container">
        {/* Class Grid with Colorful Cards */}
        <div className="class-grid">
          {classes.map((cls, index) => (
            <div 
              key={index} 
              className="class-card"
              style={{
                background: `linear-gradient(135deg, ${cls.bgColor}, #ffffff)`,
                border: `3px solid ${cls.color}`,
                boxShadow: `0 8px 25px ${cls.color}33`,
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: '30px 20px',
                minHeight: '260px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
                e.currentTarget.style.boxShadow = `0 15px 40px ${cls.color}55`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = `0 8px 25px ${cls.color}33`;
              }}
            >
              {/* Decorative background circles */}
              <div style={{
                position: 'absolute',
                top: '-40px',
                right: '-40px',
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                background: `${cls.color}15`,
                pointerEvents: 'none'
              }}></div>
              
              <div style={{
                position: 'absolute',
                bottom: '-30px',
                left: '-30px',
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: `${cls.color}10`,
                pointerEvents: 'none'
              }}></div>

              {/* Large Roman Numeral in Center */}
              <div style={{
                position: 'relative',
                zIndex: 2,
                background: cls.gradient,
                color: 'white',
                width: '100px',
                height: '100px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '3.5rem',
                fontWeight: '900',
                boxShadow: `0 8px 30px ${cls.color}66`,
                border: '4px solid white',
                fontFamily: "'Times New Roman', serif",
                textShadow: '0 2px 8px rgba(0,0,0,0.3)',
                marginBottom: '15px',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1) rotate(0deg)';
              }}
              >
                {cls.roman}
              </div>
              
              <div className="class-icon" style={{
                fontSize: '2.5rem',
                marginBottom: '5px',
                display: 'block'
              }}>
                {cls.icon}
              </div>
              
              <h4 style={{ 
                color: '#1a1a2e',
                fontSize: '1.4rem',
                fontWeight: '700',
                margin: '5px 0 4px',
                position: 'relative',
                zIndex: 2
              }}>{cls.name}</h4>
              
              <p style={{ 
                color: '#555',
                fontSize: '0.95rem',
                marginBottom: '12px',
                opacity: '0.85',
                position: 'relative',
                zIndex: 2
              }}>{cls.text}</p>
              
              <div 
                className="check-icon"
                style={{
                  background: cls.color,
                  color: 'white',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                  fontSize: '1rem',
                  boxShadow: `0 4px 12px ${cls.color}55`,
                  transition: 'all 0.3s ease',
                  position: 'relative',
                  zIndex: 2
                }}
              >
                <i className="fas fa-check"></i>
              </div>
              
              {/* Glowing border animation */}
              <div style={{
                position: 'absolute',
                top: '-2px',
                left: '-2px',
                right: '-2px',
                bottom: '-2px',
                borderRadius: '20px',
                background: `linear-gradient(45deg, ${cls.color}, ${cls.color}88, ${cls.color})`,
                zIndex: '-1',
                opacity: '0.3',
                filter: 'blur(8px)',
                animation: 'glowPulse 2s ease-in-out infinite'
              }}></div>
            </div>
          ))}
        </div>

        {/* Eligibility Requirements */}
        <div className="info-card">
          <h3><i className="fas fa-clipboard-list" style={{ color: 'var(--accent-orange)' }}></i> Eligibility Requirements</h3>
          <ul className="criteria-list">
            {eligibilityItems.map((item, index) => (
              <li key={index}>
                <i className="fas fa-check-circle"></i> 
                <strong>{item}</strong>
              </li>
            ))}
          </ul>
        </div>

        {/* Why Choose GTST+ Section */}
        <div className="section-title">
          <h2>🌟 Why Participate in GTST+?</h2>
          <div className="underline"></div>
        </div>

        <div className="eligibility-benefits-grid">
          <div className="eligibility-benefit-card scholarship">
            <div className="benefit-icon">🏆</div>
            <h3>Scholarship Benefits</h3>
            <p>
              Students who perform exceptionally well in the GTST+ examination
              will receive scholarships, awards, and recognition to support
              their academic journey and future goals.
            </p>
          </div>

          <div className="eligibility-benefit-card students">
            <div className="benefit-icon">🎓</div>
            <h3>Eligible Students</h3>
            <p>
              Students currently studying in Classes VI, VII, VIII, and IX
              are eligible to participate in the GTST+ Scholarship Examination.
            </p>
          </div>

          <div className="eligibility-benefit-card online">
            <div className="benefit-icon">💻</div>
            <h3>Online Examination</h3>
            <p>
              Students can take the GTST+ examination online using a smartphone,
              tablet, laptop, or desktop with internet access.
            </p>
          </div>

          <div className="eligibility-benefit-card merit">
            <div className="benefit-icon">🥇</div>
            <h3>Merit-Based Selection</h3>
            <p>
              Scholarships and awards are granted purely on merit to
              encourage students to achieve excellence.
            </p>
          </div>

          <div className="eligibility-benefit-card ncert">
            <div className="benefit-icon">📚</div>
            <h3>NCERT-Based Assessment</h3>
            <p>
              The examination is designed based on the NCERT curriculum for
              ensuring a fair and standardized evaluation process.
            </p>
          </div>

          <div className="eligibility-benefit-card future">
            <div className="benefit-icon">🚀</div>
            <h3>Future Readiness</h3>
            <p>
              GTST+ helps students strengthen analytical thinking,
              problem-solving abilities, and academic confidence.
            </p>
          </div>

          <div className="eligibility-benefit-card recognition">
            <div className="benefit-icon">📜</div>
            <h3>Recognition & Certificates</h3>
            <p>
              Outstanding performers receive certificates and recognition,
              motivating them to achieve greater heights.
            </p>
          </div>

          <div className="eligibility-benefit-card equal">
            <div className="benefit-icon">👨‍🎓</div>
            <h3>Equal Opportunity</h3>
            <p>
              Every eligible student gets an opportunity to compete,
              learn, and grow regardless of background.
            </p>
          </div>
        </div>

        {/* Warning Box */}
        <div className="warning-box">
          <i className="fas fa-info-circle" style={{ fontSize: '24px', float: 'right' }}></i>
          <strong>📢 Important Note:</strong>
          <p style={{ marginTop: '10px' }}>The scholarship is awarded based on merit. Students who perform exceptionally well in the GTST+ exam will be awarded scholarships. Providing false information will lead to immediate disqualification.</p>
        </div>

        {/* FAQ Section */}
        <div className="section-title">
          <h2>Frequently Asked Questions</h2>
          <div className="underline"></div>
        </div>

        <div className="faq-grid">
          {faqs.map((faq, index) => (
            <div key={index} className="faq-item">
              <div 
                className="faq-question" 
                onClick={() => toggleFaq(index)}
                style={{
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '15px 20px',
                  backgroundColor: openFaq === index ? '#f0f7ff' : '#f8f9fa',
                  borderRadius: '8px',
                  border: openFaq === index ? '2px solid #1a237e' : '1px solid #e0e0e0',
                  transition: 'all 0.3s ease',
                  fontWeight: openFaq === index ? '600' : '500',
                  minHeight: '60px'
                }}
                onMouseEnter={(e) => {
                  if (openFaq !== index) {
                    e.currentTarget.style.backgroundColor = '#eef1f5';
                  }
                }}
                onMouseLeave={(e) => {
                  if (openFaq !== index) {
                    e.currentTarget.style.backgroundColor = '#f8f9fa';
                  }
                }}
              >
                <span style={{ flex: 1 }}>{faq.question}</span>
                <i className={`fas fa-chevron-${openFaq === index ? 'up' : 'down'}`} 
                   style={{
                     transition: 'transform 0.3s ease',
                     color: openFaq === index ? '#1a237e' : '#666',
                     marginLeft: '10px',
                     flexShrink: 0
                   }}>
                </i>
              </div>
              {openFaq === index && (
                <div className="faq-answer" style={{
                  padding: '15px 20px',
                  backgroundColor: '#ffffff',
                  borderRadius: '0 0 8px 8px',
                  border: '1px solid #e0e0e0',
                  borderTop: 'none',
                  animation: 'slideDown 0.3s ease-out',
                  color: '#333',
                  lineHeight: '1.6'
                }}>
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Call to Action */}
        <div className="cta-section">
          <h3>Ready to Apply for GTST+ Scholarship?</h3>
          <p>Don't miss this opportunity to secure your future!</p>
          <Link to="/register">
            Register Now →
          </Link>
        </div>
      </div>

      {/* Comprehensive Responsive Styles */}
      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes glowPulse {
          0%, 100% {
            opacity: 0.3;
          }
          50% {
            opacity: 0.6;
          }
        }

        /* ============================================
           BASE RESPONSIVE STYLES
           ============================================ */

        /* ===== DESKTOP (1025px and above) ===== */
        @media (min-width: 1025px) {
          .hero-about h1 {
            font-size: 3.5rem !important;
          }
          
          .hero-about p {
            font-size: 1.3rem !important;
          }
          
          .class-grid {
            grid-template-columns: repeat(4, 1fr) !important;
          }
          
          .class-card {
            min-height: 300px !important;
            padding: 35px 20px !important;
          }
          
          .class-card > div:first-child {
            width: 120px !important;
            height: 120px !important;
            font-size: 4rem !important;
          }
          
          .eligibility-benefits-grid {
            grid-template-columns: repeat(4, 1fr) !important;
          }
          
          .faq-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }

        /* ===== TABLET (769px - 1024px) ===== */
        @media (min-width: 769px) and (max-width: 1024px) {
          .hero-about {
            background-position: center -200px !important;
          }
          
          .hero-about h1 {
            font-size: 2.8rem !important;
          }
          
          .hero-about p {
            font-size: 1.1rem !important;
          }
          
          .class-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 20px !important;
          }
          
          .class-card {
            min-height: 280px !important;
            padding: 25px 20px !important;
          }
          
          .class-card > div:first-child {
            width: 100px !important;
            height: 100px !important;
            font-size: 3.2rem !important;
          }
          
          .class-card h4 {
            font-size: 1.1rem !important;
          }
          
          .class-card p {
            font-size: 0.9rem !important;
          }
          
          .class-icon {
            font-size: 2.2rem !important;
          }
          
          .check-icon {
            width: 32px !important;
            height: 32px !important;
            font-size: 0.9rem !important;
          }
          
          .eligibility-benefits-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 20px !important;
          }
          
          .eligibility-benefit-card {
            padding: 25px 18px !important;
          }
          
          .benefit-icon {
            width: 80px !important;
            height: 80px !important;
            font-size: 36px !important;
          }
          
          .eligibility-benefit-card h3 {
            font-size: 1.3rem !important;
          }
          
          .eligibility-benefit-card p {
            font-size: 0.9rem !important;
          }
          
          .info-card {
            padding: 30px 30px !important;
          }
          
          .info-card h3 {
            font-size: 1.3rem !important;
          }
          
          .criteria-list {
            grid-template-columns: 1fr 1fr !important;
            gap: 10px 20px !important;
          }
          
          .criteria-list li {
            font-size: 0.9rem !important;
          }
          
          .faq-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 15px !important;
          }
          
          .faq-question {
            font-size: 14px !important;
            padding: 12px 16px !important;
            min-height: 50px !important;
          }
          
          .faq-answer {
            font-size: 14px !important;
            padding: 12px 16px !important;
          }
          
          .warning-box {
            padding: 20px 25px !important;
          }
          
          .warning-box strong {
            font-size: 1rem !important;
          }
          
          .warning-box p {
            font-size: 0.9rem !important;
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

        /* ===== LARGE MOBILE / SMALL TABLET (481px - 768px) ===== */
        @media (max-width: 768px) {
          .hero-about {
            padding: 40px 5% 50px !important;
            min-height: 220px !important;
            background-position: center -100px !important;
          }
          
          .hero-about h1 {
            font-size: 2.2rem !important;
          }
          
          .hero-about p {
            font-size: 1rem !important;
          }
          
          .hero-wave-eligibility {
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
          
          .class-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 15px !important;
            margin: 30px 0 !important;
          }
          
          .class-card {
            min-height: 240px !important;
            padding: 20px 15px !important;
            border-radius: 16px !important;
          }
          
          .class-card > div:first-child {
            width: 80px !important;
            height: 80px !important;
            font-size: 2.5rem !important;
            margin-bottom: 12px !important;
          }
          
          .class-card h4 {
            font-size: 1rem !important;
          }
          
          .class-card p {
            font-size: 0.85rem !important;
            margin-bottom: 10px !important;
          }
          
          .class-icon {
            font-size: 2rem !important;
          }
          
          .check-icon {
            width: 30px !important;
            height: 30px !important;
            font-size: 0.8rem !important;
          }
          
          .eligibility-benefits-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 15px !important;
          }
          
          .eligibility-benefit-card {
            padding: 20px 15px !important;
            border-radius: 18px !important;
          }
          
          .benefit-icon {
            width: 65px !important;
            height: 65px !important;
            font-size: 30px !important;
            margin: 0 auto 15px !important;
          }
          
          .eligibility-benefit-card h3 {
            font-size: 1.1rem !important;
            margin-bottom: 10px !important;
          }
          
          .eligibility-benefit-card p {
            font-size: 0.85rem !important;
            line-height: 1.5 !important;
          }
          
          .info-card {
            padding: 25px 20px !important;
            border-left-width: 4px !important;
          }
          
          .info-card h3 {
            font-size: 1.1rem !important;
          }
          
          .criteria-list {
            grid-template-columns: 1fr !important;
            gap: 8px !important;
          }
          
          .criteria-list li {
            font-size: 0.85rem !important;
            padding: 6px 0 !important;
            gap: 10px !important;
          }
          
          .criteria-list li i {
            font-size: 1rem !important;
          }
          
          .faq-grid {
            grid-template-columns: 1fr !important;
            gap: 12px !important;
          }
          
          .faq-question {
            font-size: 14px !important;
            padding: 12px 16px !important;
            min-height: 50px !important;
          }
          
          .faq-answer {
            font-size: 13px !important;
            padding: 12px 16px !important;
          }
          
          .warning-box {
            padding: 18px 15px !important;
            margin-bottom: 30px !important;
          }
          
          .warning-box strong {
            font-size: 0.95rem !important;
          }
          
          .warning-box p {
            font-size: 0.85rem !important;
            margin-top: 8px !important;
          }
          
          .warning-box i {
            font-size: 20px !important;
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

        /* ===== MOBILE (400px - 480px) ===== */
        @media (max-width: 480px) {
          .hero-about {
            padding: 30px 4% 40px !important;
            min-height: 180px !important;
            background-position: center -50px !important;
          }
          
          .hero-about h1 {
            font-size: 1.8rem !important;
          }
          
          .hero-about p {
            font-size: 0.85rem !important;
          }
          
          .hero-wave-eligibility {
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
            height: 2px !important;
          }
          
          .class-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 10px !important;
            margin: 20px 0 !important;
          }
          
          .class-card {
            min-height: 200px !important;
            padding: 15px 10px !important;
            border-radius: 14px !important;
          }
          
          .class-card > div:first-child {
            width: 65px !important;
            height: 65px !important;
            font-size: 2rem !important;
            margin-bottom: 10px !important;
            border-width: 3px !important;
          }
          
          .class-card h4 {
            font-size: 0.85rem !important;
            margin: 3px 0 !important;
          }
          
          .class-card p {
            font-size: 0.75rem !important;
            margin-bottom: 8px !important;
          }
          
          .class-icon {
            font-size: 1.6rem !important;
            margin-bottom: 3px !important;
          }
          
          .check-icon {
            width: 24px !important;
            height: 24px !important;
            font-size: 0.7rem !important;
          }
          
          .eligibility-benefits-grid {
            grid-template-columns: 1fr !important;
            gap: 12px !important;
          }
          
          .eligibility-benefit-card {
            padding: 18px 15px !important;
          }
          
          .benefit-icon {
            width: 55px !important;
            height: 55px !important;
            font-size: 26px !important;
            margin: 0 auto 12px !important;
          }
          
          .eligibility-benefit-card h3 {
            font-size: 1rem !important;
          }
          
          .eligibility-benefit-card p {
            font-size: 0.8rem !important;
          }
          
          .info-card {
            padding: 18px 15px !important;
          }
          
          .info-card h3 {
            font-size: 1rem !important;
          }
          
          .criteria-list li {
            font-size: 0.8rem !important;
            padding: 5px 0 !important;
          }
          
          .faq-question {
            font-size: 13px !important;
            padding: 10px 14px !important;
            min-height: 44px !important;
          }
          
          .faq-answer {
            font-size: 12px !important;
            padding: 10px 14px !important;
          }
          
          .faq-question i {
            font-size: 12px !important;
          }
          
          .warning-box {
            padding: 15px 12px !important;
          }
          
          .warning-box strong {
            font-size: 0.85rem !important;
          }
          
          .warning-box p {
            font-size: 0.8rem !important;
          }
          
          .warning-box i {
            font-size: 18px !important;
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

        /* ===== SMALL MOBILE (320px - 399px) ===== */
        @media (max-width: 399px) {
          .hero-about {
            padding: 25px 3% 35px !important;
            min-height: 150px !important;
            background-position: center 0px !important;
          }
          
          .hero-about h1 {
            font-size: 1.4rem !important;
          }
          
          .hero-about p {
            font-size: 0.75rem !important;
          }
          
          .hero-wave-eligibility {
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
          }
          
          .class-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 8px !important;
            margin: 15px 0 !important;
          }
          
          .class-card {
            min-height: 170px !important;
            padding: 12px 8px !important;
            border-width: 2px !important;
            border-radius: 12px !important;
          }
          
          .class-card > div:first-child {
            width: 50px !important;
            height: 50px !important;
            font-size: 1.5rem !important;
            margin-bottom: 8px !important;
            border-width: 2px !important;
          }
          
          .class-card h4 {
            font-size: 0.7rem !important;
            margin: 2px 0 !important;
          }
          
          .class-card p {
            font-size: 0.65rem !important;
            margin-bottom: 6px !important;
          }
          
          .class-icon {
            font-size: 1.3rem !important;
            margin-bottom: 2px !important;
          }
          
          .check-icon {
            width: 20px !important;
            height: 20px !important;
            font-size: 0.6rem !important;
          }
          
          .eligibility-benefits-grid {
            gap: 10px !important;
          }
          
          .eligibility-benefit-card {
            padding: 15px 12px !important;
          }
          
          .benefit-icon {
            width: 48px !important;
            height: 48px !important;
            font-size: 22px !important;
            margin: 0 auto 10px !important;
          }
          
          .eligibility-benefit-card h3 {
            font-size: 0.9rem !important;
          }
          
          .eligibility-benefit-card p {
            font-size: 0.75rem !important;
          }
          
          .info-card {
            padding: 15px 12px !important;
          }
          
          .info-card h3 {
            font-size: 0.9rem !important;
          }
          
          .criteria-list li {
            font-size: 0.7rem !important;
            padding: 4px 0 !important;
          }
          
          .faq-question {
            font-size: 11px !important;
            padding: 8px 12px !important;
            min-height: 38px !important;
          }
          
          .faq-answer {
            font-size: 11px !important;
            padding: 8px 12px !important;
          }
          
          .faq-question i {
            font-size: 10px !important;
          }
          
          .warning-box {
            padding: 12px 10px !important;
          }
          
          .warning-box strong {
            font-size: 0.75rem !important;
          }
          
          .warning-box p {
            font-size: 0.7rem !important;
          }
          
          .warning-box i {
            font-size: 14px !important;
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
           ADDITIONAL FIXES FOR EXTREME CASES
           ============================================ */

        /* Very small screens (under 320px) */
        @media (max-width: 320px) {
          .class-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 6px !important;
          }
          
          .class-card {
            min-height: 150px !important;
            padding: 10px 6px !important;
          }
          
          .class-card > div:first-child {
            width: 42px !important;
            height: 42px !important;
            font-size: 1.2rem !important;
          }
          
          .class-card h4 {
            font-size: 0.6rem !important;
          }
          
          .class-card p {
            font-size: 0.55rem !important;
          }
          
          .class-icon {
            font-size: 1.1rem !important;
          }
          
          .check-icon {
            width: 18px !important;
            height: 18px !important;
            font-size: 0.5rem !important;
          }
          
          .eligibility-benefits-grid {
            grid-template-columns: 1fr !important;
            gap: 8px !important;
          }
          
          .faq-grid {
            grid-template-columns: 1fr !important;
          }
        }

        /* Special case: Single column on very small tablets */
        @media (min-width: 481px) and (max-width: 600px) {
          .class-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          
          .eligibility-benefits-grid {
            grid-template-columns: 1fr 1fr !important;
          }
        }

        /* Landscape mode on phones */
        @media (max-height: 500px) and (orientation: landscape) {
          .hero-about {
            padding: 20px 5% 30px !important;
            min-height: 120px !important;
          }
          
          .hero-about h1 {
            font-size: 1.6rem !important;
          }
          
          .hero-about p {
            font-size: 0.8rem !important;
          }
          
          .hero-wave-eligibility {
            height: 30px !important;
          }
          
          .class-card {
            min-height: 150px !important;
            padding: 12px 10px !important;
          }
          
          .class-card > div:first-child {
            width: 55px !important;
            height: 55px !important;
            font-size: 1.6rem !important;
          }
          
          .class-card h4 {
            font-size: 0.75rem !important;
          }
          
          .class-card p {
            font-size: 0.65rem !important;
          }
          
          .class-icon {
            font-size: 1.3rem !important;
          }
          
          .check-icon {
            width: 22px !important;
            height: 22px !important;
            font-size: 0.6rem !important;
          }
          
          .cta-section {
            padding: 20px 15px !important;
          }
        }

        /* Print styles */
        @media print {
          .hero-about {
            background: #1a237e !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          
          .hero-wave-eligibility {
            display: none !important;
          }
          
          .cta-section a {
            display: none !important;
          }
          
          .class-card {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>
    </>
  );
};

export default Eligibility;