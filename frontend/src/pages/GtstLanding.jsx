import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';
import { EXAM_SCHEDULE } from '../config/examSchedule';

const GtstLanding = () => {
  // State for syllabus selection - now only tracking class
  const [selectedClass, setSelectedClass] = useState('6');

  // Syllabus data with updated class-specific Google Drive links
  const syllabusData = {
    '6': {
      className: 'Class 6',
      pdfPath: '/6th_class_Syllabus.pdf',
      downloadPath: '/6th_class_Syllabus.pdf',
      embedUrl: '/6th_class_Syllabus.pdf'
    },
    '7': {
      className: 'Class 7',
      pdfPath: '/7th_class_Syllabus.pdf',
      downloadPath: '/7th_class_Syllabus.pdf',
      embedUrl: '/7th_class_Syllabus.pdf'
    },
    '8': {
      className: 'Class 8',
      pdfPath: '/8th_class_Syllabus.pdf',
      downloadPath: '/8th_class_Syllabus.pdf',
      embedUrl: '/8th_class_Syllabus.pdf'
    },
    '9': {
      className: 'Class 9',
      pdfPath: '/9th_class_Syllabus.pdf',
      downloadPath: '/9th_class_Syllabus.pdf',
      embedUrl: '/9th_class_Syllabus.pdf'
    }
  };

  useEffect(() => {
    const updateCountdown = () => {
      const targetDate = new Date(`${EXAM_SCHEDULE.registrationClosesIso}T23:59:59`).getTime();
      const now = new Date().getTime();
      const diff = targetDate - now;

      if (diff > 0) {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (86400000)) / (3600000));
        const minutes = Math.floor((diff % 3600000) / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);

        const daysElem = document.getElementById('days');
        const hoursElem = document.getElementById('hours');
        const minutesElem = document.getElementById('minutes');
        const secondsElem = document.getElementById('seconds');

        if (daysElem) daysElem.innerText = String(days).padStart(2, '0');
        if (hoursElem) hoursElem.innerText = String(hours).padStart(2, '0');
        if (minutesElem) minutesElem.innerText = String(minutes).padStart(2, '0');
        if (secondsElem) secondsElem.innerText = String(seconds).padStart(2, '0');
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, []);

  // Handle syllabus view
  const handleViewSyllabus = () => {
    window.open(syllabusData[selectedClass].embedUrl, '_blank');
  };

  // Handle syllabus download
  const handleDownloadSyllabus = () => {
    const link = document.createElement('a');
    link.href = syllabusData[selectedClass].downloadPath;
    link.download = `GTST-Class-${selectedClass}-Syllabus.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <Seo
        title="GTST+ Scholarship Exam 2026 — Our Examinations"
        description="GTST+ (Global Talent Scholarship Test) is Give Laurels Foundation's national-level online scholarship exam for Classes 6–9. See exam highlights, syllabus, eligibility and scholarship awards up to ₹1,00,000."
        path="/gtst"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'GTST+ Scholarship Exam', path: '/gtst' },
        ])}
      />
      {/* Add CDN links for Font Awesome and Google Fonts */}
      <link 
        rel="stylesheet" 
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;600;700&family=Caveat:wght@600;700&display=swap"
        rel="stylesheet"
      />

      {/* ===== HERO SECTION ===== */}
      <section className="gtst-hero" id="hero">
        <div className="gtst-hero-inner">
          {/* LEFT COLUMN */}
          <div className="gtst-hero-content">
            <img
              loading="lazy"
              src="/gtst_logo.png"
              alt="GTST+ Global Talent Scholarship Test"
              className="gtst-hero-logo"
            />

            <div className="gtst-hero-badge">
              <i className="fas fa-star"></i> South India Level Exam
            </div>

            <h1 className="gtst-hero-title">
              Unlock Potential.<br />
              Inspire <span className="gtst-hero-title-accent">Excellence.</span>
            </h1>

            <p className="gtst-hero-subtitle">
              A Premier Talent Scholarship Exam for <strong>6th to 9th Class Students</strong>
            </p>

            <div className="gtst-hero-features">
              <span><i className="fas fa-trophy"></i> Recognize Talent</span>
              <span><i className="fas fa-bullseye"></i> Build Confidence</span>
              <span><i className="fas fa-chart-line"></i> Shape the Future</span>
            </div>

            <div className="gtst-hero-award-card">
              <div className="gtst-hero-award-header">
                <i className="fas fa-trophy"></i> Scholarship Awards
              </div>
              <div className="gtst-hero-award-grid">
                <div className="gtst-hero-award-item">
                  <i className="fas fa-trophy" style={{ color: '#16a34a' }}></i>
                  <span className="gtst-hero-award-label">South India<br />Level Toppers</span>
                  <span className="gtst-hero-award-sub">Up to</span>
                  <span className="gtst-hero-award-amount" style={{ color: '#16a34a' }}>₹1,00,000</span>
                </div>
                <div className="gtst-hero-award-item">
                  <i className="fas fa-trophy" style={{ color: '#dc2626' }}></i>
                  <span className="gtst-hero-award-label">State<br />Level Toppers</span>
                  <span className="gtst-hero-award-sub">Up to</span>
                  <span className="gtst-hero-award-amount" style={{ color: '#dc2626' }}>₹50,000</span>
                </div>
                <div className="gtst-hero-award-item">
                  <i className="fas fa-trophy" style={{ color: '#2563eb' }}></i>
                  <span className="gtst-hero-award-label">District<br />Level Toppers</span>
                  <span className="gtst-hero-award-sub">Up to</span>
                  <span className="gtst-hero-award-amount" style={{ color: '#2563eb' }}>₹25,000</span>
                </div>
              </div>
              <div className="gtst-hero-girls-banner">
                <i className="fas fa-gift"></i> 30 Special Prizes for Girls in Each State to Promote Women's Empowerment
              </div>
            </div>

            <div className="gtst-hero-cta-row">
              <Link to="/register" className="gtst-hero-btn-primary">
                Register Now <i className="fas fa-arrow-right"></i>
              </Link>
              <a
                href="#important-dates"
                className="gtst-hero-btn-secondary"
                onClick={(e) => {
                  e.preventDefault();
                  const sec = document.getElementById('important-dates');
                  if (sec) sec.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <i className="fas fa-calendar-alt"></i> Check Exam Date
              </a>
            </div>

            <div className="gtst-hero-trust-bar">
              <div><i className="fas fa-medal"></i> Trusted by Thousands of Students</div>
              <div><i className="fas fa-circle-check"></i> ISO Certified Foundation</div>
              <div><i className="fas fa-users"></i> Across South India States</div>
              <div><i className="fas fa-shield-halved"></i> Secure | Fair | Transparent</div>
            </div>
          </div>

          {/* RIGHT COLUMN - VISUAL */}
          <div className="gtst-hero-visual">
            <div className="gtst-hero-visual-blob"></div>

            <svg className="gtst-doodle gtst-doodle-camera" width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
              <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" />
              <circle cx="12" cy="13" r="3.2" />
            </svg>

            <svg className="gtst-doodle gtst-doodle-star" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
              <path d="M12 2l2.6 6.6L21 10l-5 4.5 1.4 6.5L12 17.8 6.6 21 8 14.5 3 10l6.4-1.4L12 2z" />
            </svg>

            <div className="gtst-hero-caption">
              Be the best,<br />Be the future leader!
            </div>

            <div className="gtst-hero-photo-frame">
              <img
                loading="lazy"
                src="/HERO_IMAGE.png"
                alt="GTST+ students"
                onError={(e) => { e.target.onerror = null; e.target.src = '/images/gtst_banner4.png'; }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Important Dates Section */}
      <section className="important-dates-section" id="important-dates">
        <div className="section-tag">📅 Mark Your Calendar</div>
        <h2 className="trusted-title">Important Dates</h2>
        <div className="underline"></div>
        <p className="important-dates-subtitle">Key milestones for GTST+ 2026 — don't miss a deadline.</p>

        <div className="dates-timeline">
          {/* Registration Open */}
          <div className="date-step orange-step">
            <div className="date-step-icon">
              <i className="fas fa-bullhorn"></i>
            </div>
            <div className="date-step-card">
              <span className="date-step-label">Registration Opens</span>
              <span className="date-step-value">15 July 2026</span>
              <p className="date-step-desc">Start your journey towards excellence.</p>
            </div>
          </div>

          {/* Registration Close */}
          <div className="date-step purple-step">
            <div className="date-step-icon">
              <i className="fas fa-hourglass-half"></i>
            </div>
            <div className="date-step-card">
              <span className="date-step-label">Registration Closes</span>
              <span className="date-step-value">{EXAM_SCHEDULE.registrationCloses}</span>
              <p className="date-step-desc">Last date to register for the examination.</p>
            </div>
          </div>

          {/* Mock Exam 1 */}
          <div className="date-step teal-step">
            <div className="date-step-icon">
              <i className="fas fa-calendar-check"></i>
            </div>
            <div className="date-step-card">
              <span className="date-step-label">Mock Exam 1</span>
              <span className="date-step-value">{EXAM_SCHEDULE.mockExam1}</span>
              <p className="date-step-desc">Practice examination for all eligible classes.</p>
            </div>
          </div>

          {/* Final Exam */}
          <div className="date-step teal-step">
            <div className="date-step-icon">
              <i className="fas fa-calendar-check"></i>
            </div>
            <div className="date-step-card">
              <span className="date-step-label">Final Exam</span>
              <span className="date-step-value">{EXAM_SCHEDULE.finalExam}</span>
              <p className="date-step-desc">Online examination across South India.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Give Laurels Foundation Section - Full Width & Full Height Hero */}
      <section
        id="foundation"
        className="foundation-hero-full"
        style={{
          backgroundImage: `url('/STATES.png')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          height: '120vh',
        }}
      >
        <div className="foundation-hero-container">
          {/* Centered Main Card - MOVED UP */}
          <div className="foundation-main-card">
            <div className="foundation-card-text">
              <p className="header1">GIVE LAURELS<br></br></p>
              <p className="header2">FOUNDATION OF INDIA</p>
            </div>
          </div>

          {/* 5 Small Horizontal Cards with Centered Icons - PERFECTLY CENTERED */}
          <div className="small-cards-container">
            <div className="small-card">
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <img loading="lazy"
                  src="/AP.png"
                  alt="Andhra Pradesh"
                  className="small-card-icon"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://placehold.co/80x80/ffc107/white?text=AP';
                  }}
                />
              </div>
              <p className="state-name" style={{ color: '#059669' }}>ANDHRA PRADESH</p>
              <p className="state-language" style={{ color: '#1A56DB' }}>ఆంధ్రప్రదేశ్</p>
            </div>
            <div className="small-card">
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <img loading="lazy"
                  src="/TS.png"
                  alt="Telangana"
                  className="small-card-icon"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://placehold.co/80x80/ff6f00/white?text=TS';
                  }}
                />
              </div>
              <p className="state-name" style={{ color: '#059669' }}>TELANGANA</p>
              <p className="state-language" style={{ color: '#1A56DB' }}>తెలంగాణ</p>
            </div>
            <div className="small-card">
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <img loading="lazy"
                  src="/KA.png"
                  alt="Karnataka"
                  className="small-card-icon"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://placehold.co/80x80/1a237e/white?text=KA';
                  }}
                />
              </div>
              <p className="state-name" style={{ color: '#059669' }}>KARNATAKA</p>
              <p className="state-language" style={{ color: '#1A56DB' }}>ಕರ್ನಾಟಕ</p>
            </div>
            <div className="small-card">
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <img loading="lazy"
                  src="/KE.png"
                  alt="Kerala"
                  className="small-card-icon"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://placehold.co/80x80/ffc107/white?text=KL';
                  }}
                />
              </div>
              <p className="state-name" style={{ color: '#059669' }}>KERALA</p>
              <p className="state-language" style={{ color: '#1A56DB' }}>കേരളം</p>
            </div>
            <div className="small-card">
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <img loading="lazy"
                  src="/TN.png"
                  alt="Tamil Nadu"
                  className="small-card-icon"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://placehold.co/80x80/ff6f00/white?text=TN';
                  }}
                />
              </div>
              <p className="state-name" style={{ color: '#059669' }}>TAMIL NADU</p>
              <p className="state-language" style={{ color: '#1A56DB' }}>தமிழ்நாடு</p>
            </div>
          </div>
        </div>
      </section>

      {/* Scholarship Awards - Premium */}
      <section id="scholarships" className="awards-section">
        <div className="section-title">
          <div className="section-tag">🏆 Rewards &amp; Recognition</div>
          <h2 style={{ color: "#163A8C" }}>Scholarship Awards</h2>
          <div className="underline"></div>
          <p className="awards-subtitle">Compete at three levels — every level comes with real rewards.</p>
        </div>

        <div className="awards-grid">
          <div className="award-card gold-award">
            <span className="award-rank">🥇 Top Tier</span>
            <div className="award-icon"><i className="fas fa-trophy"></i></div>
            <h3>South India-Level Toppers</h3>
            <div className="award-amount">
              Up To <span className="rupee-symbol">₹</span>1,00,000
            </div>
            <p className="award-perks"><i className="fas fa-circle-check"></i> Scholarship + Memento + Certificate</p>
          </div>

          <div className="award-card silver-award">
            <span className="award-rank">🥈 State Tier</span>
            <div className="award-icon"><i className="fas fa-medal"></i></div>
            <h3>State-Level Toppers</h3>
            <div className="award-amount">
              Up To <span className="rupee-symbol">₹</span>50,000
            </div>
            <p className="award-perks"><i className="fas fa-circle-check"></i> Scholarship + Memento + Certificate</p>
          </div>

          <div className="award-card bronze-award">
            <span className="award-rank">🥉 District Tier</span>
            <div className="award-icon"><i className="fas fa-star"></i></div>
            <h3>District-Level Toppers</h3>
            <div className="award-amount">
              Up To <span className="rupee-symbol">₹</span>25,000
            </div>
            <p className="award-perks"><i className="fas fa-circle-check"></i> Scholarship + Memento + Certificate</p>
          </div>
        </div>

        {/* Scholarship Notes */}
        <div className="scholarship-notes">
          <div className="gtst-note-card">
            <i className="fas fa-tablet-screen-button"></i>
            <span>The Top <strong>100 Performers</strong> from each State will be honoured with <span className="gtst-note-highlight">TABLETS</span>.</span>
          </div>
          <div className="gtst-note-card">
            <i className="fas fa-venus"></i>
            <span><strong>30 Special Prizes</strong> for Girls in Each State to Promote Women's Empowerment.</span>
          </div>
        </div>
      </section>

      {/* Exam Highlights Section - New Colorful Design */}
      <section id="exam-highlights" className="exam-highlights-section">
        <div className="section-title">
          <div className="section-tag">✨ What Makes It Special</div>
          <h2>Exam Highlights</h2>
          <div className="underline"></div>
        </div>

        <div className="highlights">
          <div className="highlight-item">
            <div className="highlight-icon-wrap">
              <img loading="lazy" src="/complete_online_Exam.jpg" alt="Complete Online Exam" className="highlight-icon-img" />
            </div>
            <h4>Completely Online<br />Examination</h4>
          </div>
          <div className="highlight-item">
            <div className="highlight-icon-wrap">
              <img loading="lazy" src="/South_India_State_District_Levels.jpg" alt="South India, State & District Levels" className="highlight-icon-img" />
            </div>
            <h4>South India, State<br />&amp; District Levels</h4>
          </div>
          <div className="highlight-item">
            <div className="highlight-icon-wrap">
              <img loading="lazy" src="/concept_based_learning.jpg" alt="Concept Based Learning" className="highlight-icon-img" />
            </div>
            <h4>Concept-Based<br />Learning</h4>
          </div>
          <div className="highlight-item">
            <div className="highlight-icon-wrap">
              <img loading="lazy" src="/Enhance_Analytical.jpg" alt="Enhance Analytical Thinking" className="highlight-icon-img" />
            </div>
            <h4>Enhance Analytical<br />Thinking</h4>
          </div>
          <div className="highlight-item">
            <div className="highlight-icon-wrap">
              <img loading="lazy" src="/Skilldevelopment.jpg" alt="Prepare for Higher Level Competitive Exams" className="highlight-icon-img" />
            </div>
            <h4>Prepare for Higher-Level<br />Competitive Exams</h4>
          </div>
        </div>
      </section>

      {/* Syllabus Section */}
      <section className="syllabus-section">
        <div className="section-title">
          <div className="section-tag">📚 Curriculum</div>
          <h2 style={{ color: '#163A8C' }}>GTST+ Syllabus</h2>
          <div className="underline"></div>
          <p style={{ color: '#4B5563', fontSize: 'clamp(14px, 1.1vw, 1.1rem)' }}>
            Select your class to view or download the syllabus
          </p>
        </div>

        <div className="syllabus-class-section">
          <div className="syllabus-subject-grid">
            <div className="syllabus-subject-card">
              <span className="subject-icon-wrap subject-icon-blue"><span className="subject-icon">📖</span></span>
              <h4>English</h4>
            </div>
            <div className="syllabus-subject-card">
              <span className="subject-icon-wrap subject-icon-green"><span className="subject-icon">🔬</span></span>
              <h4>Science</h4>
            </div>
            <div className="syllabus-subject-card">
              <span className="subject-icon-wrap subject-icon-orange"><span className="subject-icon">🧮</span></span>
              <h4>Mathematics</h4>
            </div>
            <div className="syllabus-subject-card">
              <span className="subject-icon-wrap subject-icon-purple"><span className="subject-icon">🧠</span></span>
              <h4>Reasoning</h4>
            </div>
          </div>

          <div className="class-selector">
            <div className="class-buttons">
              {['6', '7', '8', '9'].map((classNum) => (
                <button
                  key={classNum}
                  onClick={() => setSelectedClass(classNum)}
                  style={{
                    padding: 'clamp(10px, 1vw, 14px) clamp(20px, 2vw, 30px)',
                    background: selectedClass === classNum ? '#2563EB' : 'transparent',
                    color: selectedClass === classNum ? '#ffffff' : '#163A8C',
                    border: `2px solid #2563EB`,
                    borderRadius: '50px',
                    fontSize: 'clamp(13px, 1.1vw, 16px)',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    boxShadow: selectedClass === classNum ? '0 8px 25px rgba(37, 99, 235, 0.3)' : 'none',
                    minWidth: 'clamp(80px, 10vw, 120px)'
                  }}
                >
                  Class {classNum}
                </button>
              ))}
            </div>
          </div>

          <div className="syllabus-actions">
            <button
              className="view-btn"
              onClick={handleViewSyllabus}
              style={{
                padding: 'clamp(12px, 1.2vw, 16px) clamp(24px, 2.5vw, 40px)',
                background: 'linear-gradient(135deg, #1E3A8A, #2563EB)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '50px',
                fontSize: 'clamp(14px, 1.2vw, 18px)',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 8px 25px rgba(37, 99, 235, 0.3)',
                marginRight: 'clamp(8px, 1vw, 15px)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '12px'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-3px)';
                e.target.style.boxShadow = '0 12px 35px rgba(37, 99, 235, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 8px 25px rgba(37, 99, 235, 0.3)';
              }}
            >
              <span>👁️</span> View Syllabus
            </button>

            <button
              className="download-btn"
              onClick={handleDownloadSyllabus}
              style={{
                padding: 'clamp(12px, 1.2vw, 16px) clamp(24px, 2.5vw, 40px)',
                background: 'linear-gradient(135deg, #059669, #10B981)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '50px',
                fontSize: 'clamp(14px, 1.2vw, 18px)',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 8px 25px rgba(5, 150, 105, 0.3)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '12px'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-3px)';
                e.target.style.boxShadow = '0 12px 35px rgba(5, 150, 105, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 8px 25px rgba(5, 150, 105, 0.3)';
              }}
            >
              <span>📥</span> Download Syllabus
            </button>
          </div>

          <div className="syllabus-info" style={{
            marginTop: '30px',
            padding: 'clamp(18px, 1.8vw, 24px)',
            background: 'linear-gradient(135deg, #EFF6FF, #DBEAFE)',
            border: '1px solid #bfdbfe',
            borderRadius: '18px',
            textAlign: 'center'
          }}>
            <p style={{
              margin: '0',
              color: '#163A8C',
              fontSize: 'clamp(16px, 1.5vw, 20px)',
              fontWeight: '700'
            }}>
              📚 {syllabusData[selectedClass].className} Syllabus - GTST+ Competitive Exam
            </p>
            <p style={{
              margin: '8px 0 0 0',
              color: '#4B5563',
              fontSize: 'clamp(12px, 1vw, 15px)'
            }}>
              Based on NCERT Curriculum & Related ACADEMIC SYLLABUS for all students
            </p>
            <p style={{
              margin: '5px 0 0 0',
              color: '#6B7280',
              fontSize: 'clamp(11px, 0.9vw, 14px)'
            }}>
              Click "View Syllabus" to open it in a new tab, or click "Download Syllabus" to save the PDF.
            </p>
          </div>
        </div>
      </section>

      {/* ===== ELIGIBILITY SECTION - WHITE CARDS WITH COLORFUL ACCENTS ===== */}
      <section className="eligibility-section">
        <div className="gtst-eligibility-container">
          <div id="eligibility" className="section-title">
            <div className="section-tag">✅ Who Can Apply</div>
            <h2 style={{ color: '#163A8C' }}>Eligibility</h2>
            <div className="underline"></div>
            <p className="eligibility-subtitle">Everything you need to know before you register.</p>
          </div>

          <div className="eligibility-grid">
            {/* Card 1 - Eligible Students (Blue Accent) */}
            <div className="eligibility-card card-1">
              <div className="card-accent blue-accent"></div>
              <div className="card-icon-wrapper blue-icon">
                <i className="fas fa-user-graduate"></i>
              </div>
              <h3>Eligible Students</h3>
              <p>Students currently studying in Classes VI to IX from any recognized board can apply.</p>
            </div>

            {/* Card 2 - NCERT Curriculum (Green Accent) */}
            <div className="eligibility-card card-2">
              <div className="card-accent green-accent"></div>
              <div className="card-icon-wrapper green-icon">
                <i className="fas fa-book-open"></i>
              </div>
              <h3>NCERT Curriculum</h3>
              <p>The examination is based on the latest NCERT curriculum and concepts.</p>
            </div>

            {/* Card 3 - Online Examination (Orange Accent) */}
            <div className="eligibility-card card-3">
              <div className="card-accent orange-accent"></div>
              <div className="card-icon-wrapper orange-icon">
                <i className="fas fa-laptop"></i>
              </div>
              <h3>Online Examination</h3>
              <p>Attend the examination online using a mobile phone, tablet, laptop, or desktop computer.</p>
            </div>

            {/* Card 4 - Scholarship Awards (Pink Accent) */}
            <div className="eligibility-card card-4">
              <div className="card-accent pink-accent"></div>
              <div className="card-icon-wrapper pink-icon">
                <i className="fas fa-award"></i>
              </div>
              <h3>Scholarship Awards</h3>
              <p>Top-performing students receive scholarships, awards, certificates, and recognition.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== WHY GTST+ SECTION ===== */}
      <section className="why-gtst-section">
        <div className="why-gtst-container">
          <div className="section-title">
            <div className="section-tag">💡 Why Choose Us</div>
            <h2 style={{ color: '#163A8C' }}>Why GTST+?</h2>
            <div className="underline"></div>
            <p style={{ color: '#4B5563', fontSize: 'clamp(14px, 1.1vw, 1.1rem)' }}>More Than an Exam — Building Confidence, Inspiring Excellence, and Shaping Future Success</p>
          </div>
          <div className="why-premium-grid">
            <div className="why-premium-card blue-premium">
              <div className="why-premium-icon"><span>💪</span></div>
              <h3>Confidence Builder</h3>
              <p>Builds confidence for future competitive exams such as JEE, NEET, and Olympiads.</p>
            </div>
            <div className="why-premium-card orange-premium">
              <div className="why-premium-icon"><span>🏆</span></div>
              <h3>Competitive Spirit</h3>
              <p>Creates a healthy competitive spirit through state- and district-level recognition.</p>
            </div>
            <div className="why-premium-card green-premium">
              <div className="why-premium-icon"><span>📚</span></div>
              <h3>Academic Excellence</h3>
              <p>Encourages deeper subject understanding and rewards excellence.</p>
            </div>
            <div className="why-premium-card pink-premium">
              <div className="why-premium-icon"><span>🚀</span></div>
              <h3>Future Ready</h3>
              <p>Prepares students for future scholastic challenges through time-bound, high-stakes online assessments.</p>
            </div>
            <div className="why-premium-card purple-premium">
              <div className="why-premium-icon"><span>💰</span></div>
              <h3>Up to ₹1 Lakh in Scholarships</h3>
              <p>Scholarships up to <span className="rupee-symbol">₹</span>1,00,000 for top performers across South India.</p>
            </div>
            <div className="why-premium-card blue-premium">
              <div className="why-premium-icon"><span>📈</span></div>
              <h3>Performance Insights</h3>
              <p>Provides detailed score analysis and performance reports, enabling students, parents, and teachers to identify strengths, improve weak areas, and plan future learning effectively.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CTA BOX - GREEN COLOR COMBINATION ===== */}
      <div className="cta-box" style={{
        background: 'linear-gradient(135deg, #0B6B3A 0%, #1A8A4A 50%, #2E7D32 100%)',
        color: 'white',
        padding: 'clamp(30px, 4vw, 50px) clamp(20px, 3vw, 30px)',
        textAlign: 'center',
        borderRadius: 'clamp(20px, 2.5vw, 35px)',
        margin: 'clamp(30px, 4vw, 50px) auto',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 10px 40px rgba(11, 107, 58, 0.3)',
        maxWidth: '1200px'
      }}>
        {/* Floating Circles - Green Theme */}
        <div style={{
          position: 'absolute',
          width: 'clamp(150px, 20vw, 300px)',
          height: 'clamp(150px, 20vw, 300px)',
          background: 'rgba(255,255,255,0.06)',
          borderRadius: '50%',
          top: '-150px',
          right: '-100px',
          pointerEvents: 'none'
        }}></div>

        <div style={{
          position: 'absolute',
          width: 'clamp(100px, 15vw, 200px)',
          height: 'clamp(100px, 15vw, 200px)',
          background: 'rgba(255,255,255,0.04)',
          borderRadius: '50%',
          bottom: '-100px',
          left: '-80px',
          pointerEvents: 'none'
        }}></div>

        <div style={{
          position: 'absolute',
          width: 'clamp(80px, 10vw, 150px)',
          height: 'clamp(80px, 10vw, 150px)',
          background: 'rgba(255,255,255,0.03)',
          borderRadius: '50%',
          top: '50%',
          left: '30%',
          pointerEvents: 'none'
        }}></div>

        <div style={{
          position: 'absolute',
          width: 'clamp(60px, 8vw, 100px)',
          height: 'clamp(60px, 8vw, 100px)',
          background: 'rgba(255,255,255,0.05)',
          borderRadius: '50%',
          bottom: '30%',
          right: '20%',
          pointerEvents: 'none'
        }}></div>

        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(255,255,255,0.15)',
          border: '1px solid rgba(255,255,255,0.3)',
          color: 'white',
          fontSize: 'clamp(11px, 1vw, 13px)',
          fontWeight: 700,
          letterSpacing: '1px',
          textTransform: 'uppercase',
          padding: '6px 18px',
          borderRadius: '30px',
          marginBottom: '18px',
          position: 'relative',
          zIndex: 2
        }}>
          <span className="cta-pulse-dot"></span> Limited Time Offer
        </div>

        <h2 style={{ color: 'white', position: 'relative', zIndex: 2, fontSize: 'clamp(20px, 2.8vw, 32px)', fontWeight: '700', margin: 0 }}>
          ⏰ HURRY UP! <span style={{ color: '#FFD700' }}>REGISTRATION CLOSING SOON</span>
        </h2>

        <div className="cta-countdown" style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 'clamp(12px, 2vw, 30px)',
          marginTop: '30px',
          flexWrap: 'wrap',
          position: 'relative',
          zIndex: 2
        }}>
          <div className="countdown-block" style={{
            background: 'rgba(255,255,255,0.12)',
            backdropFilter: 'blur(10px)',
            padding: 'clamp(10px, 1.2vw, 15px) clamp(15px, 1.8vw, 25px)',
            borderRadius: '18px',
            minWidth: 'clamp(65px, 7vw, 85px)',
            border: '1px solid rgba(255,255,255,0.15)',
            boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
          }}>
            <span className="countdown-number" id="days" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', fontWeight: '800', display: 'block', color: 'white' }}>00</span>
            <span className="countdown-label" style={{ fontSize: 'clamp(11px, 1vw, 14px)', opacity: '0.8', color: 'white' }}>Days</span>
          </div>
          <div className="countdown-block" style={{
            background: 'rgba(255,255,255,0.12)',
            backdropFilter: 'blur(10px)',
            padding: 'clamp(10px, 1.2vw, 15px) clamp(15px, 1.8vw, 25px)',
            borderRadius: '18px',
            minWidth: 'clamp(65px, 7vw, 85px)',
            border: '1px solid rgba(255,255,255,0.15)',
            boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
          }}>
            <span className="countdown-number" id="hours" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', fontWeight: '800', display: 'block', color: 'white' }}>00</span>
            <span className="countdown-label" style={{ fontSize: 'clamp(11px, 1vw, 14px)', opacity: '0.8', color: 'white' }}>Hours</span>
          </div>
          <div className="countdown-block" style={{
            background: 'rgba(255,255,255,0.12)',
            backdropFilter: 'blur(10px)',
            padding: 'clamp(10px, 1.2vw, 15px) clamp(15px, 1.8vw, 25px)',
            borderRadius: '18px',
            minWidth: 'clamp(65px, 7vw, 85px)',
            border: '1px solid rgba(255,255,255,0.15)',
            boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
          }}>
            <span className="countdown-number" id="minutes" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', fontWeight: '800', display: 'block', color: 'white' }}>00</span>
            <span className="countdown-label" style={{ fontSize: 'clamp(11px, 1vw, 14px)', opacity: '0.8', color: 'white' }}>Minutes</span>
          </div>
          <div className="countdown-block" style={{
            background: 'rgba(255,255,255,0.12)',
            backdropFilter: 'blur(10px)',
            padding: 'clamp(10px, 1.2vw, 15px) clamp(15px, 1.8vw, 25px)',
            borderRadius: '18px',
            minWidth: 'clamp(65px, 7vw, 85px)',
            border: '1px solid rgba(255,255,255,0.15)',
            boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
          }}>
            <span className="countdown-number" id="seconds" style={{ fontSize: 'clamp(28px, 3.5vw, 40px)', fontWeight: '800', display: 'block', color: 'white' }}>00</span>
            <span className="countdown-label" style={{ fontSize: 'clamp(11px, 1vw, 14px)', opacity: '0.8', color: 'white' }}>Seconds</span>
          </div>
        </div>

        <div className="cta-benefits" style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 'clamp(15px, 2vw, 30px)',
          margin: '25px 0',
          flexWrap: 'wrap',
          position: 'relative',
          zIndex: 2
        }}>
          <span style={{ color: 'white', fontSize: 'clamp(13px, 1.1vw, 16px)', fontWeight: '500' }}>
            <i className="fas fa-gem" style={{ color: '#FFD700', marginRight: '8px' }}></i>
            Win up to <span className="rupee-symbol">₹</span>1,00,000
          </span>
          <span style={{ color: 'white', fontSize: 'clamp(13px, 1.1vw, 16px)', fontWeight: '500' }}>
            <i className="fas fa-certificate" style={{ color: '#FFD700', marginRight: '8px' }}></i>
            E-Certificates for All Participants
          </span>
          <span style={{ color: 'white', fontSize: 'clamp(13px, 1.1vw, 16px)', fontWeight: '500' }}>
            <i className="fas fa-globe" style={{ color: '#FFD700', marginRight: '8px' }}></i>
            South India–Level Competition
          </span>
        </div>

        <Link to="/signup" className="btn-register-attractive" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '15px',
          background: 'linear-gradient(135deg, #FFD700, #F9A825)',
          color: '#0B6B3A',
          padding: 'clamp(14px, 1.5vw, 18px) clamp(30px, 3.5vw, 45px)',
          fontSize: 'clamp(16px, 1.3vw, 1.4rem)',
          fontWeight: '700',
          borderRadius: '60px',
          textDecoration: 'none',
          margin: '20px 0',
          transition: 'all 0.3s ease',
          boxShadow: '0 10px 30px rgba(255, 215, 0, 0.3)',
          border: 'none',
          cursor: 'pointer',
          position: 'relative',
          zIndex: 2,
          letterSpacing: '1px'
        }}
        onMouseEnter={(e) => {
          e.target.style.transform = 'scale(1.05)';
          e.target.style.boxShadow = '0 15px 40px rgba(255, 215, 0, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'scale(1)';
          e.target.style.boxShadow = '0 10px 30px rgba(255, 215, 0, 0.3)';
        }}>
          <i className="fas fa-arrow-right" style={{ transition: 'transform 0.3s' }}
             onMouseEnter={(e) => e.target.style.transform = 'translateX(5px)'}
             onMouseLeave={(e) => e.target.style.transform = 'translateX(0)'}></i>
          SIGNUP NOW
        </Link>

        {/* ===== NARROWER PROFESSIONAL DATE BOXES ===== */}
        <div className="cta-dates-box">
          {/* Registration Box */}
          <div className="date-box">
            <div className="date-icon-wrapper">
              <i className="fas fa-calendar-alt"></i>
            </div>
            <div className="date-divider"></div>
            <div className="date-text">
              <span className="date-title">Registration Closes</span>
              <span className="date-strong">{EXAM_SCHEDULE.registrationCloses}</span>
            </div>
          </div>

          {/* Exam Box */}
          <div className="date-box">
            <div className="date-icon-wrapper">
              <i className="fas fa-clock"></i>
            </div>
            <div className="date-divider"></div>
            <div className="date-text">
              <span className="date-title">Final Exam</span>
              <span className="date-strong">{EXAM_SCHEDULE.finalExam}</span>
            </div>
          </div>
        </div>
      </div>

      {/* CSS Styles - Fully Responsive */}
      <style>{`
        /* ===== RESET & BASE ===== */
        * {
          box-sizing: border-box;
        }

        /* ===== HERO SECTION ===== */
        .gtst-hero {
          padding: clamp(94px, 10vw, 122px) 5% clamp(26px, 3.5vw, 40px);
          background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
          overflow: hidden;
          position: relative;
        }

        .gtst-hero-inner {
          max-width: 1280px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          gap: clamp(24px, 4vw, 48px);
          align-items: center;
        }

        @media (max-width: 992px) {
          .gtst-hero-inner {
            grid-template-columns: 1fr;
          }
          .gtst-hero-visual {
            order: -1;
            max-width: 380px;
            margin: 0 auto;
          }
        }

        .gtst-hero-logo {
          display: block;
          height: clamp(38px, 5vw, 54px);
          width: auto;
          object-fit: contain;
          margin-bottom: 16px;
        }

        .gtst-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #eaf2ff;
          color: #1d4ed8;
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          padding: 7px 16px;
          border-radius: 30px;
          margin-bottom: 14px;
        }

        .gtst-hero-title {
          font-family: 'Noto Sans', sans-serif;
          font-size: clamp(1.9rem, 3.8vw, 2.75rem);
          font-weight: 800;
          color: #0f172a;
          line-height: 1.1;
          margin: 0 0 12px;
          letter-spacing: -0.02em;
        }

        .gtst-hero-title-accent {
          color: #2563eb;
        }

        .gtst-hero-subtitle {
          font-size: clamp(0.92rem, 1.15vw, 1.05rem);
          color: #475569;
          margin: 0 0 14px;
          line-height: 1.5;
        }

        .gtst-hero-subtitle strong {
          color: #1e293b;
          font-weight: 700;
        }

        .gtst-hero-features {
          display: flex;
          flex-wrap: wrap;
          column-gap: 22px;
          row-gap: 8px;
          margin-bottom: 16px;
        }

        .gtst-hero-features span {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 0.85rem;
          font-weight: 600;
          color: #475569;
        }

        .gtst-hero-features i {
          color: #2563eb;
        }

        .gtst-hero-award-card {
          background: #ffffff;
          border: 1px solid #edf2f7;
          border-radius: 20px;
          padding: clamp(14px, 1.6vw, 18px);
          box-shadow: 0 15px 40px rgba(15, 23, 42, 0.06);
          margin-bottom: 16px;
        }

        .gtst-hero-award-header {
          text-align: center;
          font-weight: 800;
          font-size: 0.92rem;
          color: #0f172a;
          margin-bottom: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .gtst-hero-award-header i {
          color: #f59e0b;
        }

        .gtst-hero-award-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          padding-bottom: 10px;
          border-bottom: 1px dashed #e2e8f0;
          margin-bottom: 10px;
        }

        .gtst-hero-award-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 3px;
        }

        .gtst-hero-award-item i {
          font-size: 1.1rem;
          margin-bottom: 2px;
        }

        .gtst-hero-award-label {
          font-size: 0.66rem;
          font-weight: 700;
          text-transform: uppercase;
          color: #64748b;
          letter-spacing: 0.3px;
          line-height: 1.3;
        }

        .gtst-hero-award-sub {
          font-size: 0.68rem;
          color: #94a3b8;
        }

        .gtst-hero-award-amount {
          font-size: clamp(0.95rem, 1.4vw, 1.1rem);
          font-weight: 800;
          white-space: nowrap;
        }

        .gtst-hero-girls-banner {
          background: #eaf2ff;
          color: #1d4ed8;
          font-size: 0.8rem;
          font-weight: 600;
          padding: 10px 16px;
          border-radius: 30px;
          text-align: center;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          line-height: 1.4;
        }

        .gtst-hero-cta-row {
          display: flex;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 16px;
        }

        .gtst-hero-btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          color: white;
          padding: 11px 26px;
          border-radius: 12px;
          font-weight: 700;
          font-size: 0.92rem;
          text-decoration: none;
          box-shadow: 0 10px 24px rgba(37, 99, 235, 0.3);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }

        .gtst-hero-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 30px rgba(37, 99, 235, 0.4);
        }

        .gtst-hero-btn-secondary {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          background: white;
          color: #1e293b;
          border: 1.5px solid #e2e8f0;
          padding: 11px 22px;
          border-radius: 12px;
          font-weight: 700;
          font-size: 0.92rem;
          text-decoration: none;
          transition: all 0.3s ease;
        }

        .gtst-hero-btn-secondary:hover {
          border-color: #2563eb;
          color: #2563eb;
        }

        .gtst-hero-trust-bar {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          background: #f8fafc;
          border: 1px solid #edf2f7;
          border-radius: 16px;
          padding: 12px 18px;
        }

        .gtst-hero-trust-bar > div {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.76rem;
          font-weight: 600;
          color: #475569;
          flex: 1 1 auto;
          white-space: nowrap;
        }

        .gtst-hero-trust-bar i {
          color: #2563eb;
        }

        @media (max-width: 560px) {
          .gtst-hero-trust-bar > div {
            white-space: normal;
            flex: 1 1 45%;
          }
        }

        /* Right Visual */
        .gtst-hero-visual {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 280px;
        }

        .gtst-hero-visual-blob {
          position: absolute;
          width: 92%;
          height: 92%;
          background: linear-gradient(135deg, #eaf2ff, #f3e8ff);
          border-radius: 50%;
          z-index: 0;
        }

        .gtst-hero-photo-frame {
          position: relative;
          z-index: 1;
          width: 86%;
          border-radius: 28px;
          overflow: hidden;
          box-shadow: 0 25px 60px rgba(15, 23, 42, 0.15);
          border: 6px solid white;
        }

        .gtst-hero-photo-frame img {
          width: 100%;
          height: auto;
          display: block;
        }

        .gtst-hero-caption {
          position: absolute;
          top: 4%;
          left: 2%;
          font-family: 'Caveat', cursive;
          font-weight: 700;
          font-size: clamp(1.3rem, 2.2vw, 1.7rem);
          color: #0f172a;
          z-index: 2;
          line-height: 1.3;
          transform: rotate(-4deg);
          pointer-events: none;
        }

        .gtst-doodle {
          position: absolute;
          z-index: 2;
          opacity: 0.55;
          pointer-events: none;
        }

        .gtst-doodle-camera {
          top: 10%;
          right: 6%;
        }

        .gtst-doodle-star {
          bottom: 14%;
          left: 2%;
        }

        @media (max-width: 992px) {
          .gtst-hero-caption {
            top: -6%;
            left: 4%;
          }
          .gtst-doodle-camera {
            top: -4%;
            right: 2%;
          }
        }

        /* ===== IMPORTANT DATES ===== */
        .important-dates-section {
          padding: clamp(50px, 6vw, 80px) 5%;
          background: linear-gradient(180deg, #f8fafc 0%, #eef2fb 100%);
          text-align: center;
        }

        .section-tag {
          display: inline-block;
          background: #eef3fb;
          color: #2b529a;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 1.2px;
          padding: 6px 20px;
          border-radius: 30px;
          text-transform: uppercase;
          margin-bottom: 14px;
        }

        .trusted-title {
          font-size: clamp(24px, 3vw, 38px);
          font-weight: 800;
          color: #163a8c;
          margin: 0 0 10px 0;
          letter-spacing: -0.01em;
        }

        .important-dates-subtitle {
          color: #64748b;
          font-size: clamp(14px, 1.2vw, 16px);
          max-width: 560px;
          margin: 14px auto 50px;
        }

        .dates-timeline {
          max-width: 1100px;
          margin: 0 auto;
          display: flex;
          justify-content: center;
          align-items: flex-start;
          gap: 0;
          position: relative;
        }

        .date-step {
          flex: 1 1 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          position: relative;
          padding: 0 20px;
        }

        /* Connecting line between steps (desktop) */
        .date-step:not(:last-child)::after {
          content: '';
          position: absolute;
          top: 34px;
          left: 60%;
          width: 80%;
          height: 2px;
          background: repeating-linear-gradient(90deg, #cbd5e1 0, #cbd5e1 6px, transparent 6px, transparent 12px);
          z-index: 0;
        }

        .date-step-icon {
          width: 68px;
          height: 68px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
          color: white;
          margin-bottom: 22px;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
          position: relative;
          z-index: 1;
          flex-shrink: 0;
        }

        .orange-step .date-step-icon { background: linear-gradient(135deg, #ff8a00, #ff6200); }
        .purple-step .date-step-icon { background: linear-gradient(135deg, #a855f7, #7e22ce); }
        .teal-step .date-step-icon { background: linear-gradient(135deg, #14b8a6, #0d9488); }

        .date-step-card {
          background: #ffffff;
          border-radius: 20px;
          border: 1px solid #edf2f7;
          padding: 24px 20px;
          width: 100%;
          max-width: 280px;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.05);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .date-step:hover .date-step-card {
          transform: translateY(-6px);
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.1);
        }

        .date-step-label {
          font-size: 0.8rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #64748b;
        }

        .date-step-value {
          font-size: clamp(1.1rem, 1.6vw, 1.35rem);
          font-weight: 800;
          color: #0f172a;
        }

        .date-step-desc {
          font-size: 0.88rem;
          color: #64748b;
          line-height: 1.5;
          margin: 4px 0 0;
        }

        @media (max-width: 900px) {
          .dates-timeline {
            flex-direction: column;
            align-items: center;
            gap: 34px;
          }

          .date-step {
            width: 100%;
            max-width: 320px;
          }

          .date-step:not(:last-child)::after {
            top: auto;
            bottom: -22px;
            left: 50%;
            transform: translateX(-50%);
            width: 2px;
            height: 22px;
            background: repeating-linear-gradient(180deg, #cbd5e1 0, #cbd5e1 6px, transparent 6px, transparent 12px);
          }
        }
        /* ===== FOUNDATION SECTION ===== */
        .foundation-hero-full {
          width: 100%;
          min-height: 100vh;
          height: auto;
          background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
          position: relative;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(30px, 4vw, 60px) 0;
        }

        .foundation-hero-container {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 0;
          margin: 0;
          padding-top: clamp(30px, 5vw, 80px);
        }

        .foundation-main-card {
          background: transparent;
          text-align: center;
          animation: fadeInUp 0.6s ease-out;
          max-width: 90%;
          margin-bottom: clamp(20px, 3vw, 40px);
          margin-top: 0;
          padding-top: 0;
        }

        .foundation-card-text {
          margin-top: clamp(60px, 15vw, 225px);
          color: navy;
          font-weight: 600;
          letter-spacing: 1px;
          text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
          text-align: center;
          padding: 0 clamp(12px, 3vw, 20px);
        }

        @media (max-width: 768px) {
          .foundation-card-text {
            margin-top: clamp(80px, 15vw, 120px);
          }
        }

        @media (max-width: 480px) {
          .foundation-card-text {
            margin-top: clamp(50px, 12vw, 80px);
            letter-spacing: 0.5px;
          }
        }

        .header1, .header2 {
          margin: 0;
          line-height: 1.2;
        }

        .header1 {
          font-size: clamp(2.1rem, 7vw, 6.5rem);
        }

        .header2 {
          font-size: clamp(1.15rem, 4vw, 3.8rem);
          margin-top: clamp(4px, 1vw, 10px);
        }

        .small-cards-container {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: clamp(8px, 1.5vw, 20px);
          flex-wrap: wrap;
          width: 100%;
          max-width: 1400px;
          margin: 0 auto;
          padding: 0 clamp(10px, 2vw, 20px);
        }

        .small-card {
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(10px);
          border-radius: 15px;
          padding: clamp(8px, 1.2vw, 15px) clamp(10px, 1.5vw, 20px);
          text-align: center;
          transition: all 0.3s ease;
          cursor: pointer;
          width: clamp(110px, 15vw, 200px);
          flex: 0 0 auto;
          border: 1px solid rgba(230, 255, 7, 0.3);
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        @media (max-width: 768px) {
          .small-card {
            width: clamp(110px, 18vw, 140px);
            padding: clamp(8px, 1vw, 12px);
          }
        }

        @media (max-width: 480px) {
          .small-card {
            width: clamp(80px, 25vw, 110px);
            padding: clamp(6px, 1.5vw, 10px);
            border-radius: 10px;
          }
        }

        .small-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 15px 30px rgba(0, 0, 0, 0.2);
          background: rgba(255, 255, 255, 1);
          border-color: #ffc107;
        }

        .small-card-icon {
          width: auto;
          height: clamp(45px, 8vw, 100px);
          display: block;
          margin: 0 auto;
        }

        @media (max-width: 768px) {
          .small-card-icon {
            height: clamp(40px, 7vw, 60px);
          }
        }

        @media (max-width: 480px) {
          .small-card-icon {
            height: clamp(30px, 6vw, 45px);
          }
        }

        .state-name {
          color: #059669;
          font-weight: 700;
          font-size: clamp(0.5rem, 0.8vw, 0.9rem);
          margin: 8px 0 4px 0;
          text-shadow: 0 1px 2px rgba(26, 86, 219, 0.1);
        }

        .state-language {
          color: #1A56DB;
          font-weight: 700;
          font-size: clamp(0.5rem, 0.8vw, 0.9rem);
          margin: 0;
          text-shadow: 0 1px 2px rgba(5, 150, 105, 0.1);
        }

        @media (max-width: 768px) {
          .state-name, .state-language {
            font-size: clamp(0.5rem, 0.7vw, 0.65rem);
            white-space: normal;
          }
        }

        @media (max-width: 480px) {
          .state-name, .state-language {
            font-size: clamp(0.4rem, 0.6vw, 0.55rem);
            white-space: normal;
          }
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(40px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* ===== FEE SECTION ===== */
        .fee-section {
          padding: clamp(40px, 5vw, 60px) clamp(10px, 5vw, 10%);
          background: #f5f7fa;
        }

        .fee-cols {
          display: flex;
          justify-content: center;
          gap: clamp(20px, 4vw, 48px);
          flex-wrap: wrap;
          margin-top: 40px;
        }

        .fee-col {
          flex: 1;
          min-width: clamp(250px, 30vw, 300px);
          max-width: clamp(350px, 40vw, 450px);
          text-align: center;
        }

        @media (max-width: 768px) {
          .fee-col {
            min-width: clamp(220px, 40vw, 280px);
            max-width: 380px;
          }
        }

        @media (max-width: 480px) {
          .fee-col {
            min-width: unset;
            width: 90%;
            max-width: 380px;
          }
          .fee-cols {
            flex-direction: column;
            align-items: center;
            gap: 36px;
          }
        }

        .fee-image {
          width: 100%;
          height: auto;
          display: block;
          border-radius: 30px;
          transition: transform 0.3s ease;
        }

        .fee-col:hover .fee-image {
          transform: scale(1.02);
        }

        /* ===== AWARDS SECTION ===== */
        .awards-section {
          padding: clamp(50px, 6vw, 90px) 5%;
          background: linear-gradient(180deg, #f7faf7 0%, #eef7f0 100%);
          position: relative;
          overflow: hidden;
          text-align: center;
        }

        .awards-subtitle {
          color: #64748b;
          font-size: clamp(14px, 1.2vw, 16px);
          max-width: 560px;
          margin: 14px auto 0;
        }

        .awards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(clamp(260px, 28vw, 320px), 1fr));
          gap: clamp(22px, 2.5vw, 32px);
          margin-top: clamp(36px, 4vw, 56px);
          position: relative;
          z-index: 2;
        }

        @media (max-width: 768px) {
          .awards-grid {
            grid-template-columns: 1fr 1fr;
            gap: 22px;
          }
        }

        @media (max-width: 560px) {
          .awards-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }
        }

        .award-card {
          background: #ffffff;
          border-radius: 26px;
          padding: clamp(28px, 3vw, 40px) clamp(20px, 2.5vw, 30px);
          text-align: center;
          box-shadow: 0 15px 35px rgba(15, 23, 42, 0.06);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          position: relative;
          overflow: hidden;
          border: 1px solid #edf2f7;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .award-card:hover {
          transform: translateY(-10px);
          box-shadow: 0 25px 55px rgba(15, 23, 42, 0.14);
        }

        .award-card::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 6px;
        }

        .gold-award::before { background: linear-gradient(90deg, #FFD700, #FF8C00); }
        .silver-award::before { background: linear-gradient(90deg, #9CA3AF, #4B5563); }
        .bronze-award::before { background: linear-gradient(90deg, #D97706, #92400E); }

        .award-rank {
          display: inline-block;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.6px;
          text-transform: uppercase;
          padding: 4px 14px;
          border-radius: 20px;
          margin-bottom: 18px;
          background: #f1f5f9;
          color: #475569;
        }

        .award-icon {
          width: clamp(68px, 6vw, 88px);
          height: clamp(68px, 6vw, 88px);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: clamp(28px, 3vw, 38px);
          color: #fff;
          margin-bottom: 22px;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.15);
        }

        .gold-award .award-icon { background: linear-gradient(135deg, #FFD700, #FF8C00); }
        .silver-award .award-icon { background: linear-gradient(135deg, #CBD5E1, #64748B); }
        .bronze-award .award-icon { background: linear-gradient(135deg, #D97706, #7C2D12); }

        .award-card h3 {
          color: #163A8C;
          font-size: clamp(17px, 1.7vw, 22px);
          margin-bottom: 14px;
          font-weight: 700;
        }

        .award-amount {
          font-size: clamp(26px, 3.2vw, 42px);
          font-weight: 800;
          color: #2d3a9a;
          margin: 4px 0 18px;
          white-space: nowrap;
        }

        @media (max-width: 480px) {
          .award-amount {
            font-size: clamp(22px, 6vw, 30px);
            white-space: normal;
          }
        }

        .award-perks {
          color: #16a34a;
          background: #f0fdf4;
          border: 1px solid #dcfce7;
          border-radius: 30px;
          padding: 8px 16px;
          font-size: clamp(12.5px, 1.1vw, 14px);
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .rupee-symbol {
          font-family: 'Noto Sans', sans-serif;
        }

        .scholarship-notes {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 18px;
          max-width: 900px;
          margin: clamp(34px, 4vw, 48px) auto 0;
          position: relative;
          z-index: 2;
        }

        .gtst-note-card {
          flex: 1 1 320px;
          display: flex;
          align-items: center;
          gap: 14px;
          background: #ffffff;
          border: 1px solid #edf2f7;
          border-radius: 18px;
          padding: 18px 22px;
          text-align: left;
          box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
          color: #334155;
          font-size: clamp(13.5px, 1.1vw, 15px);
          line-height: 1.5;
        }

        .gtst-note-card i {
          flex-shrink: 0;
          width: 42px;
          height: 42px;
          border-radius: 50%;
          background: linear-gradient(135deg, #a855f7, #6d28d9);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
        }

        .gtst-note-highlight {
          background: #fef3c7;
          color: #92400e;
          padding: 2px 8px;
          border-radius: 6px;
          font-weight: 700;
        }

        /* ===== EXAM HIGHLIGHTS ===== */
        .exam-highlights-section {
          padding: clamp(50px, 5vw, 80px) 5%;
          background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
          text-align: center;
        }

        .highlights {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(clamp(180px, 18vw, 220px), 1fr));
          gap: clamp(18px, 2vw, 28px);
          margin: clamp(36px, 4vw, 56px) 0 0;
          max-width: 1200px;
          margin-left: auto;
          margin-right: auto;
        }

        @media (max-width: 768px) {
          .highlights {
            grid-template-columns: 1fr 1fr;
            gap: 20px;
          }
        }

        @media (max-width: 480px) {
          .highlights {
            grid-template-columns: 1fr;
            gap: 18px;
          }
        }

        .highlight-item {
          background: #ffffff;
          border-radius: 22px;
          padding: clamp(24px, 2.2vw, 32px) clamp(16px, 1.5vw, 22px);
          text-align: center;
          box-shadow: 0 12px 30px rgba(15, 23, 42, 0.06);
          border: 1px solid #edf2f7;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .highlight-item:hover {
          transform: translateY(-8px);
          box-shadow: 0 20px 40px rgba(15, 23, 42, 0.12);
        }

        .highlight-icon-wrap {
          width: clamp(84px, 8vw, 108px);
          height: clamp(84px, 8vw, 108px);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 20px;
          transition: transform 0.35s ease;
        }

        .highlight-item:nth-child(1) .highlight-icon-wrap { background: #eaf2ff; }
        .highlight-item:nth-child(2) .highlight-icon-wrap { background: #fef6e7; }
        .highlight-item:nth-child(3) .highlight-icon-wrap { background: #e9fbf3; }
        .highlight-item:nth-child(4) .highlight-icon-wrap { background: #fde8f0; }
        .highlight-item:nth-child(5) .highlight-icon-wrap { background: #f2ecfe; }

        .highlight-item:hover .highlight-icon-wrap {
          transform: scale(1.08);
        }

        .highlight-icon-img {
          width: clamp(46px, 4.5vw, 62px);
          height: clamp(46px, 4.5vw, 62px);
          object-fit: contain;
        }

        .highlight-item h4 {
          color: #163A8C;
          font-size: clamp(14px, 1.3vw, 17px);
          font-weight: 700;
          line-height: 1.5;
          margin: 4px 0 0;
        }

        /* ===== SYLLABUS SECTION ===== */
        .syllabus-section {
          padding: clamp(30px, 5vw, 80px) 5%;
          background: linear-gradient(135deg, #F5FBFF 0%, #EAF4FF 100%);
          border-radius: clamp(15px, 2vw, 30px);
          margin: clamp(20px, 4vw, 60px) auto;
          max-width: 1400px;
        }

        .syllabus-subject-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(clamp(140px, 18vw, 220px), 1fr));
          gap: clamp(15px, 1.5vw, 20px);
          margin: 30px 0 40px 0;
        }

        @media (max-width: 768px) {
          .syllabus-subject-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 480px) {
          .syllabus-subject-grid {
            grid-template-columns: 1fr;
          }
        }

        .syllabus-subject-card {
          background: #ffffff;
          border-radius: 18px;
          padding: clamp(22px, 2vw, 28px) clamp(15px, 1.5vw, 20px);
          text-align: center;
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.05);
          border: 1px solid #edf2f7;
          transition: all 0.3s ease;
          cursor: default;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .syllabus-subject-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 15px 30px rgba(37, 99, 235, 0.14);
        }

        .subject-icon-wrap {
          width: clamp(56px, 5vw, 68px);
          height: clamp(56px, 5vw, 68px);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 14px;
        }

        .subject-icon-blue { background: #eaf2ff; }
        .subject-icon-green { background: #e9fbf3; }
        .subject-icon-orange { background: #fff2e5; }
        .subject-icon-purple { background: #f2ecfe; }

        .syllabus-subject-card .subject-icon {
          font-size: clamp(24px, 2.4vw, 30px);
          display: block;
        }

        .syllabus-subject-card h4 {
          margin: 0;
          font-size: clamp(13px, 1.1vw, 16px);
          font-weight: 700;
          color: #163A8C;
        }

        .syllabus-class-section {
          background: #ffffff;
          border-radius: 25px;
          padding: clamp(20px, 2.5vw, 40px);
          box-shadow: 0 5px 20px rgba(0, 0, 0, 0.05);
          margin-top: 20px;
        }

        .class-selector {
          text-align: center;
          margin-bottom: 30px;
        }

        .class-buttons {
          display: flex;
          justify-content: center;
          gap: clamp(5px, 0.8vw, 15px);
          flex-wrap: wrap;
        }

        .syllabus-actions {
          display: flex;
          justify-content: center;
          gap: clamp(10px, 1.5vw, 20px);
          flex-wrap: wrap;
          margin-top: 30px;
        }

        @media (max-width: 480px) {
          .syllabus-actions {
            flex-direction: column;
            align-items: center;
            gap: 12px;
          }
          .view-btn, .download-btn {
            width: 100%;
            justify-content: center;
            margin-right: 0 !important;
          }
        }

        /* ===== ELIGIBILITY ===== */
        .eligibility-section {
          padding: clamp(50px, 5vw, 80px) 5%;
          background: linear-gradient(180deg, #f8fafc 0%, #eef2fb 100%);
          text-align: center;
        }

        .eligibility-subtitle {
          color: #64748b;
          font-size: clamp(14px, 1.2vw, 16px);
          max-width: 560px;
          margin: 14px auto 0;
        }

        .eligibility-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(clamp(220px, 22vw, 280px), 1fr));
          gap: clamp(20px, 2vw, 28px);
          margin-top: clamp(36px, 4vw, 50px);
        }

        @media (max-width: 768px) {
          .eligibility-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 20px;
          }
        }

        @media (max-width: 480px) {
          .eligibility-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }
        }

        .eligibility-card {
          background: #ffffff;
          border-radius: 22px;
          padding: clamp(28px, 2.5vw, 36px) clamp(18px, 2vw, 25px) clamp(24px, 2vw, 30px);
          text-align: center;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.05);
          position: relative;
          overflow: hidden;
          border: 1px solid #edf2f7;
        }

        .eligibility-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 20px 45px rgba(15, 23, 42, 0.1);
        }

        .card-accent {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 5px;
        }

        .blue-accent { background: linear-gradient(90deg, #2563eb, #1d4ed8); }
        .green-accent { background: linear-gradient(90deg, #10b981, #047857); }
        .orange-accent { background: linear-gradient(90deg, #f59e0b, #d97706); }
        .pink-accent { background: linear-gradient(90deg, #ec4899, #be185d); }

        .card-icon-wrapper {
          width: clamp(60px, 6vw, 76px);
          height: clamp(60px, 6vw, 76px);
          border-radius: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 10px auto 20px;
          font-size: clamp(24px, 2.6vw, 30px);
          transition: transform 0.3s ease;
        }

        .eligibility-card:hover .card-icon-wrapper {
          transform: scale(1.08);
        }

        .blue-icon { background: #eaf2ff; color: #1d4ed8; }
        .green-icon { background: #e9fbf3; color: #047857; }
        .orange-icon { background: #fff2e5; color: #d97706; }
        .pink-icon { background: #fde8f0; color: #be185d; }

        .eligibility-card h3 {
          color: #1A3A8A;
          font-size: clamp(16px, 1.5vw, 20px);
          font-weight: 700;
          margin-bottom: 12px;
        }

        .eligibility-card p {
          color: #4B5563;
          line-height: 1.7;
          font-size: clamp(13px, 1.1vw, 15px);
          margin: 0;
        }

        /* ===== WHY GTST+ SECTION ===== */
        .why-gtst-section {
          padding: clamp(50px, 5vw, 80px) 5%;
          background: linear-gradient(180deg, #f1f5f9 0%, #f8fafc 100%);
          text-align: center;
        }

        .why-gtst-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(10px, 3vw, 5%);
        }

        .why-premium-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(clamp(240px, 28vw, 350px), 1fr));
          gap: clamp(20px, 2vw, 30px);
          margin: 40px 0;
        }

        @media (max-width: 768px) {
          .why-premium-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 480px) {
          .why-premium-grid {
            grid-template-columns: 1fr;
          }
        }

        .why-premium-card {
          padding: clamp(25px, 2.5vw, 35px) clamp(18px, 2vw, 25px);
          border-radius: 25px;
          text-align: center;
          transition: 0.35s ease;
          color: white;
          position: relative;
          overflow: hidden;
        }

        .why-premium-card:hover {
          transform: translateY(-10px);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
        }

        .why-premium-card::before {
          content: '';
          position: absolute;
          top: -50%;
          right: -50%;
          width: 100%;
          height: 100%;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 50%;
          transition: 0.5s ease;
        }

        .why-premium-card:hover::before {
          top: -30%;
          right: -30%;
        }

        .blue-premium { background: linear-gradient(135deg, #1E88E5, #0D47A1); }
        .orange-premium { background: linear-gradient(135deg, #FB8C00, #E65100); }
        .green-premium { background: linear-gradient(135deg, #43A047, #1B5E20); }
        .pink-premium { background: linear-gradient(135deg, #E91E63, #880E4F); }
        .purple-premium { background: linear-gradient(135deg, #8E24AA, #4A148C); }

        .why-premium-icon {
          width: clamp(64px, 6vw, 80px);
          height: clamp(64px, 6vw, 80px);
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.18);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
          position: relative;
          z-index: 1;
          transition: transform 0.3s ease;
        }

        .why-premium-icon span {
          font-size: clamp(28px, 3vw, 38px);
        }

        .why-premium-card:hover .why-premium-icon {
          transform: scale(1.1);
        }

        .why-premium-card h3 {
          font-size: clamp(18px, 1.6vw, 22px);
          font-weight: 700;
          margin-bottom: 15px;
          position: relative;
          z-index: 1;
        }

        .why-premium-card p {
          font-size: clamp(13px, 1.1vw, 15px);
          opacity: 0.95;
          line-height: 1.6;
          margin-bottom: 0;
          position: relative;
          z-index: 1;
        }

        /* ===== COMMON STYLES ===== */
        /* Renamed from the generic ".container" - this page's <style> tag is
           unscoped (renders globally, not just within this component), so a
           name this common was colliding with Footer's own ".container"
           wrapper and painting the footer with a white rounded box on this
           page only. */
        .gtst-eligibility-container {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(10px, 3vw, 5%);
          background: #ffffff;
          border-radius: 30px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.04);
        }

        @media (max-width: 480px) {
          .gtst-eligibility-container {
            padding: 0 10px;
            border-radius: 20px;
          }
        }

        .section-title {
          text-align: center;
          margin: clamp(20px, 3vw, 40px) 0 clamp(10px, 2vw, 20px);
        }

        .section-title h2 {
          font-size: clamp(24px, 2.8vw, 38px);
        }

        @media (max-width: 768px) {
          .section-title h2 {
            font-size: clamp(22px, 3.5vw, 28px);
          }
        }

        @media (max-width: 480px) {
          .section-title h2 {
            font-size: clamp(20px, 4vw, 24px);
          }
        }

        .underline {
          width: clamp(50px, 6vw, 80px);
          height: 4px;
          background: linear-gradient(90deg, #ffc107, #ff6f00);
          margin: 12px auto;
          border-radius: 4px;
        }

        /* ===== CTA BOX ===== */
        .cta-box {
          max-width: 1200px;
          margin: clamp(20px, 4vw, 50px) auto;
        }

        @media (max-width: 768px) {
          .cta-box {
            margin: clamp(15px, 3vw, 30px) clamp(10px, 3vw, 20px);
          }
        }

        @media (max-width: 480px) {
          .cta-box {
            margin: clamp(10px, 2vw, 20px) clamp(8px, 2vw, 10px);
            border-radius: clamp(15px, 3vw, 20px) !important;
          }
        }

        .cta-countdown {
          display: flex;
          justify-content: center;
          gap: clamp(10px, 1.8vw, 30px);
          flex-wrap: wrap;
        }

        .countdown-block {
          background: rgba(255,255,255,0.12);
          padding: clamp(8px, 1vw, 15px) clamp(12px, 1.5vw, 25px);
          border-radius: clamp(12px, 1.5vw, 20px);
          min-width: clamp(55px, 6vw, 85px);
          transition: transform 0.3s ease, background 0.3s ease;
        }

        .countdown-block:hover {
          transform: translateY(-4px);
          background: rgba(255,255,255,0.18);
        }

        .countdown-number {
          font-size: clamp(22px, 3vw, 40px);
          font-weight: 800;
        }

        .countdown-label {
          font-size: clamp(10px, 0.9vw, 14px);
        }

        .cta-pulse-dot {
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #FFD700;
          animation: ctaPulse 1.4s ease-in-out infinite;
        }

        @keyframes ctaPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(255, 215, 0, 0.6); }
          50% { box-shadow: 0 0 0 6px rgba(255, 215, 0, 0); }
        }

        /* ===== CTA DATES BOX ===== */
        .cta-dates-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          margin-top: 25px;
          width: 100%;
          max-width: 480px;
          margin-left: auto;
          margin-right: auto;
        }

        @media (max-width: 768px) {
          .cta-dates-box {
            max-width: 420px;
          }
        }

        @media (max-width: 480px) {
          .cta-dates-box {
            max-width: 100%;
            gap: 10px;
          }
        }

        .date-box {
          width: 100%;
          background: #ffffff;
          border-radius: clamp(8px, 1vw, 12px);
          display: flex;
          align-items: center;
          padding: clamp(10px, 1.2vw, 14px) clamp(14px, 1.8vw, 20px);
          box-sizing: border-box;
          box-shadow: 0 3px 15px rgba(0, 0, 0, 0.07);
          transition: all 0.3s ease;
          border: 1px solid rgba(11, 107, 58, 0.06);
          min-height: clamp(48px, 5vw, 60px);
        }

        @media (max-width: 480px) {
          .date-box {
            padding: clamp(8px, 1.5vw, 10px) clamp(10px, 2vw, 14px);
            border-radius: 8px;
            min-height: 48px;
          }
        }

        .date-icon-wrapper {
          width: clamp(32px, 3.5vw, 40px);
          height: clamp(32px, 3.5vw, 40px);
          min-width: clamp(32px, 3.5vw, 40px);
          border-radius: clamp(6px, 0.7vw, 8px);
          background: linear-gradient(135deg, #0B6B3A, #1A8A4A);
          color: #ffffff;
          display: flex;
          justify-content: center;
          align-items: center;
          font-size: clamp(13px, 1.3vw, 16px);
          box-shadow: 0 3px 10px rgba(11, 107, 58, 0.2);
        }

        @media (max-width: 480px) {
          .date-icon-wrapper {
            width: 32px;
            height: 32px;
            min-width: 32px;
            font-size: 13px;
            border-radius: 6px;
          }
        }

        .date-divider {
          width: 2px;
          height: clamp(20px, 2.5vw, 28px);
          background: #e5e7eb;
          margin: 0 clamp(10px, 1.2vw, 14px);
          flex-shrink: 0;
        }

        @media (max-width: 480px) {
          .date-divider {
            height: 20px;
            margin: 0 10px;
          }
        }

        .date-text {
          display: flex;
          flex-direction: column;
          justify-content: center;
          flex: 1;
        }

        .date-title {
          font-size: clamp(9px, 0.9vw, 11px);
          font-weight: 600;
          color: #6B7280;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 2px;
        }

        @media (max-width: 480px) {
          .date-title {
            font-size: 9px;
            letter-spacing: 0.3px;
          }
        }

        .date-strong {
          font-size: clamp(13px, 1.3vw, 16px);
          font-weight: 800;
          color: #0B6B3A;
          line-height: 1.2;
        }

        @media (max-width: 480px) {
          .date-strong {
            font-size: 13px;
          }
        }

        .btn-register-attractive {
          font-size: clamp(14px, 1.2vw, 1.4rem) !important;
          padding: clamp(12px, 1.3vw, 18px) clamp(24px, 3vw, 45px) !important;
        }

        @media (max-width: 480px) {
          .btn-register-attractive {
            font-size: clamp(12px, 3.5vw, 0.95rem) !important;
            padding: clamp(10px, 2.5vw, 12px) clamp(18px, 4vw, 24px) !important;
            gap: 10px !important;
          }
        }

        .cta-benefits span {
          font-size: clamp(12px, 1vw, 16px);
        }

        @media (max-width: 480px) {
          .cta-benefits {
            gap: 10px !important;
            flex-direction: column;
            align-items: center;
          }
          .cta-benefits span {
            font-size: clamp(11px, 3vw, 12px) !important;
          }
        }
      `}</style>
    </>
  );
};

export default GtstLanding;