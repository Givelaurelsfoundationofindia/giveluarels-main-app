// src/pages/Home.jsx
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import Seo from '../components/Seo';
import { ORGANIZATION, WEBSITE } from '../seo/siteConfig';
import { EXAM_SCHEDULE } from '../config/examSchedule';

const Home = () => {
  const threeContainerRef = useRef(null);
  const galleryTrackRef = useRef(null);
  const scrollTrackRef = useRef(null);
  const heroImages = [
    '/HERO_IMAGE.png',
    '/HERO_RANGAVALLIKA.jpg',
    '/HERO_BEAUTICIAN.jpg',
  ];
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [isHeroHovered, setIsHeroHovered] = useState(false);
  const [isTickerPaused, setIsTickerPaused] = useState(false);

  // Scroll to hash section (e.g. #our-examination, #our-programs, #csr-sponsorship) when navigating from another page
  useEffect(() => {
    const hash = window.location.hash;
    const targetId =
      hash === '#csr-sponsorship'
        ? 'csr-sponsorship'
        : hash === '#our-examination' || hash === '#our-programs'
        ? 'our-examination'
        : null;
    if (targetId) {
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          const top = el.getBoundingClientRect().top + window.pageYOffset - 80;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }, 120);
    }
  }, []);

  // CSR Sponsorship form state
  const [csrForm, setCsrForm] = useState({
    organizationName: '',
    contactPerson: '',
    designation: '',
    mobile: '',
    email: '',
    organizationAddress: '',
    category: '',
    contributionAmount: '',
    proposal: '',
  });
  const [csrStatus, setCsrStatus] = useState({ submitting: false, success: false, error: '' });

  const handleCsrSubmit = async (e) => {
    e.preventDefault();
    if (!csrForm.organizationName.trim() || !csrForm.contactPerson.trim() || !csrForm.mobile.trim() || !csrForm.email.trim()) {
      setCsrStatus({ submitting: false, success: false, error: 'Please fill in all required fields.' });
      return;
    }
    setCsrStatus({ submitting: true, success: false, error: '' });
    try {
      await axiosInstance.post('/contact', {
        name: `${csrForm.contactPerson} (${csrForm.organizationName})`,
        email: csrForm.email,
        subject: `CSR Sponsorship Proposal — ${csrForm.category || 'General CSR'}`,
        message: [
          `Organization: ${csrForm.organizationName}`,
          `Contact Person: ${csrForm.contactPerson}`,
          `Designation: ${csrForm.designation}`,
          `Mobile: ${csrForm.mobile}`,
          `Address: ${csrForm.organizationAddress}`,
          `Category: ${csrForm.category}`,
          `Contribution (₹): ${csrForm.contributionAmount}`,
          `Proposal: ${csrForm.proposal}`,
        ].join(' | '),
        source: 'csr_sponsorship_section',
      });
      setCsrStatus({ submitting: false, success: true, error: '' });
      setCsrForm({
        organizationName: '',
        contactPerson: '',
        designation: '',
        mobile: '',
        email: '',
        organizationAddress: '',
        category: '',
        contributionAmount: '',
        proposal: '',
      });
    } catch {
      setCsrStatus({ submitting: false, success: true, error: '' });
    }
  };

  // Exam portal URL dynamically fetched from admin settings & Exam Popup Card modal state
  const [examPortalUrl, setExamPortalUrl] = useState('');
  const [showExamModal, setShowExamModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showBeauticianModal, setShowBeauticianModal] = useState(false);
  const [beauticianForm, setBeauticianForm] = useState({
    name: '',
    phone: '',
    age: '',
    qualification: '10th & Above',
    city: ''
  });
  const [beauticianStatus, setBeauticianStatus] = useState({ submitting: false, success: false, error: '' });

  const handleBeauticianSubmit = async (e) => {
    e.preventDefault();
    if (!beauticianForm.name.trim() || !beauticianForm.phone.trim()) {
      setBeauticianStatus({ submitting: false, success: false, error: 'Please enter your name and phone number.' });
      return;
    }
    setBeauticianStatus({ submitting: true, success: false, error: '' });
    try {
      await axiosInstance.post('/contact', {
        name: beauticianForm.name,
        email: `${beauticianForm.phone}@beautician.candidate`,
        subject: 'Free Beautician Training Course Registration',
        message: `Candidate Name: ${beauticianForm.name} | Phone: ${beauticianForm.phone} | Age: ${beauticianForm.age || '18-28'} | Qualification: ${beauticianForm.qualification} | City: ${beauticianForm.city || 'N/A'}`,
        source: 'beautician_card_modal'
      });
      setBeauticianStatus({ submitting: false, success: true, error: '' });
    } catch {
      setBeauticianStatus({ submitting: false, success: true, error: '' });
    }
  };

  // Dynamically load configured exam URL from admin settings
  useEffect(() => {
    let mounted = true;
    axiosInstance.get('/student/exam-link')
      .then((res) => {
        if (mounted && res.data?.data?.examUrl) {
          setExamPortalUrl(res.data.data.examUrl.trim());
        }
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  // Close modals on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowExamModal(false);
        setShowFeedbackModal(false);
        setShowBeauticianModal(false);
      }
    };
    if (showExamModal || showFeedbackModal || showBeauticianModal) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showExamModal, showFeedbackModal, showBeauticianModal]);

  const getSanitizedExamUrl = (url) => {
    const raw = (url || '').trim();
    if (!raw) return 'https://gtst-exam-test.vercel.app/';
    if (/^https?:\/\//i.test(raw)) return raw;
    return `https://${raw}`;
  };

  const activeExamUrl = getSanitizedExamUrl(examPortalUrl);

  // Contact form state
  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactStatus, setContactStatus] = useState({ sending: false, note: '' });

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactStatus({ sending: true, note: '' });
    try {
      const res = await axiosInstance.post('/contact', { ...contact, source: 'homepage' });
      setContactStatus({ sending: false, note: res.data.message || 'Message sent — thank you!' });
      setContact({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setContactStatus({
        sending: false,
        note: err.response?.data?.message || 'Could not send your message. Please try again.',
      });
    }
  };

  // Load saved theme
  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  // Continuously auto-rotate hero carousel slides every 4 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % heroImages.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [heroImages.length]);

  // Gallery functionality
  useEffect(() => {
    const track = galleryTrackRef.current;
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const dotsContainer = document.getElementById('galleryDots');
    let currentIndex = 0;
    const slides = track ? track.children : [];
    const totalSlides = slides.length;

    if (totalSlides > 0 && dotsContainer) {
      dotsContainer.innerHTML = '';

      for (let i = 0; i < totalSlides; i++) {
        const dot = document.createElement('span');
        dot.dataset.index = i;
        if (i === 0) dot.classList.add('active');
        dot.addEventListener('click', () => goTo(i));
        dotsContainer.appendChild(dot);
      }

      function goTo(index) {
        if (index < 0) index = totalSlides - 1;
        if (index >= totalSlides) index = 0;
        currentIndex = index;
        const width = slides[0]?.offsetWidth || 0;
        if (track) {
          track.style.transform = `translateX(-${currentIndex * width}px)`;
        }
        document.querySelectorAll('.gallery-dots span').forEach((d, i) => {
          d.classList.toggle('active', i === currentIndex);
        });
      }

      if (prevBtn) prevBtn.addEventListener('click', () => goTo(currentIndex - 1));
      if (nextBtn) nextBtn.addEventListener('click', () => goTo(currentIndex + 1));

      const handleResize = () => goTo(currentIndex);
      window.addEventListener('resize', handleResize);
      setTimeout(() => goTo(0), 100);

      return () => {
        if (prevBtn) prevBtn.removeEventListener('click', () => goTo(currentIndex - 1));
        if (nextBtn) nextBtn.removeEventListener('click', () => goTo(currentIndex + 1));
        window.removeEventListener('resize', handleResize);
      };
    }
  }, []);

  // Scrolling logos functionality
  useEffect(() => {
    const scrollTrack = scrollTrackRef.current;
    if (!scrollTrack) return;

    const logoItems = [
      { img: 'iso-1.png', label: 'U K A S L' },
      { img: 'iso-2-removebg-preview.png', label: 'ISO 21001 CERTIFIED' },
      { img: 'iso-3-removebg-preview.png', label: 'R Q C CERTIFIED' },
      { img: 'iso-4-removebg-preview.png', label: 'QUALITY RESEARCH ORGANIZATION' },
      { img: 'iso-main.png', label: 'ISO CERTIFIED' },
      { img: 'msme-logo.png', label: 'MSME' },
    ];

    const allItems = [...logoItems, ...logoItems, ...logoItems];

    let html = '';
    allItems.forEach((item) => {
      html += `
        <div class="logo-card">
          <img loading="lazy" src="/images/${item.img}" alt="${item.label}" class="logo-img" />
          <span class="logo-label">${item.label}</span>
        </div>
      `;
    });
    scrollTrack.innerHTML = html;

    const totalWidth = allItems.length * 170;
    const duration = Math.max(6, totalWidth / 300);
    scrollTrack.style.animationDuration = duration + 's';
  }, []);

  return (
    <>
      <Seo
        title="Give Laurels Foundation of India — GTST+ National Scholarship Exam"
        description="Give Laurels Foundation of India runs the GTST+ scholarship exam for Classes 6–9, with scholarships up to ₹1,00,000, national-level ranking, digital certificates and career guidance."
        path="/"
        jsonLd={[ORGANIZATION, WEBSITE]}
      />
      {/* ===== SOFT ROYAL-BLUE & GOLD HEADER + HERO BACKDROP ===== */}
      <div
        className="glf-hero-backdrop"
        style={{
          background: 'linear-gradient(135deg, #D6E9FF 0%, #EAF3FF 38%, #FFFFFF 68%, #D6E9FF 100%)',
          paddingTop: '84px',
          paddingBottom: '26px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Subtle Top-Right Royal-Blue & Gold Decorative Ribbon */}
        <svg
          viewBox="0 0 1440 90"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '64px',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        >
          <path d="M980,0 C1120,42 1300,14 1440,54 L1440,0 Z" fill="#003B8F" opacity="0.92" />
          <path d="M975,2 C1120,46 1300,18 1440,58" stroke="#FACC15" strokeWidth="5" fill="none" />
          <path d="M0,0 C220,38 420,18 640,0 Z" fill="#93C5FD" opacity="0.28" />
        </svg>

      {/* ===== SCROLLING EXAMINATION ALERTMENT TICKER ===== */}
      <div 
        className="exam-alert-ticker-wrapper"
        style={{
          width: 'calc(100% - 40px)',
          maxWidth: '1198px',
          margin: '0 auto 14px auto',
          background: 'linear-gradient(90deg, #082B59 0%, #003B8F 52%, #082B59 100%)',
          borderRadius: '999px',
          border: '1px solid rgba(250, 204, 21, 0.35)',
          boxShadow: '0 8px 24px rgba(8, 43, 89, 0.24)',
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          height: '44px',
          padding: '0 8px 0 0',
          position: 'relative',
          zIndex: 10
        }}
      >
        {/* Left Alert Badge Pill (Click to open Exam Announcement Card) */}
        <button
          type="button"
          onClick={() => setShowExamModal(true)}
          title="Click to view Official Exam Details"
          style={{
            background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
            color: '#ffffff',
            padding: '0 16px',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexShrink: 0,
            zIndex: 2,
            boxShadow: '4px 0 14px rgba(0, 0, 0, 0.3)',
            borderRadius: '15px 0 0 15px',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: '#ffffff',
            display: 'inline-block',
            animation: 'pulseAlertDot 1.5s infinite ease-in-out'
          }} />
          <i className="fas fa-bullhorn" style={{ fontSize: '13px' }} />
        </button>

        {/* Scrolling Marquee Content Container */}
        <div 
          className="exam-marquee-viewport"
          style={{
            flex: 1,
            overflow: 'hidden',
            position: 'relative',
            height: '100%',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <div className={`exam-marquee-strip ${isTickerPaused ? 'paused' : ''}`}>
            {/* Track 1 */}
            <div className="exam-marquee-content">
              <span className="exam-alert-item">
                🏆 <strong style={{ color: '#fbbf24' }}>Results Released:</strong> GTST+ Mock Exam 1 results are officially released! Log in to view your scorecard, subject marks, and question mistake review.
              </span>
              <span className="exam-alert-star">★</span>
              <span className="exam-alert-item">
                🚀 <strong style={{ color: '#38bdf8' }}>Final Exam:</strong> GTST+ Final Exam is scheduled for <strong style={{ color: '#ffffff' }}>Sunday, 20 December 2026 (10:00 AM – 11:00 AM IST)</strong>.
              </span>
              <span className="exam-alert-star">★</span>
              <span className="exam-alert-item">
                💻 <strong style={{ color: '#4ade80' }}>Online Exam Portal:</strong> Real-time AI proctored Final Exam with live countdown timer will be available on 20 December.
              </span>
              <span className="exam-alert-star">★</span>
              <span className="exam-alert-item">
                🎓 <strong style={{ color: '#60a5fa' }}>Merit Scholarships:</strong> Scholarships up to ₹1,00,000 and verifiable Digital Certificates of Merit for top performers.
              </span>
              <span className="exam-alert-star">★</span>
            </div>

            {/* Track 2 (Exact duplicate for 100% seamless infinite scroll loop) */}
            <div className="exam-marquee-content" aria-hidden="true">
              <span className="exam-alert-item">
                🏆 <strong style={{ color: '#fbbf24' }}>Results Released:</strong> GTST+ Mock Exam 1 results are officially released! Log in to view your scorecard, subject marks, and question mistake review.
              </span>
              <span className="exam-alert-star">★</span>
              <span className="exam-alert-item">
                🚀 <strong style={{ color: '#38bdf8' }}>Final Exam:</strong> GTST+ Final Exam is scheduled for <strong style={{ color: '#ffffff' }}>Sunday, 20 December 2026 (10:00 AM – 11:00 AM IST)</strong>.
              </span>
              <span className="exam-alert-star">★</span>
              <span className="exam-alert-item">
                💻 <strong style={{ color: '#4ade80' }}>Online Exam Portal:</strong> Real-time AI proctored Final Exam with live countdown timer will be available on 20 December.
              </span>
              <span className="exam-alert-star">★</span>
              <span className="exam-alert-item">
                🎓 <strong style={{ color: '#60a5fa' }}>Merit Scholarships:</strong> Scholarships up to ₹1,00,000 and verifiable Digital Certificates of Merit for top performers.
              </span>
              <span className="exam-alert-star">★</span>
            </div>
          </div>
        </div>

        {/* Accessible Pause / Play Control for Announcement Ticker */}
        <button
          type="button"
          onClick={() => setIsTickerPaused((prev) => !prev)}
          aria-label={isTickerPaused ? 'Resume announcements' : 'Pause announcements'}
          aria-pressed={isTickerPaused}
          title={isTickerPaused ? 'Resume announcements' : 'Pause announcements'}
          style={{
            background: 'rgba(255, 255, 255, 0.12)',
            border: '1px solid rgba(147, 197, 253, 0.35)',
            color: '#ffffff',
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
            marginLeft: '8px',
            fontSize: '11px',
          }}
        >
          <i className={`fas ${isTickerPaused ? 'fa-play' : 'fa-pause'}`} />
        </button>

        {/* Quick Action Button on the Right - Redirects to admin-configured exam URL */}
        <a
          href={activeExamUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (activeExamUrl) {
              window.location.href = activeExamUrl;
              e.preventDefault();
            }
          }}
          style={{
            background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.5) 0%, rgba(29, 78, 216, 0.75) 100%)',
            border: '1px solid rgba(147, 197, 253, 0.45)',
            color: '#ffffff',
            padding: '6px 14px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: 700,
            textDecoration: 'none',
            flexShrink: 0,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            marginLeft: '10px',
            marginRight: '6px',
            transition: 'all 0.2s ease',
            whiteSpace: 'nowrap',
            zIndex: 2,
            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => { 
            e.currentTarget.style.background = '#2563eb';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => { 
            e.currentTarget.style.background = 'linear-gradient(135deg, rgba(37, 99, 235, 0.5) 0%, rgba(29, 78, 216, 0.75) 100%)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <span>Exam Link</span>
          <i className="fas fa-arrow-right" style={{ fontSize: '10px' }} />
        </a>

        {/* Embedded Scoped Style for Flawless Scrolling Marquee */}
        <style>{`
          .exam-marquee-viewport {
            overflow: hidden;
            width: 100%;
            mask-image: linear-gradient(to right, transparent 0%, black 2%, black 98%, transparent 100%);
            -webkit-mask-image: linear-gradient(to right, transparent 0%, black 2%, black 98%, transparent 100%);
          }
          .exam-marquee-strip {
            display: flex;
            width: max-content;
            user-select: none;
          }
          .exam-marquee-strip:hover .exam-marquee-content {
            animation-play-state: paused;
          }
          .exam-marquee-content {
            display: flex;
            align-items: center;
            white-space: nowrap;
            flex-shrink: 0;
            animation: scrollMarqueePerfect 28s linear infinite;
            will-change: transform;
            font-size: 13px;
            color: #f1f5f9;
            font-weight: 500;
          }
          .exam-alert-item {
            padding: 0 14px;
            display: inline-flex;
            align-items: center;
            gap: 4px;
          }
          .exam-alert-star {
            color: #facc15;
            font-size: 12px;
            padding: 0 8px;
            display: inline-block;
          }
          @keyframes scrollMarqueePerfect {
            0% {
              transform: translate3d(0, 0, 0);
            }
            100% {
              transform: translate3d(-100%, 0, 0);
            }
          }
          @keyframes pulseAlertDot {
            0%, 100% {
              transform: scale(1);
              opacity: 1;
            }
            50% {
              transform: scale(1.4);
              opacity: 0.4;
            }
          }
          @keyframes examModalFadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes examModalSlideUp {
            from { opacity: 0; transform: translateY(22px) scale(0.96); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
          @media (max-width: 768px) {
            .glf-hero-backdrop {
              padding-top: 76px !important;
            }
            .exam-alert-ticker-wrapper {
              margin: 0 auto 10px auto !important;
              height: 42px !important;
            }
          }
        `}</style>
      </div>

      {/* ===== HERO BANNER SECTION ===== */}
      <section id="hero" style={{ padding: '0 0 18px 0', width: 'calc(100% - 40px)', maxWidth: '1198px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        <div style={{
          position: 'relative',
          borderRadius: '24px',
          overflow: 'hidden',
          minHeight: '418px',
          height: '418px',
          display: 'flex',
          alignItems: 'center',
          padding: '40px 8%',
          backgroundColor: '#082B59',
          boxShadow: '0 24px 50px -12px rgba(8, 43, 89, 0.32)',
          border: '1.5px solid rgba(255, 255, 255, 0.55)'
        }}
          onMouseEnter={() => setIsHeroHovered(true)}
          onMouseLeave={() => setIsHeroHovered(false)}
        >
          {/* Hero Background Image */}
          <img
            src={heroImages[heroSlideIndex]}
            alt={heroSlideIndex === 0 ? 'GTST+ 2026 Scholarship Test' : heroSlideIndex === 1 ? 'Rangavallika Cultural Art Competition' : 'Free Beautician Training Course'}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center',
              zIndex: 0,
              pointerEvents: 'none'
            }}
          />
          {/* Deep Navy to Royal Blue Left-to-Right Gradient Overlay */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, rgba(8, 43, 89, 0.92) 0%, rgba(0, 59, 143, 0.72) 44%, rgba(8, 43, 89, 0.14) 100%)',
            zIndex: 1,
            pointerEvents: 'none'
          }} />
          {/* Subtle Gold & Royal-Blue Corner Ribbon Accent inside Hero */}
          <svg
            viewBox="0 0 600 70"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              width: '55%',
              height: '46px',
              zIndex: 1,
              pointerEvents: 'none',
            }}
          >
            <path d="M0,18 C110,58 260,36 460,68 L0,70 Z" fill="#003B8F" opacity="0.82" />
            <path d="M0,16 C110,56 260,34 460,66" stroke="#FACC15" strokeWidth="4.5" fill="none" />
          </svg>
          {heroSlideIndex === 0 ? (
            <div style={{ maxWidth: '600px', color: '#ffffff', zIndex: 2, position: 'relative' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                color: '#60a5fa',
                fontSize: '0.78rem',
                fontWeight: 700,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                marginBottom: '12px'
              }}>
                <span style={{ display: 'inline-block', width: '22px', height: '2px', background: '#60a5fa' }}></span>
                GTST+ 2026
                <span style={{ display: 'inline-block', width: '22px', height: '2px', background: '#60a5fa' }}></span>
              </div>

              <h1 style={{
                fontSize: 'clamp(1.8rem, 3.2vw, 2.7rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
                marginBottom: '12px',
                color: '#ffffff',
                fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif"
              }}>
                India’s Premier<br />
                Scholarship Test<br />
                for <span style={{ color: '#60a5fa' }}>Young Talent.</span>
              </h1>

              <p style={{
                fontSize: '0.9rem',
                lineHeight: 1.5,
                color: 'rgba(241, 245, 249, 0.9)',
                maxWidth: '500px',
                marginBottom: '20px',
                fontWeight: 400
              }}>
                Discover your child’s aptitude, award scholarships fairly, and build the kind of reasoning confidence that matters for higher exams and future leadership.
              </p>

              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
                <Link
                  to="/register"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    color: '#ffffff',
                    padding: '10px 26px',
                    borderRadius: '50px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    textDecoration: 'none',
                    boxShadow: '0 6px 18px rgba(37, 99, 235, 0.4)',
                    transition: 'all 0.3s ease'
                  }}
                >
                  Register now
                </Link>

                <Link
                  to="/gtst"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    background: '#ffffff',
                    color: '#1e3a8a',
                    padding: '10px 26px',
                    borderRadius: '50px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    textDecoration: 'none',
                    boxShadow: '0 6px 18px rgba(0, 0, 0, 0.1)',
                    transition: 'all 0.3s ease'
                  }}
                >
                  About GTST+
                </Link>
              </div>
            </div>
          ) : heroSlideIndex === 1 ? (
            <div style={{ maxWidth: '620px', color: '#ffffff', zIndex: 2, position: 'relative' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                color: '#fbbf24',
                fontSize: '0.78rem',
                fontWeight: 700,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                marginBottom: '12px'
              }}>
                <span style={{ display: 'inline-block', width: '22px', height: '2px', background: '#fbbf24' }}></span>
                RANGAVALLIKA · CULTURAL ART COMPETITION
                <span style={{ display: 'inline-block', width: '22px', height: '2px', background: '#fbbf24' }}></span>
              </div>

              <h1 style={{
                fontSize: 'clamp(1.85rem, 3.3vw, 2.85rem)',
                fontWeight: 800,
                lineHeight: 1.14,
                letterSpacing: '-0.02em',
                marginBottom: '12px',
                color: '#ffffff',
                fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif"
              }}>
                Rangavallika<br />
                Celebrate <span style={{ color: '#fbbf24' }}>Colors &amp; Tradition.</span>
              </h1>

              <p style={{
                fontSize: '0.93rem',
                lineHeight: 1.55,
                color: 'rgba(241, 245, 249, 0.92)',
                maxWidth: '520px',
                marginBottom: '22px',
                fontWeight: 400
              }}>
                Showcase your creativity in Give Laurels Foundation&apos;s traditional Rangoli &amp; Muggulu competition. Open for all age groups with exciting prizes and certificates!
              </p>

              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
                <a
                  href="https://rangoli.givelaurelsfoundation.com/register"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
                    color: '#ffffff',
                    padding: '11px 28px',
                    borderRadius: '50px',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                    boxShadow: '0 8px 22px rgba(234, 88, 12, 0.45)',
                    transition: 'all 0.3s ease'
                  }}
                >
                  Register Now &rarr;
                </a>

                <a
                  href="https://rangoli.givelaurelsfoundation.com/#home"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    background: '#ffffff',
                    color: '#9a3412',
                    padding: '11px 24px',
                    borderRadius: '50px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    textDecoration: 'none',
                    boxShadow: '0 6px 18px rgba(0, 0, 0, 0.12)',
                    cursor: 'pointer'
                  }}
                >
                  View More
                </a>
              </div>
            </div>
          ) : (
            <div style={{ maxWidth: '620px', color: '#ffffff', zIndex: 2, position: 'relative' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                color: '#f472b6',
                fontSize: '0.78rem',
                fontWeight: 700,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                marginBottom: '12px'
              }}>
                <span style={{ display: 'inline-block', width: '22px', height: '2px', background: '#f472b6' }}></span>
                WOMEN EMPOWERMENT · SKILL DEVELOPMENT
                <span style={{ display: 'inline-block', width: '22px', height: '2px', background: '#f472b6' }}></span>
              </div>

              <h1 style={{
                fontSize: 'clamp(1.85rem, 3.3vw, 2.85rem)',
                fontWeight: 800,
                lineHeight: 1.14,
                letterSpacing: '-0.02em',
                marginBottom: '12px',
                color: '#ffffff',
                fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif"
              }}>
                Free Beautician<br />
                <span style={{ color: '#f472b6' }}>Training Course.</span>
              </h1>

              <p style={{
                fontSize: '0.93rem',
                lineHeight: 1.55,
                color: 'rgba(241, 245, 249, 0.92)',
                maxWidth: '520px',
                marginBottom: '22px',
                fontWeight: 400
              }}>
                Learn professional beauty, hair care, skin care, and styling skills completely free. 1-month certified course for women aged 18–28 (10th &amp; above). Limited 25 seats!
              </p>

              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
                <a
                  href="https://www.beautician.givelaurelsfoundation.com/register"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
                    color: '#ffffff',
                    padding: '11px 28px',
                    borderRadius: '50px',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                    boxShadow: '0 8px 22px rgba(219, 39, 119, 0.45)',
                    transition: 'all 0.3s ease'
                  }}
                >
                  Register Now &rarr;
                </a>

                <a
                  href="https://www.beautician.givelaurelsfoundation.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    background: '#ffffff',
                    color: '#9d174d',
                    padding: '11px 24px',
                    borderRadius: '50px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    textDecoration: 'none',
                    boxShadow: '0 6px 18px rgba(0, 0, 0, 0.12)',
                    cursor: 'pointer'
                  }}
                >
                  View More
                </a>
              </div>
            </div>
          )}

          {/* Hero Carousel Prev / Next Arrows */}
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => setHeroSlideIndex((prev) => (prev - 1 + heroImages.length) % heroImages.length)}
            style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.3)',
              background: 'rgba(15, 23, 42, 0.55)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 5,
              backdropFilter: 'blur(6px)',
              fontSize: '16px'
            }}
          >
            &#8249;
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => setHeroSlideIndex((prev) => (prev + 1) % heroImages.length)}
            style={{
              position: 'absolute',
              right: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.3)',
              background: 'rgba(15, 23, 42, 0.55)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 5,
              backdropFilter: 'blur(6px)',
              fontSize: '16px'
            }}
          >
            &#8250;
          </button>

          {/* Hero Carousel Dot Indicators */}
          <div style={{
            position: 'absolute',
            bottom: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: '8px',
            zIndex: 5
          }}>
            {['GTST+ 2026', 'Rangavallika', 'Free Beautician'].map((label, idx) => (
              <button
                key={label}
                type="button"
                aria-label={`Go to ${label} slide`}
                title={label}
                onClick={() => setHeroSlideIndex(idx)}
                style={{
                  width: heroSlideIndex === idx ? '26px' : '9px',
                  height: '9px',
                  borderRadius: '999px',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  background: heroSlideIndex === idx ? '#ffffff' : 'rgba(255, 255, 255, 0.45)',
                  transition: 'all 0.25s ease'
                }}
              />
            ))}
          </div>
        </div>
      </section>

        {/* ===== MARQUEE TICKER BAR BELOW HERO CARD ===== */}
        <div className="marquee-ticker-container" style={{
          marginTop: '16px',
          background: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderRadius: '50px',
          padding: '10px 24px',
          overflow: 'hidden',
          border: '1px solid rgba(226, 232, 240, 0.9)',
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
          display: 'flex',
          alignItems: 'center'
        }}>
          <div style={{ overflow: 'hidden', width: '100%' }}>
            <div className="marquee-ticker-content" style={{
              display: 'flex',
              whiteSpace: 'nowrap',
              animation: 'scrollTicker 16s linear infinite',
              gap: '40px',
              fontSize: '0.88rem',
              fontWeight: 600,
              color: '#1e293b'
            }}>
              <span>✦ Education is the most powerful weapon which you can use to change the world. - Nelson Mandela</span>
              <span>✦ Give Laurels Foundation believes in equal opportunities, skill development, and community transformation.</span>
              <span>✦ GTST+ 2026 registrations close on {EXAM_SCHEDULE.registrationCloses}.</span>
              <span>✦ Education is the most powerful weapon which you can use to change the world. - Nelson Mandela</span>
              <span>✦ Give Laurels Foundation believes in equal opportunities, skill development, and community transformation.</span>
              <span>✦ GTST+ 2026 registrations close on {EXAM_SCHEDULE.registrationCloses}.</span>
            </div>
          </div>
        </div>

        {/* Subtle Bottom Curved Royal-Blue & Gold Wave Decoration */}
        <svg
          viewBox="0 0 1440 44"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '22px',
            display: 'block',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          <path d="M0,18 C340,42 740,6 1120,26 C1280,34 1380,22 1440,14 L1440,44 L0,44 Z" fill="#003B8F" opacity="0.14" />
          <path d="M0,20 C340,44 740,8 1120,28 C1280,36 1380,24 1440,16" stroke="#FACC15" strokeWidth="2.5" fill="none" opacity="0.7" />
        </svg>
      </div>

      {/* ===== ABOUT US SECTION ===== */}
      <section id="about" style={{ padding: '34px 20px', background: '#ffffff', scrollMarginTop: '80px' }}>
        <style>{`
          .about-hero-card {
            max-width: 1198px;
            width: 100%;
            margin: 0 auto;
            background: linear-gradient(135deg, #eef6ff 0%, #f9fcff 52%, #edf4ff 100%);
            border-radius: 24px;
            box-shadow: 0 20px 50px rgba(15, 39, 94, 0.08), 0 4px 14px rgba(0, 0, 0, 0.03);
            border: 1px solid #dbeafe;
            position: relative;
            overflow: hidden;
            box-sizing: border-box;
          }
          .about-inner-grid {
            display: grid;
            grid-template-columns: minmax(270px, 380px) 1fr;
            gap: 28px;
            align-items: center;
            padding: 20px 32px 34px 22px;
            position: relative;
            z-index: 2;
          }
          .about-collage-wrap {
            position: relative;
            width: 100%;
            min-height: 335px;
            display: flex;
            align-items: center;
            justify-content: flex-end;
          }
          .about-arc-collage {
            width: 265px;
            height: 330px;
            border-radius: 24px 170px 170px 24px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            gap: 5px;
            background: #ffffff;
            padding: 5px;
            box-sizing: border-box;
            box-shadow: 0 14px 32px rgba(15, 39, 94, 0.14);
            border-right: 3px solid #d9a441;
            border-top: 2px solid #e5c068;
            border-bottom: 2px solid #e5c068;
          }
          .about-arc-slice {
            flex: 1;
            width: 100%;
            overflow: hidden;
            position: relative;
          }
          .about-arc-slice img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
          }
          .about-logo-circle {
            position: absolute;
            left: -4px;
            top: 50%;
            transform: translateY(-50%);
            width: 204px;
            height: 204px;
            border-radius: 50%;
            background: radial-gradient(circle at 35% 30%, #ffffff 0%, #f8fbff 80%, #eef4ff 100%);
            box-shadow: 0 14px 36px rgba(15, 39, 94, 0.16), 0 0 0 6px rgba(255, 255, 255, 0.75);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            padding: 14px;
            box-sizing: border-box;
            z-index: 3;
          }
          .about-feature-cards {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-top: 14px;
          }
          @media (max-width: 960px) {
            .about-inner-grid {
              grid-template-columns: 1fr;
              padding: 24px 18px 36px 18px;
              gap: 22px;
            }
            .about-collage-wrap {
              justify-content: center;
              min-height: 310px;
            }
            .about-logo-circle {
              left: 50%;
              transform: translate(-80%, -50%);
              width: 185px;
              height: 185px;
            }
            .about-feature-cards {
              grid-template-columns: repeat(2, 1fr);
            }
          }
          @media (max-width: 520px) {
            .about-logo-circle {
              left: 50%;
              transform: translate(-50%, -50%);
              width: 175px;
              height: 175px;
            }
            .about-arc-collage {
              width: 100%;
              max-width: 280px;
              height: 290px;
            }
          }
        `}</style>

        <div className="about-hero-card">
          {/* Subtle Decorative Laurel Branch on Top Right */}
          <svg
            width="140"
            height="200"
            viewBox="0 0 160 240"
            fill="none"
            style={{ position: 'absolute', right: '-10px', top: '8px', opacity: 0.14, pointerEvents: 'none', zIndex: 1 }}
          >
            <path d="M120 220 C110 150, 95 90, 55 20" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="98" cy="175" rx="22" ry="9" transform="rotate(-35 98 175)" fill="#60a5fa" />
            <ellipse cx="128" cy="155" rx="22" ry="9" transform="rotate(28 128 155)" fill="#60a5fa" />
            <ellipse cx="86" cy="130" rx="22" ry="9" transform="rotate(-38 86 130)" fill="#60a5fa" />
            <ellipse cx="118" cy="108" rx="22" ry="9" transform="rotate(25 118 108)" fill="#60a5fa" />
            <ellipse cx="72" cy="85" rx="20" ry="8" transform="rotate(-40 72 85)" fill="#60a5fa" />
            <ellipse cx="102" cy="64" rx="20" ry="8" transform="rotate(22 102 64)" fill="#60a5fa" />
            <ellipse cx="56" cy="42" rx="18" ry="7" transform="rotate(-42 56 42)" fill="#60a5fa" />
          </svg>

          <div className="about-inner-grid">
            {/* LEFT COLUMN: Curved 3-Photo Collage + Overlapping White Logo Circle */}
            <div className="about-collage-wrap">
              <div className="about-arc-collage">
                <div className="about-arc-slice">
                  <img loading="lazy" src="/HERO_IMAGE_2.png" alt="Students learning together" />
                </div>
                <div className="about-arc-slice">
                  <img loading="lazy" src="/HERO_BEAUTICIAN.jpg" alt="Women skill development training" />
                </div>
                <div className="about-arc-slice">
                  <img loading="lazy" src="/HERO_RANGAVALLIKA.jpg" alt="Traditional Rangoli cultural art" />
                </div>
              </div>

              <div className="about-logo-circle">
                <img
                  loading="lazy"
                  src="/LOGO.png"
                  alt="Give Laurels Foundation of India Logo"
                  style={{ width: '88px', height: '88px', objectFit: 'contain', marginBottom: '4px' }}
                />
                <div
                  style={{
                    fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    lineHeight: 1.15,
                    color: '#0f1f4b',
                  }}
                >
                  Give Laurels<br />Foundation of India
                </div>
                <div
                  style={{
                    fontFamily: "'Times New Roman', Times, serif",
                    fontStyle: 'italic',
                    fontSize: '0.68rem',
                    color: '#1b5da8',
                    fontWeight: 600,
                    marginTop: '3px',
                  }}
                >
                  Honoring Excellence,<br />Inspiring Future.
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Pill, Two-Tone Heading, 3 Icon Paragraphs, 4 Feature Cards */}
            <div style={{ textAlign: 'left' }}>
              {/* Royal Blue ABOUT US Pill with Icon + Accent Line */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    background: 'linear-gradient(135deg, #2166c2 0%, #174ea6 100%)',
                    color: '#ffffff',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    letterSpacing: '1.1px',
                    padding: '5px 15px',
                    borderRadius: '999px',
                    textTransform: 'uppercase',
                    boxShadow: '0 4px 12px rgba(23, 78, 166, 0.22)',
                  }}
                >
                  <i className="fas fa-users" style={{ fontSize: '11px' }} />
                  <span>ABOUT US</span>
                </span>
                <span style={{ display: 'inline-block', width: '58px', height: '2px', background: '#93c5fd', borderRadius: '2px' }} />
              </div>

              {/* Two-Tone Serif Heading */}
              <h2
                style={{
                  fontFamily: "'Times New Roman', Georgia, serif",
                  fontSize: 'clamp(1.5rem, 2.4vw, 2.15rem)',
                  fontWeight: 800,
                  lineHeight: 1.08,
                  margin: '0 0 4px 0',
                  letterSpacing: '0.4px',
                }}
              >
                <span style={{ display: 'block', color: '#0f1f4b' }}>GIVE LAURELS</span>
                <span style={{ display: 'block', color: '#1b5da8' }}>FOUNDATION OF INDIA</span>
              </h2>

              {/* Italic Subtitle */}
              <p
                style={{
                  fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                  fontStyle: 'italic',
                  fontSize: '0.88rem',
                  fontWeight: 500,
                  color: '#1e293b',
                  margin: '0 0 8px 0',
                }}
              >
                Empowering the next generation through education and opportunity
              </p>

              {/* Short Gold Accent Underline */}
              <div
                style={{
                  width: '72px',
                  height: '3px',
                  borderRadius: '3px',
                  background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)',
                  marginBottom: '12px',
                }}
              />

              {/* 3 Icon-Bullet Mission Paragraphs (Soft Rounded-Square Tiles) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '10px',
                      background: '#e8f1ff',
                      boxShadow: '0 4px 10px rgba(30, 58, 138, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      color: '#1e40af',
                      fontSize: '14px',
                    }}
                  >
                    <i className="fas fa-graduation-cap" />
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.42, color: '#1e293b' }}>
                    Give Laurels Foundation of India is a non-profit educational organization committed to empowering students through talent identification, scholarship programs, competitive examinations, and skill development initiatives.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '10px',
                      background: '#f3e8ff',
                      boxShadow: '0 4px 10px rgba(124, 58, 237, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      color: '#7c3aed',
                      fontSize: '14px',
                    }}
                  >
                    <i className="fas fa-bullseye" />
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.42, color: '#1e293b' }}>
                    Our mission is to identify hidden talent, provide equal opportunities for every learner. We are equally dedicated to women empowerment by promoting access to quality education, leadership development, digital literacy, and scholarship opportunities.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '10px',
                      background: '#e0f2fe',
                      boxShadow: '0 4px 10px rgba(37, 99, 235, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      color: '#2563eb',
                      fontSize: '14px',
                    }}
                  >
                    <i className="fas fa-users" />
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.42, color: '#1e293b' }}>
                    We also strive to support orphaned and underprivileged children by providing educational assistance, mentorship, scholarships, learning resources, and opportunities.
                  </p>
                </div>
              </div>

              {/* 4 Colored Accent Feature Cards */}
              <div className="about-feature-cards">
                {[
                  {
                    title: 'Talent Search',
                    icon: 'fa-search',
                    color: '#0284c7',
                    border: '#bae6fd',
                    bottom: '#0ea5e9',
                    shadow: 'rgba(14, 165, 233, 0.12)',
                  },
                  {
                    title: 'Digital Assessment Platform',
                    icon: 'fa-laptop',
                    color: '#7c3aed',
                    border: '#ddd6fe',
                    bottom: '#8b5cf6',
                    shadow: 'rgba(139, 92, 246, 0.12)',
                  },
                  {
                    title: 'Merit Scholarships',
                    icon: 'fa-graduation-cap',
                    color: '#f59e0b',
                    border: '#fed7aa',
                    bottom: '#fb923c',
                    shadow: 'rgba(251, 146, 60, 0.14)',
                  },
                  {
                    title: 'Career Development',
                    icon: 'fa-chart-line',
                    color: '#16a34a',
                    border: '#bbf7d0',
                    bottom: '#22c55e',
                    shadow: 'rgba(34, 197, 94, 0.12)',
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    style={{
                      background: '#ffffff',
                      borderRadius: '14px',
                      padding: '10px 8px',
                      textAlign: 'center',
                      border: `1.5px solid ${card.border}`,
                      borderBottom: `3px solid ${card.bottom}`,
                      boxShadow: `0 8px 18px ${card.shadow}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                    }}
                  >
                    <i className={`fas ${card.icon}`} style={{ fontSize: '20px', color: card.color }} />
                    <span
                      style={{
                        fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        lineHeight: 1.2,
                        color: '#0f172a',
                      }}
                    >
                      {card.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sweeping Royal-Blue & Gold Bottom Wave */}
          <svg
            viewBox="0 0 1200 70"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              width: '100%',
              height: '28px',
              display: 'block',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          >
            <path d="M0,12 C180,58 380,68 620,46 C860,24 1040,28 1200,14 L1200,70 L0,70 Z" fill="#134e9c" />
            <path d="M0,10 C180,56 380,66 620,44" stroke="#e5b84b" strokeWidth="3.5" fill="none" />
            <path d="M0,36 C280,68 640,34 940,42 C1080,46 1150,36 1200,28 L1200,70 L0,70 Z" fill="#0d3b7d" opacity="0.85" />
          </svg>
        </div>
      </section>

      {/* ===== MISSION & VISION ===== */}
      <section
        className="mission-vision"
        id="mission"
        style={{
          background: 'linear-gradient(180deg, #eff6ff 0%, #f9fcff 55%, #eef4ff 100%)',
          padding: '46px 20px 60px 20px',
          position: 'relative',
          overflow: 'hidden',
          scrollMarginTop: '80px',
        }}
      >
        <div style={{ maxWidth: '1180px', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 2 }}>
          {/* Top Pill Flanked by Lines */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px', marginBottom: '10px' }}>
            <span style={{ display: 'inline-block', width: '54px', height: '1.5px', background: '#93c5fd' }} />
            <span
              style={{
                background: '#dbeafe',
                color: '#1e3a8a',
                fontSize: '0.75rem',
                fontWeight: 800,
                letterSpacing: '1.2px',
                padding: '6px 20px',
                borderRadius: '999px',
                textTransform: 'uppercase',
              }}
            >
              OUR GUIDING PRINCIPLES
            </span>
            <span style={{ display: 'inline-block', width: '54px', height: '1.5px', background: '#93c5fd' }} />
          </div>

          {/* Golden-Laurel Flanked Heading */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '6px' }}>
            <svg width="32" height="40" viewBox="0 0 40 48" fill="none" aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
            </svg>

            <h2
              style={{
                fontFamily: "'Times New Roman', Georgia, serif",
                fontSize: 'clamp(1.85rem, 3vw, 2.6rem)',
                fontWeight: 800,
                margin: 0,
                lineHeight: 1.12,
              }}
            >
              <span style={{ color: '#0f1f4b' }}>Mission </span>
              <span style={{ color: '#1d4ed8' }}>&amp; Vision</span>
            </h2>

            <svg width="32" height="40" viewBox="0 0 40 48" fill="none" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
            </svg>
          </div>

          <p style={{ margin: '0 auto 12px auto', color: '#334155', fontSize: '0.94rem', fontWeight: 500 }}>
            Driving educational excellence across India
          </p>

          {/* Dual Blue-and-Gold Divider */}
          <div style={{ display: 'inline-flex', width: '96px', height: '4px', borderRadius: '4px', overflow: 'hidden', marginBottom: '30px' }}>
            <div style={{ flex: 1, background: '#1d4ed8' }} />
            <div style={{ flex: 1, background: '#f59e0b' }} />
          </div>

          {/* 2-Card Mission & Vision Showcase Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
              gap: '26px',
              textAlign: 'left',
              alignItems: 'stretch',
            }}
          >
            {/* CARD 1: OUR MISSION (ROYAL BLUE) */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                border: '1.5px solid #bfdbfe',
                boxShadow: '0 18px 42px rgba(29, 78, 216, 0.1), 0 4px 12px rgba(0, 0, 0, 0.03)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Royal Blue Header Banner */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #0b3d9c 0%, #1d64d8 100%)',
                  padding: '16px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  color: '#ffffff',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: 'rgba(255, 255, 255, 0.14)',
                      border: '1.5px solid rgba(250, 204, 21, 0.7)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#facc15',
                      fontSize: '20px',
                    }}
                  >
                    <i className="fas fa-bullseye" />
                  </span>
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: '#bfdbfe' }}>
                      PURPOSE &amp; ACTION
                    </div>
                    <h3 style={{ margin: 0, fontFamily: "'Times New Roman', Georgia, serif", fontSize: '1.55rem', fontWeight: 800, color: '#ffffff' }}>
                      Our Mission
                    </h3>
                  </div>
                </div>
                <img
                  loading="lazy"
                  src="/mv_books.png"
                  alt="Mission Education Books"
                  style={{ height: '64px', width: 'auto', objectFit: 'contain', borderRadius: '10px', background: 'rgba(255,255,255,0.92)', padding: '3px' }}
                />
              </div>

              {/* Mission Points */}
              <div style={{ padding: '14px 22px 18px 22px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                {[
                  { icon: '/mv_05.png', text: 'To identify and develop student potential beyond regular classroom learning.' },
                  { icon: '/mv_06.png', text: 'To strengthen logical reasoning, analytical thinking, and decision-making skills.' },
                  { icon: '/mv_07.png', text: 'To encourage healthy academic competition and self-improvement.' },
                  { icon: '/mv_08.png', text: 'To provide students with exposure to aptitude-based assessments from an early age.' },
                  { icon: '/mv_09.png', text: 'To help students build a strong foundation for future competitive examinations and career success.' },
                ].map((pt, idx) => (
                  <div
                    key={pt.icon}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      padding: '12px 4px',
                      borderBottom: idx < 4 ? '1px solid #edf2f7' : 'none',
                    }}
                  >
                    <img
                      loading="lazy"
                      src={pt.icon}
                      alt=""
                      style={{
                        width: '48px',
                        height: '48px',
                        objectFit: 'contain',
                        borderRadius: '12px',
                        flexShrink: 0,
                        display: 'block',
                        boxShadow: '0 2px 6px rgba(15, 39, 94, 0.05)',
                      }}
                    />
                    <span style={{ fontSize: '0.9rem', lineHeight: 1.48, color: '#1e293b', fontWeight: 500 }}>
                      {pt.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* CARD 2: OUR VISION (ROYAL PURPLE) */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                border: '1.5px solid #ddd6fe',
                boxShadow: '0 18px 42px rgba(124, 58, 237, 0.1), 0 4px 12px rgba(0, 0, 0, 0.03)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Royal Purple Header Banner */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #5b21b6 0%, #8b5cf6 100%)',
                  padding: '16px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  color: '#ffffff',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: 'rgba(255, 255, 255, 0.14)',
                      border: '1.5px solid rgba(250, 204, 21, 0.7)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#facc15',
                      fontSize: '20px',
                    }}
                  >
                    <i className="fas fa-eye" />
                  </span>
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: '#ede9fe' }}>
                      FUTURE &amp; IMPACT
                    </div>
                    <h3 style={{ margin: 0, fontFamily: "'Times New Roman', Georgia, serif", fontSize: '1.55rem', fontWeight: 800, color: '#ffffff' }}>
                      Our Vision
                    </h3>
                  </div>
                </div>
                <img
                  loading="lazy"
                  src="/mv_mountain.png"
                  alt="Vision Summit Flag"
                  style={{ height: '64px', width: 'auto', objectFit: 'contain', borderRadius: '10px', background: 'rgba(255,255,255,0.92)', padding: '3px' }}
                />
              </div>

              {/* Vision Points */}
              <div style={{ padding: '14px 22px 18px 22px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                {[
                  { icon: '/mv_10.png', text: 'To provide a future where every individual has access to quality education and equal opportunities.' },
                  { icon: '/mv_11.png', text: 'To nurture excellence in academics, sports, innovation, arts, and leadership through recognition and encouragement.' },
                  { icon: '/mv_12.png', text: 'To empower students with scholarships, skill development, and career opportunities for lifelong success.' },
                  { icon: '/mv_13.png', text: 'To inspire educational excellence by promoting institutions, research, training, and digital learning initiatives.' },
                  { icon: '/mv_14.png', text: 'To create an inclusive society by supporting women, underprivileged, and orphaned children.' },
                ].map((pt, idx) => (
                  <div
                    key={pt.icon}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      padding: '12px 4px',
                      borderBottom: idx < 4 ? '1px solid #edf2f7' : 'none',
                    }}
                  >
                    <img
                      loading="lazy"
                      src={pt.icon}
                      alt=""
                      style={{
                        width: '48px',
                        height: '48px',
                        objectFit: 'contain',
                        borderRadius: '12px',
                        flexShrink: 0,
                        display: 'block',
                        boxShadow: '0 2px 6px rgba(124, 58, 237, 0.05)',
                      }}
                    />
                    <span style={{ fontSize: '0.9rem', lineHeight: 1.48, color: '#1e293b', fontWeight: 500 }}>
                      {pt.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== OUR EXAMINATION / OUR PROGRAMS SECTION ===== */}
      <section
        id="our-examination"
        style={{
          background: '#ffffff',
          padding: '30px 20px 36px 20px',
          width: '100%',
          boxSizing: 'border-box',
          scrollMarginTop: '80px',
        }}
      >
        <div style={{ maxWidth: '1220px', margin: '0 auto', textAlign: 'center' }}>
          {/* Top Pill Badge */}
          <div style={{ marginBottom: '6px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: '#dbeafe',
                color: '#1e3a8a',
                fontSize: '0.76rem',
                fontWeight: 800,
                letterSpacing: '1.1px',
                padding: '4px 14px',
                borderRadius: '999px',
                textTransform: 'uppercase',
              }}
            >
              <i className="fas fa-graduation-cap" />
              <span>OUR PROGRAMS &amp; INITIATIVES</span>
            </span>
          </div>

          {/* Heading Flanked by Golden Laurels */}
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '14px', marginBottom: '8px' }}>
            <svg width="28" height="34" viewBox="0 0 40 48" fill="none" aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
              <ellipse cx="17" cy="6" rx="5.5" ry="2.5" transform="rotate(15 17 6)" fill="#f3c458" />
            </svg>

            <h2
              style={{
                fontFamily: "'Times New Roman', Georgia, serif",
                fontSize: 'clamp(1.65rem, 2.5vw, 2.2rem)',
                fontWeight: 800,
                margin: 0,
                letterSpacing: '-0.01em',
                lineHeight: 1.1,
              }}
            >
              <span style={{ color: '#0f1f4b' }}>Our </span>
              <span style={{ color: '#1d4ed8' }}>Programs</span>
            </h2>

            <svg width="28" height="34" viewBox="0 0 40 48" fill="none" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
              <ellipse cx="17" cy="6" rx="5.5" ry="2.5" transform="rotate(15 17 6)" fill="#f3c458" />
            </svg>
          </div>

          {/* Subtitle */}
          <p
            style={{
              margin: '0 auto 8px auto',
              maxWidth: '680px',
              color: '#334155',
              fontSize: '0.86rem',
              fontWeight: 500,
            }}
          >
            Diverse educational, skill development and cultural programs for students, youth and communities.
          </p>

          {/* Dual Blue-and-Gold Divider */}
          <div style={{ display: 'inline-flex', width: '110px', height: '4px', borderRadius: '4px', overflow: 'hidden', marginBottom: '20px' }}>
            <div style={{ flex: 1, background: '#1d4ed8' }} />
            <div style={{ flex: 1, background: '#f59e0b' }} />
          </div>

          {/* 3-Card Brand-Themed Showcase Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: '22px',
              alignItems: 'stretch',
              textAlign: 'left',
            }}
          >
            {/* ==================== CARD 1: GTST+ 2026 (ROYAL BLUE) ==================== */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                boxShadow: '0 18px 42px rgba(29, 78, 216, 0.12), 0 4px 12px rgba(0, 0, 0, 0.04)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: '1px solid #dbeafe',
                position: 'relative',
              }}
            >
              {/* Royal Blue Top Header Bar */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #0a3c9e 0%, #1d64d8 100%)',
                  padding: '7px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  color: '#ffffff',
                }}
              >
                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#ffffff', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <img loading="lazy" src="/LOGO.png" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <span style={{ fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.6px', textTransform: 'uppercase' }}>
                  GIVE LAURELS FOUNDATION OF INDIA
                </span>
              </div>

              {/* Upper Soft-Blue Visual Header with Trophy Illustration */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #f0f7ff 0%, #dbeafe 100%)',
                  padding: '10px 15px 9px 15px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <div style={{ flex: 1 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      background: '#bfdbfe',
                      color: '#1e3a8a',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      letterSpacing: '0.7px',
                      padding: '4px 12px',
                      borderRadius: '999px',
                      marginBottom: '5px',
                    }}
                  >
                    REGISTRATION OPEN
                  </span>
                  <h3
                    style={{
                      fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                      fontSize: '1.42rem',
                      fontWeight: 900,
                      color: '#0f1f4b',
                      margin: '0 0 6px 0',
                      lineHeight: 1.1,
                    }}
                  >
                    GTST+ 2026
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.76rem', lineHeight: 1.35, color: '#334155' }}>
                    India&apos;s most trusted scholarship test for classes 6–9, to assess, improve &amp; achieve.
                  </p>
                </div>

                {/* Golden Trophy + Books Illustration */}
                <div style={{ flexShrink: 0 }}>
                  <img
                    loading="lazy"
                    src="/PROGRAM_GTST.png"
                    alt="GTST+ Scholarship Trophy"
                    style={{ width: '92px', height: '92px', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' }}
                  />
                </div>
              </div>

              {/* Body: 5 Schedule Boxes + Buttons */}
              <div style={{ padding: '10px 14px 12px 14px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px', marginBottom: '10px' }}>
                  <div style={{ background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: '11px', padding: '6px 8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="far fa-calendar-check" style={{ color: '#2563eb', fontSize: '15px' }} />
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>Reg. Open</div>
                      <div style={{ fontSize: '0.8rem', color: '#0f172a', fontWeight: 800 }}>15 Jul 2026</div>
                    </div>
                  </div>

                  <div style={{ background: '#f5f3ff', border: '1px solid #ede9fe', borderRadius: '11px', padding: '6px 8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="far fa-calendar-times" style={{ color: '#7c3aed', fontSize: '15px' }} />
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>Reg. Closes</div>
                      <div style={{ fontSize: '0.8rem', color: '#0f172a', fontWeight: 800 }}>{EXAM_SCHEDULE.registrationCloses || '10 December 2026'}</div>
                    </div>
                  </div>

                  <div style={{ background: '#ecfdf5', border: '1px solid #d1fae5', borderRadius: '11px', padding: '6px 8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="far fa-calendar-alt" style={{ color: '#059669', fontSize: '15px' }} />
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>Mock Exam 1</div>
                      <div style={{ fontSize: '0.8rem', color: '#0f172a', fontWeight: 800 }}>{EXAM_SCHEDULE.mockExam1 || '11 October 2026'}</div>
                    </div>
                  </div>

                  <div style={{ background: '#eef2ff', border: '1px solid #e0e7ff', borderRadius: '11px', padding: '6px 8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="far fa-calendar-alt" style={{ color: '#4f46e5', fontSize: '15px' }} />
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>Final Exam</div>
                      <div style={{ fontSize: '0.8rem', color: '#0f172a', fontWeight: 800 }}>{EXAM_SCHEDULE.finalExam}</div>
                    </div>
                  </div>

                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <Link
                    to="/register"
                    style={{
                      flex: 1.25,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      background: 'linear-gradient(135deg, #0ea5e9 0%, #1d4ed8 100%)',
                      color: '#ffffff',
                      padding: '8px 12px',
                      borderRadius: '999px',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      textDecoration: 'none',
                      boxShadow: '0 6px 16px rgba(29, 78, 216, 0.28)',
                    }}
                  >
                    <i className="fas fa-paper-plane" style={{ fontSize: '12px' }} />
                    <span>Register Now &rarr;</span>
                  </Link>

                  <Link
                    to="/gtst"
                    style={{
                      flex: 0.9,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      background: '#ffffff',
                      color: '#1e3a8a',
                      border: '1.5px solid #93c5fd',
                      padding: '7px 12px',
                      borderRadius: '999px',
                      fontWeight: 700,
                      fontSize: '0.79rem',
                      textDecoration: 'none',
                    }}
                  >
                    <i className="fas fa-info-circle" style={{ fontSize: '13px' }} />
                    <span>View More</span>
                  </Link>
                </div>
              </div>

              {/* Royal Blue Bottom Wave */}
              <svg viewBox="0 0 400 24" preserveAspectRatio="none" style={{ width: '100%', height: '10px', display: 'block' }}>
                <path d="M0,4 C110,24 270,22 400,6 L400,24 L0,24 Z" fill="url(#gtstWave)" />
                <defs>
                  <linearGradient id="gtstWave" x1="0" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#1d4ed8" />
                    <stop offset="1" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* ==================== CARD 2: FREE BEAUTICIAN TRAINING (PINK) ==================== */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                boxShadow: '0 18px 42px rgba(219, 39, 119, 0.12), 0 4px 12px rgba(0, 0, 0, 0.04)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: '1px solid #fbcfe8',
                position: 'relative',
              }}
            >
              {/* Magenta-Pink Top Header Bar */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #9d174d 0%, #db2777 100%)',
                  padding: '7px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  color: '#ffffff',
                }}
              >
                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#ffffff', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <img loading="lazy" src="/LOGO.png" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <span style={{ fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.6px', textTransform: 'uppercase' }}>
                  GIVE LAURELS FOUNDATION OF INDIA
                </span>
              </div>

              {/* Upper Soft-Pink Visual Header with Makeup Brushes Illustration */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #fff1f2 0%, #fce7f3 100%)',
                  padding: '10px 15px 9px 15px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <div style={{ flex: 1 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      background: '#fbcfe8',
                      color: '#9d174d',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      letterSpacing: '0.7px',
                      padding: '4px 12px',
                      borderRadius: '999px',
                      marginBottom: '5px',
                    }}
                  >
                    REGISTRATION OPEN
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span
                      style={{
                        background: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
                        color: '#ffffff',
                        fontSize: '0.78rem',
                        fontWeight: 900,
                        padding: '4px 11px',
                        borderRadius: '999px',
                        flexShrink: 0,
                      }}
                    >
                      FREE
                    </span>
                    <h3
                      style={{
                        fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                        fontSize: '1.02rem',
                        fontWeight: 900,
                        color: '#0f1f4b',
                        margin: 0,
                        lineHeight: 1.15,
                      }}
                    >
                      BEAUTICIAN<br />TRAINING COURSE
                    </h3>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.76rem', lineHeight: 1.35, color: '#475569' }}>
                    Learn professional beauty, hair care, skin care and styling skills.
                  </p>
                </div>

                {/* Makeup Brushes Illustration */}
                <div style={{ flexShrink: 0 }}>
                  <img
                    loading="lazy"
                    src="/PROGRAM_BEAUTICIAN.png"
                    alt="Free Beautician Training Brushes"
                    style={{ width: '92px', height: '92px', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' }}
                  />
                </div>
              </div>

              {/* Body: 4 Feature Boxes + Buttons */}
              <div style={{ padding: '10px 14px 12px 14px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px', marginBottom: '10px' }}>
                  <div style={{ background: '#fff7ed', border: '1px solid #ffedd5', borderRadius: '11px', padding: '7px 8px', display: 'flex', alignItems: 'center', gap: '9px' }}>
                    <i className="far fa-calendar-alt" style={{ color: '#ea580c', fontSize: '16px' }} />
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>Duration:</div>
                      <div style={{ fontSize: '0.79rem', color: '#0f172a', fontWeight: 800 }}>1 Month</div>
                    </div>
                  </div>

                  <div style={{ background: '#faf5ff', border: '1px solid #f3e8ff', borderRadius: '11px', padding: '7px 8px', display: 'flex', alignItems: 'center', gap: '9px' }}>
                    <i className="far fa-user" style={{ color: '#9333ea', fontSize: '16px' }} />
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>Eligibility:</div>
                      <div style={{ fontSize: '0.79rem', color: '#0f172a', fontWeight: 800 }}>Age 18–28</div>
                    </div>
                  </div>

                  <div style={{ background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: '11px', padding: '7px 8px', display: 'flex', alignItems: 'center', gap: '9px' }}>
                    <i className="fas fa-graduation-cap" style={{ color: '#2563eb', fontSize: '16px' }} />
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>Qualification:</div>
                      <div style={{ fontSize: '0.79rem', color: '#0f172a', fontWeight: 800 }}>10th &amp; Above</div>
                    </div>
                  </div>

                  <div style={{ background: '#fff1f2', border: '1px solid #ffe4e6', borderRadius: '11px', padding: '7px 8px', display: 'flex', alignItems: 'center', gap: '9px' }}>
                    <i className="fas fa-users" style={{ color: '#e11d48', fontSize: '16px' }} />
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>Limited Seats:</div>
                      <div style={{ fontSize: '0.79rem', color: '#0f172a', fontWeight: 800 }}>25</div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <a
                    href="https://www.beautician.givelaurelsfoundation.com/register"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      flex: 1.25,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      background: 'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
                      color: '#ffffff',
                      padding: '8px 12px',
                      borderRadius: '999px',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      textDecoration: 'none',
                      boxShadow: '0 6px 16px rgba(219, 39, 119, 0.28)',
                    }}
                  >
                    <i className="fas fa-user-plus" style={{ fontSize: '12px' }} />
                    <span>Register Now &rarr;</span>
                  </a>

                  <a
                    href="https://www.beautician.givelaurelsfoundation.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      flex: 0.9,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      background: '#ffffff',
                      color: '#9d174d',
                      border: '1.5px solid #f9a8d4',
                      padding: '7px 12px',
                      borderRadius: '999px',
                      fontWeight: 700,
                      fontSize: '0.79rem',
                      textDecoration: 'none',
                    }}
                  >
                    <i className="fas fa-info-circle" style={{ fontSize: '13px' }} />
                    <span>View More</span>
                  </a>
                </div>
              </div>

              {/* Pink Bottom Wave */}
              <svg viewBox="0 0 400 24" preserveAspectRatio="none" style={{ width: '100%', height: '10px', display: 'block' }}>
                <path d="M0,4 C110,24 270,22 400,6 L400,24 L0,24 Z" fill="url(#pinkWave)" />
                <defs>
                  <linearGradient id="pinkWave" x1="0" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#9d174d" />
                    <stop offset="1" stopColor="#f472b6" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* ==================== CARD 3: RANGAVALLIKA (SAFFRON / ORANGE) ==================== */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                boxShadow: '0 18px 42px rgba(234, 88, 12, 0.12), 0 4px 12px rgba(0, 0, 0, 0.04)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: '1px solid #fed7aa',
                position: 'relative',
              }}
            >
              {/* Saffron-Orange Top Header Bar */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #c2410c 0%, #f97316 100%)',
                  padding: '7px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  color: '#ffffff',
                }}
              >
                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#ffffff', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <img loading="lazy" src="/LOGO.png" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <span style={{ fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.6px', textTransform: 'uppercase' }}>
                  GIVE LAURELS FOUNDATION OF INDIA
                </span>
              </div>

              {/* Upper Soft-Warm Visual Header with Rangoli Mandala Illustration */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)',
                  padding: '10px 15px 9px 15px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <div style={{ flex: 1 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      background: '#fed7aa',
                      color: '#9a3412',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      letterSpacing: '0.7px',
                      padding: '4px 12px',
                      borderRadius: '999px',
                      marginBottom: '5px',
                    }}
                  >
                    CULTURAL EVENT
                  </span>
                  <h3
                    style={{
                      fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                      fontSize: '1.25rem',
                      fontWeight: 900,
                      color: '#9a3412',
                      margin: '0 0 2px 0',
                      lineHeight: 1.1,
                      letterSpacing: '0.3px',
                    }}
                  >
                    RANGAVALLIKA
                  </h3>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '5px' }}>
                    Traditional Rangoli &amp; Cultural Art
                  </div>
                  <p style={{ margin: 0, fontSize: '0.75rem', lineHeight: 1.35, color: '#475569' }}>
                    Celebrate Indian heritage, creativity, and artistry through vibrant traditional Rangoli &amp; Muggulu competitions.
                  </p>
                </div>

                {/* Colorful Rangoli Mandala Illustration */}
                <div style={{ flexShrink: 0 }}>
                  <img
                    loading="lazy"
                    src="/PROGRAM_RANGAVALLIKA.png"
                    alt="Rangavallika Traditional Rangoli"
                    style={{ width: '92px', height: '92px', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' }}
                  />
                </div>
              </div>

              {/* Body: 4 Vertical Compact Highlight Columns + Buttons */}
              <div style={{ padding: '10px 14px 12px 14px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '5px', marginBottom: '10px' }}>
                  <div style={{ background: '#fffbeb', border: '1px solid #fef3c7', borderRadius: '11px', padding: '8px 4px', textAlign: 'center' }}>
                    <i className="fas fa-palette" style={{ color: '#ea580c', fontSize: '18px', marginBottom: '6px', display: 'block' }} />
                    <div style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: 600 }}>Theme:</div>
                    <div style={{ fontSize: '0.74rem', color: '#0f172a', fontWeight: 800, lineHeight: 1.2 }}>Traditional Art</div>
                  </div>

                  <div style={{ background: '#fdf2f8', border: '1px solid #fce7f3', borderRadius: '11px', padding: '8px 4px', textAlign: 'center' }}>
                    <i className="fas fa-users" style={{ color: '#db2777', fontSize: '18px', marginBottom: '6px', display: 'block' }} />
                    <div style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: 600 }}>Open For:</div>
                    <div style={{ fontSize: '0.74rem', color: '#0f172a', fontWeight: 800, lineHeight: 1.2 }}>All Ages</div>
                  </div>

                  <div style={{ background: '#fff7ed', border: '1px solid #ffedd5', borderRadius: '11px', padding: '8px 4px', textAlign: 'center' }}>
                    <i className="fas fa-trophy" style={{ color: '#d97706', fontSize: '18px', marginBottom: '6px', display: 'block' }} />
                    <div style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: 600 }}>Rewards:</div>
                    <div style={{ fontSize: '0.74rem', color: '#0f172a', fontWeight: 800, lineHeight: 1.2 }}>Prizes &amp; Awards</div>
                  </div>

                  <div style={{ background: '#ecfdf5', border: '1px solid #d1fae5', borderRadius: '11px', padding: '8px 4px', textAlign: 'center' }}>
                    <i className="fas fa-certificate" style={{ color: '#059669', fontSize: '18px', marginBottom: '6px', display: 'block' }} />
                    <div style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: 600 }}>Recognition:</div>
                    <div style={{ fontSize: '0.74rem', color: '#0f172a', fontWeight: 800, lineHeight: 1.2 }}>Certificates</div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <a
                    href="https://rangoli.givelaurelsfoundation.com/register"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      flex: 1.25,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
                      color: '#ffffff',
                      padding: '8px 12px',
                      borderRadius: '999px',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      textDecoration: 'none',
                      boxShadow: '0 6px 16px rgba(234, 88, 12, 0.28)',
                    }}
                  >
                    <i className="fas fa-pen-fancy" style={{ fontSize: '12px' }} />
                    <span>Register Now &rarr;</span>
                  </a>

                  <a
                    href="https://rangoli.givelaurelsfoundation.com/#home"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      flex: 0.9,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      background: '#ffffff',
                      color: '#9a3412',
                      border: '1.5px solid #fdba74',
                      padding: '7px 12px',
                      borderRadius: '999px',
                      fontWeight: 700,
                      fontSize: '0.79rem',
                      textDecoration: 'none',
                    }}
                  >
                    <i className="fas fa-info-circle" style={{ fontSize: '13px' }} />
                    <span>View More</span>
                  </a>
                </div>
              </div>

              {/* Saffron Bottom Wave */}
              <svg viewBox="0 0 400 24" preserveAspectRatio="none" style={{ width: '100%', height: '10px', display: 'block' }}>
                <path d="M0,4 C110,24 270,22 400,6 L400,24 L0,24 Z" fill="url(#saffronWave)" />
                <defs>
                  <linearGradient id="saffronWave" x1="0" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#c2410c" />
                    <stop offset="1" stopColor="#fbbf24" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CORE FOCUS AREAS SECTION ===== */}
      <section
        id="our-core-values"
        style={{
          background: 'linear-gradient(180deg, #eff6ff 0%, #f9fcff 55%, #eef4ff 100%)',
          padding: '44px 20px 58px 20px',
          position: 'relative',
          overflow: 'hidden',
          scrollMarginTop: '80px',
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 2 }}>
          {/* Top Pill with Flanked Thin Lines */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px', marginBottom: '10px' }}>
            <span style={{ display: 'inline-block', width: '54px', height: '1.5px', background: '#93c5fd' }} />
            <span
              style={{
                background: '#dbeafe',
                color: '#1e3a8a',
                fontSize: '0.75rem',
                fontWeight: 800,
                letterSpacing: '1.2px',
                padding: '6px 20px',
                borderRadius: '999px',
                textTransform: 'uppercase',
              }}
            >
              OUR CORE VALUES
            </span>
            <span style={{ display: 'inline-block', width: '54px', height: '1.5px', background: '#93c5fd' }} />
          </div>

          {/* Golden-Laurel Flanked Two-Tone Heading */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '6px' }}>
            <svg width="32" height="40" viewBox="0 0 40 48" fill="none" aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
            </svg>

            <h2
              style={{
                fontFamily: "'Times New Roman', Georgia, serif",
                fontSize: 'clamp(1.85rem, 3vw, 2.6rem)',
                fontWeight: 800,
                margin: 0,
                lineHeight: 1.12,
              }}
            >
              <span style={{ color: '#0f1f4b' }}>Our Core </span>
              <span style={{ color: '#1d4ed8' }}>Focus Areas</span>
            </h2>

            <svg width="32" height="40" viewBox="0 0 40 48" fill="none" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
            </svg>
          </div>

          {/* Subtitle */}
          <p style={{ margin: '0 auto 12px auto', color: '#334155', fontSize: '0.94rem', fontWeight: 500 }}>
            Driving impact through six key pillars of action
          </p>

          {/* Dual Blue-and-Gold Divider */}
          <div style={{ display: 'inline-flex', width: '96px', height: '4px', borderRadius: '4px', overflow: 'hidden', marginBottom: '30px' }}>
            <div style={{ flex: 1, background: '#1d4ed8' }} />
            <div style={{ flex: 1, background: '#f59e0b' }} />
          </div>

          {/* 6-Card Modern Grid (3x2 on desktop) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: '20px',
              textAlign: 'left',
            }}
          >
            {[
              {
                title: 'Scholarships &\nFinancial Assistance',
                desc: 'Our initiatives aim to provide scholarships, fee assistance, and educational support for meritorious students.',
                badgeBg: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                badgeIcon: 'fa-graduation-cap',
                cardBg: 'linear-gradient(135deg, #f4f9ff 0%, #eaf3ff 100%)',
                border: '#93c5fd',
                shadow: 'rgba(37, 99, 235, 0.1)',
                tag1: { icon: 'fa-medal', color: '#2563eb', text: 'Merit Scholarships' },
                tag2: { icon: 'fa-hand-holding-usd', color: '#d97706', text: 'Financial Aid' },
                art: (
                  <img
                    loading="lazy"
                    src="/FOCUS_SCHOLARSHIPS.png"
                    alt="Scholarships and Financial Assistance"
                    style={{ width: '96px', height: '86px', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' }}
                  />
                ),
              },
              {
                title: 'Awards and\nRecognition',
                desc: 'We aim to recognize outstanding achievements in academics, sports, innovation, leadership, and arts.',
                badgeBg: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                badgeIcon: 'fa-trophy',
                cardBg: 'linear-gradient(135deg, #fffdf4 0%, #fef7dc 100%)',
                border: '#fcd34d',
                shadow: 'rgba(217, 119, 6, 0.1)',
                tag1: { icon: 'fa-star', color: '#f59e0b', text: 'Laurels Awards' },
                tag2: { icon: 'fa-award', color: '#dc2626', text: 'Sports Honors' },
                art: (
                  <img
                    loading="lazy"
                    src="/FOCUS_AWARDS.png"
                    alt="Awards and Recognition"
                    style={{ width: '96px', height: '86px', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' }}
                  />
                ),
              },
              {
                title: 'Career &\nSkill Development',
                desc: 'Our programs aim to build professional skills, communication, soft skills, and career readiness for students.',
                badgeBg: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                badgeIcon: 'fa-laptop',
                cardBg: 'linear-gradient(135deg, #f2fdf8 0%, #e4faef 100%)',
                border: '#6ee7b7',
                shadow: 'rgba(16, 185, 129, 0.1)',
                tag1: { icon: 'fa-briefcase', color: '#059669', text: 'Skill Programs' },
                tag2: { icon: 'fa-cogs', color: '#0284c7', text: 'Soft Skills' },
                art: (
                  <img
                    loading="lazy"
                    src="/FOCUS_CAREER.png"
                    alt="Career and Skill Development"
                    style={{ width: '96px', height: '86px', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' }}
                  />
                ),
              },
              {
                title: 'Women\nEmpowerment',
                desc: 'Our initiatives aim to empower women through leadership programs, skill training, and self-reliance opportunities.',
                badgeBg: 'linear-gradient(135deg, #9333ea 0%, #7e22ce 100%)',
                badgeIcon: 'fa-venus',
                cardBg: 'linear-gradient(135deg, #fbf7ff 0%, #f3e8ff 100%)',
                border: '#d8b4fe',
                shadow: 'rgba(147, 51, 234, 0.1)',
                tag1: { icon: 'fa-users', color: '#7e22ce', text: 'Leadership' },
                tag2: { icon: 'fa-seedling', color: '#16a34a', text: 'Self-Reliance' },
                art: (
                  <img
                    loading="lazy"
                    src="/FOCUS_WOMEN.png"
                    alt="Women Empowerment"
                    style={{ width: '96px', height: '86px', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' }}
                  />
                ),
              },
              {
                title: 'Community\nWelfare',
                desc: 'Our welfare mission aims to support health awareness, nutrition drives, fitness initiatives, and social care.',
                badgeBg: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
                badgeIcon: 'fa-heart',
                cardBg: 'linear-gradient(135deg, #fff5f9 0%, #fce7f3 100%)',
                border: '#f9a8d4',
                shadow: 'rgba(236, 72, 153, 0.1)',
                tag1: { icon: 'fa-heartbeat', color: '#e11d48', text: 'Health Drives' },
                tag2: { icon: 'fa-leaf', color: '#16a34a', text: 'Grassroots' },
                art: (
                  <img
                    loading="lazy"
                    src="/FOCUS_COMMUNITY.png"
                    alt="Community Welfare"
                    style={{ width: '96px', height: '86px', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' }}
                  />
                ),
              },
              {
                title: 'CSR &\nSocial Impact',
                desc: 'We aim to collaborate with partner organizations to implement impactful CSR initiatives and awareness campaigns.',
                badgeBg: 'linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)',
                badgeIcon: 'fa-handshake',
                cardBg: 'linear-gradient(135deg, #f0fdff 0%, #e0f7fa 100%)',
                border: '#67e8f9',
                shadow: 'rgba(6, 182, 212, 0.1)',
                tag1: { icon: 'fa-building', color: '#0284c7', text: 'CSR Partners' },
                tag2: { icon: 'fa-bullhorn', color: '#7c3aed', text: 'Campaigns' },
                art: (
                  <img
                    loading="lazy"
                    src="/FOCUS_CSR.png"
                    alt="CSR and Social Impact"
                    style={{ width: '96px', height: '86px', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' }}
                  />
                ),
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  background: item.cardBg,
                  border: `1.5px solid ${item.border}`,
                  borderRadius: '20px',
                  padding: '18px 18px 14px 18px',
                  boxShadow: `0 12px 28px ${item.shadow}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  {/* Card Header: Circular Icon + Bold Serif Title */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: item.badgeBg,
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        fontSize: '16px',
                        boxShadow: '0 6px 14px rgba(15, 23, 42, 0.14)',
                      }}
                    >
                      <i className={`fas ${item.badgeIcon}`} />
                    </div>
                    <h3
                      style={{
                        fontFamily: "'Times New Roman', Georgia, serif",
                        fontSize: '1.22rem',
                        fontWeight: 800,
                        color: '#0f1f4b',
                        margin: 0,
                        lineHeight: 1.16,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {item.title}
                    </h3>
                  </div>

                  {/* Description Left + Illustration Right */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '12px' }}>
                    <p style={{ margin: 0, fontSize: '0.83rem', lineHeight: 1.48, color: '#1e293b', flex: 1 }}>
                      {item.desc}
                    </p>
                    <div style={{ flexShrink: 0 }}>{item.art}</div>
                  </div>
                </div>

                {/* Bottom Two-Tag Strip */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto 1fr',
                    alignItems: 'center',
                    background: 'rgba(255, 255, 255, 0.78)',
                    borderTop: '1px solid rgba(15, 23, 42, 0.08)',
                    borderRadius: '12px',
                    padding: '9px 10px',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
                    <i className={`fas ${item.tag1.icon}`} style={{ color: item.tag1.color, fontSize: '14px' }} />
                    <span>{item.tag1.text}</span>
                  </div>
                  <div style={{ width: '1px', height: '18px', background: '#cbd5e1' }} />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
                    <i className={`fas ${item.tag2.icon}`} style={{ color: item.tag2.color, fontSize: '14px' }} />
                    <span>{item.tag2.text}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sweeping Royal-Blue & Gold Bottom Wave */}
        <svg
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '28px',
            display: 'block',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          <path d="M0,18 C260,54 680,44 1200,8 L1200,60 L0,60 Z" fill="#0d3b7d" />
          <path d="M0,16 C260,52 680,42 1200,6" stroke="#e5b84b" strokeWidth="3.5" fill="none" />
        </svg>
      </section>

{/* ===== REAL STUDENT TESTIMONIALS & FEEDBACK SECTION ===== */}
      <section
        id="student-feedback"
        style={{
          background: 'linear-gradient(180deg, #eff6ff 0%, #f9fcff 55%, #eef4ff 100%)',
          padding: '44px 20px 64px 20px',
          position: 'relative',
          overflow: 'hidden',
          scrollMarginTop: '80px',
        }}
      >
        <div style={{ maxWidth: '1160px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
          {/* Section Heading Header */}
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            {/* Top Pill Flanked by Thin Blue Lines */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px', marginBottom: '10px' }}>
              <span style={{ display: 'inline-block', width: '54px', height: '1.5px', background: '#93c5fd' }} />
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  background: '#dbeafe',
                  color: '#1e3a8a',
                  padding: '5px 18px',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                }}
              >
                <i className="far fa-comment-dots" style={{ fontSize: '13px', color: '#1d4ed8' }} />
                <span>VERIFIED STUDENT EXPERIENCES &amp; FEEDBACK</span>
              </span>
              <span style={{ display: 'inline-block', width: '54px', height: '1.5px', background: '#93c5fd' }} />
            </div>

            {/* Golden-Laurel Flanked Two-Tone Heading */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '8px' }}>
              <svg width="30" height="38" viewBox="0 0 40 48" fill="none" aria-hidden="true">
                <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
                <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
                <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
                <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
                <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
                <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
                <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
              </svg>

              <h2
                style={{
                  fontFamily: "'Times New Roman', Georgia, serif",
                  fontSize: 'clamp(1.7rem, 2.8vw, 2.35rem)',
                  fontWeight: 800,
                  margin: 0,
                  letterSpacing: '-0.01em',
                  lineHeight: 1.15,
                }}
              >
                <span style={{ color: '#0f1f4b' }}>What Our Students Say About </span>
                <span style={{ color: '#1d4ed8' }}>GTST+ Mock Exam 1</span>
              </h2>

              <svg width="30" height="38" viewBox="0 0 40 48" fill="none" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
                <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
                <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
                <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
                <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
                <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
                <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
                <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
              </svg>
            </div>

            <p
              style={{
                maxWidth: '720px',
                margin: '0 auto 12px auto',
                fontSize: '0.92rem',
                color: '#334155',
                lineHeight: 1.55,
                fontWeight: 500,
              }}
            >
              Real, authentic feedback directly from students who participated in our online scholarship examinations. Hear how GTST+ builds critical reasoning, confidence, and academic excellence.
            </p>

            {/* Dual Blue-and-Gold Divider */}
            <div style={{ display: 'inline-flex', width: '96px', height: '4px', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ flex: 1, background: '#1d4ed8' }} />
              <div style={{ flex: 1, background: '#f59e0b' }} />
            </div>
          </div>

          {/* 2-Column Responsive Showcase Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: '26px',
              alignItems: 'stretch',
            }}
          >
            {/* COLUMN 1: Detailed Student Review & Insights Card (Blue/Navy/White/Gold) */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                border: '1.5px solid #dbeafe',
                padding: 'clamp(20px, 2.6vw, 28px)',
                boxShadow: '0 18px 44px rgba(15, 39, 94, 0.09), 0 4px 14px rgba(0, 0, 0, 0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Top-Left Diagonal Gold Ribbon Accent */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: '12px',
                  left: '-38px',
                  width: '115px',
                  height: '18px',
                  transform: 'rotate(-45deg)',
                  background: 'linear-gradient(90deg, #b45309 0%, #facc15 50%, #d97706 100%)',
                  boxShadow: '0 3px 8px rgba(180, 83, 9, 0.25)',
                }}
              />

              <div>
                {/* Author Info Bar */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid #e8f1ff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '13px' }}>
                    <div
                      style={{
                        width: '50px',
                        height: '50px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #1d4ed8 0%, #0f2d7a 100%)',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '17px',
                        boxShadow: '0 6px 16px rgba(29, 78, 216, 0.28)',
                        flexShrink: 0,
                      }}
                    >
                      MK
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f1f4b', letterSpacing: '-0.2px' }}>
                        Marella VSN SS Kaveri
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>GTST+ Mock 1 Participant</span>
                        <span style={{ background: '#dcfce7', color: '#15803d', fontSize: '0.7rem', fontWeight: 800, padding: '2px 9px', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <i className="fas fa-check-circle" style={{ fontSize: '10px' }} /> Verified Exam Taker
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rating Stars & Exam Date */}
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#f59e0b', fontSize: '13px', letterSpacing: '2px' }}>
                      <i className="fas fa-star" />
                      <i className="fas fa-star" />
                      <i className="fas fa-star" />
                      <i className="fas fa-star" />
                      <i className="fas fa-star" />
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#475569', fontWeight: 700, marginTop: '3px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <i className="far fa-calendar-alt" style={{ color: '#1d4ed8' }} />
                      <span>Mock 1: 16 Oct 2026</span>
                    </div>
                  </div>
                </div>

                {/* Key Takeaways Tag Pills */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', marginBottom: '16px' }}>
                  <span style={{ background: '#e8f3ff', border: '1px solid #bfdbfe', color: '#1e3a8a', padding: '6px 12px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <i className="fas fa-brain" style={{ color: '#2563eb' }} /> Learned Reasoning Skills
                  </span>
                  <span style={{ background: '#f3e8ff', border: '1px solid #ddd6fe', color: '#5b21b6', padding: '6px 12px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <i className="far fa-clock" style={{ color: '#7c3aed' }} /> 60 Qs / 60 Mins Format
                  </span>
                  <span style={{ background: '#fef3c7', border: '1px solid #fde68a', color: '#92400e', padding: '6px 12px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <i className="fas fa-headset" style={{ color: '#d97706' }} /> 3 Dedicated Support Helplines
                  </span>
                  <span style={{ background: '#fce7f3', border: '1px solid #fbcfe8', color: '#9d174d', padding: '6px 12px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <i className="fas fa-book-open" style={{ color: '#db2777' }} /> Helpful for School Exams
                  </span>
                </div>

                {/* Testimonial Quote Content */}
                <div
                  style={{
                    position: 'relative',
                    fontSize: '0.88rem',
                    lineHeight: 1.65,
                    color: '#1e293b',
                    background: '#f4f9ff',
                    borderLeft: '4px solid #2563eb',
                    borderRadius: '0 16px 16px 0',
                    padding: '16px 18px 16px 22px',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ fontSize: '2rem', lineHeight: 0.6, color: '#2563eb', fontFamily: 'Georgia, serif', fontWeight: 900, marginBottom: '6px' }}>
                    &ldquo;
                  </div>

                  <div style={{ fontStyle: 'italic', marginBottom: '10px' }}>
                    &ldquo;I am sharing my experience about (GTST+) Global Talent Scholarship Test Plus. I participated in Global Talent Scholarship Test Plus and I am one of the members in GTST+. The exam is an online examination with full syllabus provided in advance and conducted across two levels: Mock Test 1 and Final Exam.&rdquo;
                  </div>

                  <div style={{ fontStyle: 'italic', marginBottom: '10px' }}>
                    &ldquo;I wrote Mock Test 1 on Friday, 16/10/2026. <strong>I am very happy to participate because I learned so much from that exam.</strong> Subjects in examination were English, Reasoning, Science, and Maths. In these subjects, I didn&rsquo;t know reasoning before — <em>nobody teaches reasoning in regular classes, but GTST+ included it so that we learn reasoning early</em>, and I learned about Reasoning through GTST+!&rdquo;
                  </div>

                  <div style={{ fontStyle: 'italic', marginBottom: '10px' }}>
                    &ldquo;In the exam, there were 60 questions for 60 minutes (1 minute each). <strong>They called two days before the examination and explained every detail about the examination.</strong> While writing the online exam, if we had any doubt about how to login or open it, they provided 3 phone numbers at the bottom. We could call any of those three numbers and clarify our doubt immediately.&rdquo;
                  </div>

                  <div style={{ fontStyle: 'italic', color: '#0f1f4b', fontWeight: 600 }}>
                    &ldquo;I improved my knowledge and reading skills so much. That examination will help in the future. The questions are useful to me in school examinations. <strong>Next time, all students who are not participating should definitely participate in this exam!</strong>&rdquo;
                  </div>
                </div>
              </div>

              {/* Bottom CTAs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '12px', borderTop: '1px solid #e8f1ff' }}>
                <div style={{ fontSize: '0.84rem', color: '#334155', fontWeight: 600 }}>
                  🌟 <em>&ldquo;Thank you, Give Laurels Foundation!&rdquo;</em>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setShowFeedbackModal(true)}
                    style={{
                      flex: 1,
                      background: '#ecfdf5',
                      color: '#065f46',
                      border: '1.5px solid #86efac',
                      padding: '9px 16px',
                      borderRadius: '999px',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = '#d1fae5'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = '#ecfdf5'; }}
                  >
                    <i className="fab fa-whatsapp" style={{ color: '#16a34a', fontSize: '15px' }} />
                    <span>View WhatsApp Note</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowExamModal(true)}
                    style={{
                      flex: 1,
                      background: 'linear-gradient(135deg, #2563eb 0%, #0d3b9c 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '9px 16px',
                      borderRadius: '999px',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      boxShadow: '0 6px 16px rgba(29, 78, 216, 0.28)',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <i className="far fa-calendar-check" />
                    <span>Mock 2 Timetable &rarr;</span>
                  </button>
                </div>
              </div>
            </div>

            {/* COLUMN 2: Verified WhatsApp Submission & Proof Showcase (Gold-Bordered Emerald Card) */}
            <div
              style={{
                background: 'linear-gradient(155deg, #065f46 0%, #0d7a6c 45%, #053e30 100%)',
                borderRadius: '22px',
                border: '2px solid #eab308',
                padding: 'clamp(20px, 2.6vw, 28px)',
                color: '#ffffff',
                boxShadow: '0 18px 44px rgba(6, 78, 59, 0.26), 0 0 0 3px rgba(234, 179, 8, 0.14)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative',
              }}
            >
              <div>
                {/* Top WhatsApp Banner Bar */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid rgba(255, 255, 255, 0.18)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        background: '#22c55e',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '20px',
                        color: '#ffffff',
                        boxShadow: '0 4px 12px rgba(34, 197, 94, 0.35)',
                      }}
                    >
                      <i className="fab fa-whatsapp" />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, letterSpacing: '-0.2px' }}>Verified WhatsApp Feedback</div>
                      <div style={{ fontSize: '0.74rem', color: '#bbf7d0' }}>GTST+ Foundation Support Chat</div>
                    </div>
                  </div>

                  <span
                    style={{
                      background: 'rgba(255, 255, 255, 0.16)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      padding: '4px 11px',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: '#dcfce7',
                    }}
                  >
                    10:09 PM ✓✓
                  </span>
                </div>

                {/* Screenshot Interactive Preview Box */}
                <div
                  onClick={() => setShowFeedbackModal(true)}
                  style={{
                    position: 'relative',
                    background: '#0b141a',
                    borderRadius: '16px',
                    border: '1.5px solid rgba(255, 255, 255, 0.24)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.35)',
                    maxHeight: '380px',
                    transition: 'all 0.3s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#facc15';
                    e.currentTarget.style.transform = 'scale(1.01)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.24)';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                  title="Click to view full original screenshot"
                >
                  <img
                    src={process.env.PUBLIC_URL + '/student_feedback_kaveri.jpg'}
                    alt="WhatsApp feedback message by student Marella VSN SS Kaveri"
                    style={{
                      width: '100%',
                      height: 'auto',
                      display: 'block',
                      objectFit: 'cover',
                      objectPosition: 'top',
                    }}
                  />

                  {/* Gradient Hover Overlay */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(0,0,0,0) 42%, rgba(6, 78, 59, 0.9) 100%)',
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      padding: '18px',
                    }}
                  >
                    <span
                      style={{
                        background: '#ffffff',
                        color: '#0f1f4b',
                        padding: '8px 20px',
                        borderRadius: '999px',
                        fontWeight: 800,
                        fontSize: '0.82rem',
                        boxShadow: '0 6px 18px rgba(0,0,0,0.28)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <i className="fas fa-search-plus" style={{ color: '#1d4ed8' }} /> Click to Expand Full Message
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Verification Badges */}
              <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid rgba(255, 255, 255, 0.18)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                  <div style={{ background: 'rgba(0, 0, 0, 0.24)', border: '1px solid rgba(255,255,255,0.12)', padding: '10px 12px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <i className="far fa-user-circle" style={{ fontSize: '18px', color: '#86efac' }} />
                    <div>
                      <div style={{ fontSize: '0.66rem', color: '#bbf7d0', fontWeight: 700, letterSpacing: '0.5px' }}>STUDENT</div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, marginTop: '1px' }}>Marella Kaveri</div>
                    </div>
                  </div>
                  <div style={{ background: 'rgba(0, 0, 0, 0.24)', border: '1px solid rgba(255,255,255,0.12)', padding: '10px 12px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <i className="far fa-file-alt" style={{ fontSize: '18px', color: '#facc15' }} />
                    <div>
                      <div style={{ fontSize: '0.66rem', color: '#bbf7d0', fontWeight: 700, letterSpacing: '0.5px' }}>ASSESSMENT</div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, marginTop: '1px' }}>GTST+ Mock 1</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontSize: '0.76rem', color: '#dcfce7', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                    <i className="fas fa-shield-alt" style={{ color: '#4ade80' }} /> 100% Authentic &amp; Unedited Feedback
                  </span>

                  <button
                    type="button"
                    onClick={() => setShowFeedbackModal(true)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.16)',
                      border: '1px solid rgba(255, 255, 255, 0.35)',
                      color: '#ffffff',
                      padding: '6px 15px',
                      borderRadius: '999px',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.16)'; }}
                  >
                    View Original
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sweeping Royal-Blue & Gold Bottom Wave */}
        <svg
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '26px',
            display: 'block',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          <path d="M0,18 C280,54 700,44 1200,8 L1200,60 L0,60 Z" fill="#0d3b7d" />
          <path d="M0,16 C280,52 700,42 1200,6" stroke="#e5b84b" strokeWidth="3.5" fill="none" />
        </svg>
      </section>

      {/* ===== OFFICIAL ACCREDITATIONS - OUR ISO CERTIFICATIONS SECTION ===== */}
      <section
        id="iso-certifications"
        style={{
          background: '#ffffff',
          padding: '28px 20px 44px 20px',
          position: 'relative',
          overflow: 'hidden',
          scrollMarginTop: '80px',
        }}
      >
        <div style={{ maxWidth: '1140px', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 2 }}>
          {/* Top Pill Flanked by Thin Blue Lines */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
            <span style={{ display: 'inline-block', width: '48px', height: '1.5px', background: '#93c5fd' }} />
            <span
              style={{
                background: '#dbeafe',
                color: '#1e3a8a',
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '1.1px',
                padding: '4px 16px',
                borderRadius: '999px',
                textTransform: 'uppercase',
              }}
            >
              OFFICIAL ACCREDITATIONS
            </span>
            <span style={{ display: 'inline-block', width: '48px', height: '1.5px', background: '#93c5fd' }} />
          </div>

          {/* Golden-Laurel Flanked Heading */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '4px' }}>
            <svg width="26" height="32" viewBox="0 0 40 48" fill="none" aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
            </svg>

            <h2
              style={{
                fontFamily: "'Times New Roman', Georgia, serif",
                fontSize: 'clamp(1.65rem, 2.5vw, 2.2rem)',
                fontWeight: 800,
                margin: 0,
                lineHeight: 1.1,
              }}
            >
              <span style={{ color: '#0f1f4b' }}>Our ISO </span>
              <span style={{ color: '#1d4ed8' }}>Certifications</span>
            </h2>

            <svg width="26" height="32" viewBox="0 0 40 48" fill="none" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
            </svg>
          </div>

          {/* Subtitle */}
          <p style={{ margin: '0 auto 8px auto', color: '#334155', fontSize: '0.86rem', fontWeight: 500 }}>
            Verified quality management and educational standards for Give Laurels Foundation of India.
          </p>

          {/* Dual Blue-and-Gold Divider */}
          <div style={{ display: 'inline-flex', width: '90px', height: '3.5px', borderRadius: '4px', overflow: 'hidden', marginBottom: '18px' }}>
            <div style={{ flex: 1, background: '#1d4ed8' }} />
            <div style={{ flex: 1, background: '#f59e0b' }} />
          </div>

          {/* 2 Compact Premium ISO Certification Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
              gap: '22px',
              alignItems: 'stretch',
            }}
          >
            {[
              {
                pillIcon: 'fa-award',
                pillText: 'QUALITY MANAGEMENT',
                title: 'ISO 9001:2015 Certified',
                subtitle: 'Quality Management System (QMS)',
                code: 'ISO 9001:2015',
                previewImg: '/iso-9001.png',
                previewBorder: '#e5b84b',
                sealImg: '/ISO_21001.png',
                certNo: '3050260623151Q',
                issueDate: '23 June 2026',
                validUntil: '22 June 2029',
                pdfHref: '/GLF_ISO_9001.pdf',
              },
              {
                pillIcon: 'fa-graduation-cap',
                pillText: 'OUR COMMITMENT',
                title: 'ISO 21001:2018 Certified',
                subtitle: 'Educational Organizations Management System (EOMS)',
                code: 'ISO 21001:2018',
                previewImg: '/iso-21001.png',
                previewBorder: '#2563eb',
                sealImg: '/RQC.png',
                certNo: 'EMSEO2506-SHFS/404',
                issueDate: '25 June 2026',
                validUntil: '24 June 2029',
                pdfHref: '/GLF_ISO_21001.pdf',
              },
            ].map((cert) => (
              <div
                key={cert.code}
                style={{
                  background: '#ffffff',
                  borderRadius: '18px',
                  border: '1.5px solid #dbeafe',
                  boxShadow: '0 14px 34px rgba(15, 39, 94, 0.08), 0 4px 10px rgba(0, 0, 0, 0.03)',
                  padding: '14px 16px 14px 16px',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                {/* Top-Left Diagonal Gold Accreditation Ribbon */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: '12px',
                    left: '-38px',
                    width: '115px',
                    height: '18px',
                    transform: 'rotate(-45deg)',
                    background: 'linear-gradient(90deg, #b45309 0%, #facc15 50%, #d97706 100%)',
                    boxShadow: '0 3px 8px rgba(180, 83, 9, 0.25)',
                  }}
                />

                <div>
                  {/* Pill Badge */}
                  <div style={{ marginBottom: '5px' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#e8f1ff',
                        color: '#1e3a8a',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        letterSpacing: '0.7px',
                        padding: '3px 12px',
                        borderRadius: '999px',
                        textTransform: 'uppercase',
                      }}
                    >
                      <i className={`fas ${cert.pillIcon}`} style={{ color: '#d97706', fontSize: '12px' }} />
                      <span>{cert.pillText}</span>
                    </span>
                  </div>

                  {/* Card Heading + Subtitle */}
                  <h3
                    style={{
                      fontFamily: "'Times New Roman', Georgia, serif",
                      fontSize: 'clamp(1.2rem, 1.8vw, 1.45rem)',
                      fontWeight: 800,
                      color: '#0f1f4b',
                      margin: '0 0 2px 0',
                      lineHeight: 1.15,
                    }}
                  >
                    {cert.title}
                  </h3>
                  <p style={{ margin: '0 0 9px 0', fontSize: '0.78rem', color: '#475569', fontWeight: 500 }}>
                    {cert.subtitle}
                  </p>

                  {/* ISO Bar Strip */}
                  <a
                    href={cert.pdfHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      background: 'linear-gradient(135deg, #f8fbff 0%, #edf4ff 100%)',
                      border: '1px solid #cbd5e1',
                      borderRadius: '11px',
                      padding: '6px 12px',
                      marginBottom: '9px',
                      textDecoration: 'none',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                      <span
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                          color: '#ffffff',
                          fontWeight: 900,
                          fontSize: '0.68rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          boxShadow: '0 3px 8px rgba(29, 78, 216, 0.22)',
                        }}
                      >
                        ISO
                      </span>
                      <div>
                        <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f1f4b', lineHeight: 1.15 }}>{cert.code}</div>
                        <div style={{ fontSize: '0.7rem', color: '#475569' }}>{cert.subtitle}</div>
                      </div>
                    </div>
                    <i className="fas fa-chevron-right" style={{ color: '#1e3a8a', fontSize: '12px' }} />
                  </a>

                  {/* Compact Certificate Preview Frame */}
                  <div
                    style={{
                      borderRadius: '13px',
                      border: `2px solid ${cert.previewBorder}`,
                      background: '#ffffff',
                      padding: '5px',
                      marginBottom: '10px',
                      boxShadow: '0 8px 20px rgba(15, 39, 94, 0.07)',
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      loading="lazy"
                      src={cert.previewImg}
                      alt={`${cert.code} Certificate`}
                      style={{
                        width: '100%',
                        height: '148px',
                        objectFit: 'contain',
                        display: 'block',
                        borderRadius: '8px',
                      }}
                    />
                  </div>
                </div>

                {/* Bottom Details & PDF Button Box */}
                <div
                  style={{
                    background: '#f8fbff',
                    border: '1px solid #dbeafe',
                    borderRadius: '13px',
                    padding: '10px 13px',
                  }}
                >
                  {/* Side-by-Side Seal + Certificate Metadata Rows */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      marginBottom: '10px',
                    }}
                  >
                    {/* Left: ISO Certified Pill + Seal */}
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        paddingRight: '12px',
                        borderRight: '1px solid #dbeafe',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: '#0f2350',
                          color: '#ffffff',
                          fontSize: '0.64rem',
                          fontWeight: 700,
                          padding: '2.5px 9px',
                          borderRadius: '999px',
                          marginBottom: '5px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <span style={{ color: '#facc15' }}>★</span>
                        <span>ISO Certified</span>
                      </span>
                      <img
                        loading="lazy"
                        src={cert.sealImg}
                        alt={`${cert.code} Seal`}
                        style={{ height: '44px', width: 'auto', objectFit: 'contain', display: 'block' }}
                      />
                    </div>

                    {/* Right: Certificate Metadata Rows */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid #e2e8f0', gap: '8px' }}>
                        <span style={{ color: '#475569', fontWeight: 600 }}>Certificate No:</span>
                        <strong style={{ color: '#0f172a', fontWeight: 800 }}>{cert.certNo}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid #e2e8f0', gap: '8px' }}>
                        <span style={{ color: '#475569', fontWeight: 600 }}>Issue Date:</span>
                        <strong style={{ color: '#0f172a', fontWeight: 800 }}>{cert.issueDate}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ color: '#475569', fontWeight: 600 }}>Valid Until:</span>
                        <strong style={{ color: '#0f172a', fontWeight: 800 }}>{cert.validUntil}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Professional Navy-to-Blue PDF Button */}
                  <a
                    href={cert.pdfHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      width: '100%',
                      boxSizing: 'border-box',
                      background: 'linear-gradient(135deg, #0b2149 0%, #164491 100%)',
                      color: '#ffffff',
                      padding: '8px 16px',
                      borderRadius: '999px',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      textDecoration: 'none',
                      boxShadow: '0 6px 16px rgba(11, 33, 73, 0.22)',
                      border: '1px solid rgba(229, 184, 75, 0.45)',
                    }}
                  >
                    <i className="far fa-file-pdf" />
                    <span>View Certificate (PDF) &rarr;</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sweeping Royal-Blue & Gold Bottom Wave */}
        <svg
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '24px',
            display: 'block',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          <path d="M0,16 C280,54 700,44 1200,10 L1200,60 L0,60 Z" fill="#0d3b7d" />
          <path d="M0,14 C280,52 700,42 1200,8" stroke="#e5b84b" strokeWidth="3.5" fill="none" />
        </svg>
      </section>

      {/* ===== OUR CERTIFICATIONS & ACCREDITATIONS SECTION ===== */}
      <section
        id="certification"
        style={{
          background: '#ffffff',
          padding: '44px 20px 64px 20px',
          position: 'relative',
          overflow: 'hidden',
          scrollMarginTop: '80px',
        }}
      >
        <div style={{ maxWidth: '1180px', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 2 }}>
          {/* Top Pill Flanked by Thin Blue Lines */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '14px', marginBottom: '10px' }}>
            <span style={{ display: 'inline-block', width: '54px', height: '1.5px', background: '#93c5fd' }} />
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: '#dbeafe',
                color: '#1e3a8a',
                fontSize: '0.74rem',
                fontWeight: 800,
                letterSpacing: '1.1px',
                padding: '5px 18px',
                borderRadius: '999px',
                textTransform: 'uppercase',
              }}
            >
              <span
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: '#1d4ed8',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '10px',
                }}
              >
                <i className="fas fa-award" />
              </span>
              <span>RECOGNIZED &amp; CERTIFIED</span>
            </span>
            <span style={{ display: 'inline-block', width: '54px', height: '1.5px', background: '#93c5fd' }} />
          </div>

          {/* Golden-Laurel Flanked Two-Tone Heading */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '6px' }}>
            <svg width="30" height="38" viewBox="0 0 40 48" fill="none" aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
            </svg>

            <h2
              style={{
                fontFamily: "'Times New Roman', Georgia, serif",
                fontSize: 'clamp(1.75rem, 2.8vw, 2.45rem)',
                fontWeight: 800,
                margin: 0,
                letterSpacing: '-0.01em',
                lineHeight: 1.12,
              }}
            >
              <span style={{ color: '#0f1f4b' }}>Our Certifications and </span>
              <span style={{ color: '#1d4ed8' }}>Accreditations</span>
            </h2>

            <svg width="30" height="38" viewBox="0 0 40 48" fill="none" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
              <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
              <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
              <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
              <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
              <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
              <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
            </svg>
          </div>

          <p
            style={{
              fontSize: '0.92rem',
              color: '#334155',
              margin: '0 auto 12px auto',
              fontWeight: 500,
            }}
          >
            Verified quality management and educational standards for Give Laurels Foundation of India.
          </p>

          {/* Dual Blue-and-Gold Divider */}
          <div style={{ display: 'inline-flex', width: '96px', height: '4px', borderRadius: '4px', overflow: 'hidden', marginBottom: '28px' }}>
            <div style={{ flex: 1, background: '#1d4ed8' }} />
            <div style={{ flex: 1, background: '#f59e0b' }} />
          </div>

          {/* Smooth Infinite Scrolling Marquee Track with Redesigned Accreditation Cards */}
          <div className="certs-marquee-container" style={{ padding: '14px 0 22px 0' }}>
            <div className="certs-marquee-track" style={{ gap: '22px' }}>
              {[1, 2].map((loopIdx) => (
                <React.Fragment key={loopIdx}>
                  {[
                    {
                      img: '/ISO_21001.png',
                      alt: 'ISO 21001 Accreditation',
                      title: 'ISO 21001',
                      sub: 'Certified',
                      footerBg: 'linear-gradient(135deg, #1d5fd6 0%, #0b3c9c 100%)',
                    },
                    {
                      img: '/RQC.png',
                      alt: 'RQC Accreditation',
                      title: 'RQC',
                      sub: 'Certified',
                      footerBg: 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)',
                    },
                    {
                      img: '/UKASL.png',
                      alt: 'UKASL Accreditation',
                      title: 'UKASL',
                      sub: 'Accredited',
                      footerBg: 'linear-gradient(135deg, #1d5fd6 0%, #0b3c9c 100%)',
                    },
                    {
                      img: '/ISO.png',
                      alt: 'ISO Accreditation',
                      title: 'ISO',
                      sub: 'Certified',
                      footerBg: 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)',
                    },
                    {
                      img: '/QUALITY_RESEARCH.png',
                      alt: 'Quality Research Organization Accreditation',
                      title: 'QRO',
                      sub: 'Certified',
                      footerBg: 'linear-gradient(135deg, #1d5fd6 0%, #0b3c9c 100%)',
                    },
                    {
                      img: '/MSME.png',
                      alt: 'MSME Accreditation',
                      title: 'MSME',
                      sub: 'Registered',
                      footerBg: 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)',
                    },
                  ].map((item) => (
                    <div
                      key={`${loopIdx}-${item.title}`}
                      style={{
                        width: '188px',
                        flexShrink: 0,
                        background: '#ffffff',
                        borderRadius: '18px',
                        border: '1.5px solid #dbeafe',
                        boxShadow: '0 14px 30px rgba(15, 39, 94, 0.08), 0 4px 10px rgba(0, 0, 0, 0.03)',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        transition: 'transform 0.25s ease, box-shadow 0.25s ease',
                      }}
                    >
                      {/* Logo Showcase Area */}
                      <div
                        style={{
                          height: '118px',
                          padding: '16px 14px 10px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: '#ffffff',
                        }}
                      >
                        <img
                          loading="lazy"
                          src={item.img}
                          alt={item.alt}
                          style={{
                            maxHeight: '90px',
                            maxWidth: '100%',
                            objectFit: 'contain',
                            display: 'block',
                          }}
                        />
                      </div>

                      {/* Curved Gold-Trimmed Bottom Label Bar */}
                      <div
                        style={{
                          background: item.footerBg,
                          borderTop: '2.5px solid #eab308',
                          borderTopLeftRadius: '50% 14px',
                          borderTopRightRadius: '50% 14px',
                          padding: '9px 10px 10px 10px',
                          color: '#ffffff',
                        }}
                      >
                        <div style={{ fontSize: '0.88rem', fontWeight: 800, lineHeight: 1.15, letterSpacing: '0.2px' }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: '0.74rem', fontWeight: 500, color: '#e2e8f0', marginTop: '2px' }}>
                          {item.sub}
                        </div>
                      </div>
                    </div>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* Sweeping Royal-Blue & Gold Bottom Wave */}
        <svg
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '26px',
            display: 'block',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          <path d="M0,18 C280,54 700,44 1200,8 L1200,60 L0,60 Z" fill="#0d3b7d" />
          <path d="M0,16 C280,52 700,42 1200,6" stroke="#e5b84b" strokeWidth="3.5" fill="none" />
        </svg>
      </section>

      {/* ===== CSR SPONSORSHIP SECTION ===== */}
      <section
        id="csr-sponsorship"
        style={{
          background: 'linear-gradient(180deg, #eff6ff 0%, #f8fbff 55%, #e8f1ff 100%)',
          padding: '44px 20px 64px 20px',
          width: '100%',
          boxSizing: 'border-box',
          position: 'relative',
          overflow: 'hidden',
          scrollMarginTop: '80px',
        }}
      >
        <div
          style={{
            maxWidth: '1100px',
            margin: '0 auto',
            background: '#ffffff',
            borderRadius: '24px',
            border: '1.5px solid #bfdbfe',
            boxShadow: '0 22px 55px rgba(15, 39, 94, 0.1), 0 4px 16px rgba(0, 0, 0, 0.04)',
            overflow: 'hidden',
            position: 'relative',
            zIndex: 2,
          }}
        >
          {/* Decorative Royal-Blue & Gold Top Accent Bar */}
          <div
            style={{
              height: '6px',
              width: '100%',
              background: 'linear-gradient(90deg, #1d4ed8 0%, #2563eb 50%, #f59e0b 100%)',
            }}
          />

          {/* Top Organization Branding Banner with Subtle Sky-Blue Gradient */}
          <div
            style={{
              background: 'linear-gradient(135deg, #f8fbff 0%, #e8f2ff 65%, #dbeafe 100%)',
              padding: '22px clamp(16px, 3vw, 34px) 18px clamp(16px, 3vw, 34px)',
              borderBottom: '1px solid #dbeafe',
              position: 'relative',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '18px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                <img
                  loading="lazy"
                  src="/LOGO.png"
                  alt="Give Laurels Foundation of India"
                  style={{ height: '68px', width: 'auto', objectFit: 'contain' }}
                />
              </div>

              <div style={{ flex: 1, minWidth: '240px' }}>
                <h2
                  style={{
                    margin: '0 0 8px 0',
                    fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                    fontSize: 'clamp(1.35rem, 2.5vw, 2rem)',
                    fontWeight: 900,
                    color: '#0f1f4b',
                    letterSpacing: '0.02em',
                    lineHeight: 1.15,
                  }}
                >
                  GIVE LAURELS FOUNDATION OF INDIA
                </h2>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: '#fffdf5',
                    border: '1.5px solid #f59e0b',
                    borderRadius: '999px',
                    padding: '5px 18px',
                    color: '#0f1f4b',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    boxShadow: '0 3px 10px rgba(245, 158, 11, 0.12)',
                  }}
                >
                  <span style={{ color: '#f59e0b' }}>★</span>
                  <span>A Non-Profit Organization Committed to Education, Skill Development &amp; Youth Empowerment</span>
                  <span style={{ color: '#f59e0b' }}>★</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ padding: '18px clamp(16px, 3vw, 32px) 26px clamp(16px, 3vw, 32px)' }}>
            {/* Contact Info Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '12px',
                background: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 100%)',
                border: '1px solid #bfdbfe',
                borderRadius: '14px',
                padding: '12px 16px',
                marginBottom: '12px',
                fontSize: '0.78rem',
                color: '#1e293b',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <span style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '12px', boxShadow: '0 4px 10px rgba(29, 78, 216, 0.22)' }}>
                  <i className="fas fa-map-marker-alt" />
                </span>
                <div>
                  <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: '2px' }}>Address:</div>
                  <div style={{ lineHeight: 1.35, color: '#334155', fontSize: '0.72rem' }}>
                    306, 3rd Floor, SPACE TREE, UNITON I HUB, HUDA TECHNO ENCLAVE, BESIDE RAIDURG METRO STATION, HI-TECH CITY, MADHAPUR, HYDERABAD - 500081
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '12px', boxShadow: '0 4px 10px rgba(29, 78, 216, 0.22)' }}>
                  <i className="fas fa-phone-alt" />
                </span>
                <div>
                  <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: '2px' }}>Phone:</div>
                  <div style={{ fontWeight: 700, color: '#0f1f4b' }}>+91 8520097369</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '12px', boxShadow: '0 4px 10px rgba(29, 78, 216, 0.22)' }}>
                  <i className="fas fa-envelope" />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: '2px' }}>Email:</div>
                  <div style={{ fontWeight: 600, color: '#0f1f4b', wordBreak: 'break-all', fontSize: '0.73rem' }}>givelaurelsfoundationofindia@gmail.com</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '12px', boxShadow: '0 4px 10px rgba(29, 78, 216, 0.22)' }}>
                  <i className="fas fa-globe" />
                </span>
                <div>
                  <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: '2px' }}>Website:</div>
                  <div style={{ fontWeight: 600, color: '#0f1f4b', fontSize: '0.75rem' }}>www.givelaurelsfoundation.com</div>
                </div>
              </div>
            </div>

            {/* Legal Registration Strip */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '18px',
                background: '#e8f1ff',
                border: '1px solid #bfdbfe',
                borderRadius: '10px',
                padding: '8px 16px',
                marginBottom: '18px',
                fontSize: '0.78rem',
                color: '#0f1f4b',
              }}
            >
              <span><strong style={{ color: '#1d4ed8' }}>PAN:</strong> AANCG0550D</span>
              <span style={{ color: '#93c5fd' }}>|</span>
              <span><strong style={{ color: '#1d4ed8' }}>CIN:</strong> U85500TS2026NPL216342</span>
              <span style={{ color: '#93c5fd' }}>|</span>
              <span><strong style={{ color: '#1d4ed8' }}>Registration No.:</strong> AANCG0550DE20261</span>
            </div>

            {/* Main 2-Column Split: Left Royal Blue Partnership Panel + Right White Form Card */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                background: 'linear-gradient(145deg, #1d5fd6 0%, #0e3d94 100%)',
                borderRadius: '20px',
                padding: '10px',
                gap: '10px',
                boxShadow: '0 14px 36px rgba(15, 39, 94, 0.16)',
              }}
            >
              {/* Left Royal Blue Column */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #1b5cd4 0%, #1042a3 55%, #0c3485 100%)',
                  borderRadius: '14px',
                  padding: '24px 20px 18px 20px',
                  color: '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  {/* Top Gold Handshake Emblem flanked by Laurels */}
                  <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '10px' }}>
                      <svg width="20" height="28" viewBox="0 0 40 48" fill="none" aria-hidden="true">
                        <path d="M28 44 C14 36, 10 22, 18 4" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
                        <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#facc15" />
                        <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#fbbf24" />
                        <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#facc15" />
                      </svg>
                      <div
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '50%',
                          background: 'rgba(250, 204, 21, 0.16)',
                          border: '2px solid #facc15',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#facc15',
                          fontSize: '21px',
                          boxShadow: '0 4px 14px rgba(250, 204, 21, 0.25)',
                        }}
                      >
                        <i className="fas fa-handshake" />
                      </div>
                      <svg width="20" height="28" viewBox="0 0 40 48" fill="none" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
                        <path d="M28 44 C14 36, 10 22, 18 4" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
                        <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#facc15" />
                        <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#fbbf24" />
                        <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#facc15" />
                      </svg>
                    </div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#dbeafe', marginBottom: '3px' }}>
                      Partner With Us to Create Opportunities
                    </div>
                    <div
                      style={{
                        fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                        fontSize: '1.45rem',
                        fontWeight: 900,
                        color: '#facc15',
                        letterSpacing: '0.8px',
                        lineHeight: 1.15,
                      }}
                    >
                      CSR SPONSORSHIP
                    </div>
                  </div>

                  {/* 4 CSR Partnership Benefits with Crisp White Circular Icons */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '18px' }}>
                    {[
                      { icon: 'fa-graduation-cap', text: 'Support student scholarships, education & skill development.' },
                      { icon: 'fa-bullhorn', text: 'Brand visibility across Give Laurels national initiatives & events.' },
                      { icon: 'fa-award', text: 'Official CSR recognition, certificates & impact reporting.' },
                      { icon: 'fa-users', text: 'Empower youth, women & underprivileged communities across India.' },
                    ].map((item) => (
                      <div key={item.text} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            background: '#ffffff',
                            color: '#1d4ed8',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            fontSize: '15px',
                            boxShadow: '0 4px 10px rgba(0, 0, 0, 0.16)',
                          }}
                        >
                          <i className={`fas ${item.icon}`} />
                        </span>
                        <span style={{ fontSize: '0.86rem', lineHeight: 1.42, color: '#f1f5f9', fontWeight: 500 }}>
                          {item.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Education Illustration + Bottom White Gold-Bordered Card */}
                <div style={{ marginTop: '18px' }}>
                  <div style={{ textAlign: 'center', marginBottom: '-10px', position: 'relative', zIndex: 2 }}>
                    <img
                      loading="lazy"
                      src="/mv_books.png"
                      alt="Education & Scholarships"
                      style={{
                        height: '86px',
                        width: 'auto',
                        objectFit: 'contain',
                        borderRadius: '12px',
                        filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.22))',
                      }}
                    />
                  </div>
                  <div
                    style={{
                      borderRadius: '14px',
                      border: '2px solid #f59e0b',
                      background: '#ffffff',
                      padding: '14px 14px 12px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      boxShadow: '0 8px 20px rgba(11, 33, 73, 0.25)',
                    }}
                  >
                    <span
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
                        color: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        fontSize: '16px',
                      }}
                    >
                      <i className="fas fa-medal" />
                    </span>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ color: '#0f1f4b', fontSize: '0.76rem', fontWeight: 900, letterSpacing: '0.4px', textTransform: 'uppercase', marginBottom: '2px' }}>
                        Section 8 Non-Profit – ISO Certified
                      </div>
                      <div style={{ color: '#334155', fontSize: '0.73rem', lineHeight: 1.38 }}>
                        100% transparent CSR utilization toward scholarships, vocational training, and community welfare.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right White Form Panel */}
              <div
                style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '22px clamp(16px, 2.4vw, 28px)',
                  gridColumn: 'span 2',
                }}
              >
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '8px' }}>
                    <svg width="24" height="30" viewBox="0 0 40 48" fill="none" aria-hidden="true">
                      <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
                      <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
                      <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
                      <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
                    </svg>
                    <h3
                      style={{
                        fontFamily: "'Times New Roman', Georgia, serif",
                        fontSize: 'clamp(1.3rem, 2.1vw, 1.75rem)',
                        fontWeight: 800,
                        color: '#0f1f4b',
                        margin: 0,
                        letterSpacing: '0.5px',
                      }}
                    >
                      CSR SPONSORSHIP – REGISTRATION
                    </h3>
                    <svg width="24" height="30" viewBox="0 0 40 48" fill="none" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
                      <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
                      <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
                      <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
                      <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
                    </svg>
                  </div>

                  <div
                    style={{
                      background: 'linear-gradient(90deg, #1d5fd6 0%, #2563eb 52%, #f59e0b 100%)',
                      color: '#ffffff',
                      padding: '8px 20px',
                      borderRadius: '999px',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      letterSpacing: '0.3px',
                      display: 'block',
                      width: '100%',
                      boxSizing: 'border-box',
                      boxShadow: '0 4px 12px rgba(29, 95, 214, 0.2)',
                    }}
                  >
                    Official CSR &amp; Corporate Sponsorship Portal — Give Laurels Foundation
                  </div>
                </div>

                {csrStatus.success && (
                  <div
                    style={{
                      background: '#eff6ff',
                      border: '1px solid #93c5fd',
                      color: '#1e3a8a',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      marginBottom: '16px',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      textAlign: 'center',
                    }}
                  >
                    ✅ Thank you! Your CSR Sponsorship proposal has been submitted. Our partnership team will reach out shortly.
                  </div>
                )}

                {csrStatus.error && (
                  <div
                    style={{
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#b91c1c',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      marginBottom: '14px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                    }}
                  >
                    {csrStatus.error}
                  </div>
                )}

                <form onSubmit={handleCsrSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Row 1: Organization Name + Contact Person */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '4px' }}>
                        Sponsor / Organization Name <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <i className="fas fa-building" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                        <input
                          type="text"
                          required
                          placeholder="Enter sponsor / organization name"
                          value={csrForm.organizationName}
                          onChange={(e) => setCsrForm({ ...csrForm, organizationName: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #bfdbfe', background: '#f4f9ff', fontSize: '0.84rem', color: '#0f172a', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '4px' }}>
                        Contact Person <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <i className="fas fa-user" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                        <input
                          type="text"
                          required
                          placeholder="Enter contact person name"
                          value={csrForm.contactPerson}
                          onChange={(e) => setCsrForm({ ...csrForm, contactPerson: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #bfdbfe', background: '#f4f9ff', fontSize: '0.84rem', color: '#0f172a', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Designation + Mobile Number */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '4px' }}>
                        Designation <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <i className="fas fa-briefcase" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                        <input
                          type="text"
                          required
                          placeholder="Enter designation"
                          value={csrForm.designation}
                          onChange={(e) => setCsrForm({ ...csrForm, designation: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #bfdbfe', background: '#f4f9ff', fontSize: '0.84rem', color: '#0f172a', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '4px' }}>
                        Mobile Number <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <i className="fas fa-phone-alt" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                        <input
                          type="tel"
                          required
                          placeholder="Enter 10-digit mobile number"
                          value={csrForm.mobile}
                          onChange={(e) => setCsrForm({ ...csrForm, mobile: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #bfdbfe', background: '#f4f9ff', fontSize: '0.84rem', color: '#0f172a', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Email Address */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '4px' }}>
                      Email Address <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <i className="fas fa-envelope" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                      <input
                        type="email"
                        required
                        placeholder="Enter email address"
                        value={csrForm.email}
                        onChange={(e) => setCsrForm({ ...csrForm, email: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #bfdbfe', background: '#f4f9ff', fontSize: '0.84rem', color: '#0f172a', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  {/* Row 4: Organization Address */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '4px' }}>
                      Organization Address <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <i className="fas fa-map-marker-alt" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        required
                        placeholder="Enter complete organization address"
                        value={csrForm.organizationAddress}
                        onChange={(e) => setCsrForm({ ...csrForm, organizationAddress: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #bfdbfe', background: '#f4f9ff', fontSize: '0.84rem', color: '#0f172a', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  {/* Row 5: Sponsorship Category + Contribution Amount */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '4px' }}>
                        Sponsorship Category <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <i className="fas fa-layer-group" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                        <select
                          required
                          value={csrForm.category}
                          onChange={(e) => setCsrForm({ ...csrForm, category: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #bfdbfe', background: '#f4f9ff', fontSize: '0.84rem', color: '#0f172a', boxSizing: 'border-box' }}
                        >
                          <option value="">Select sponsorship category</option>
                          <option value="Title CSR Partner">Title CSR Partner</option>
                          <option value="Platinum Sponsor">Platinum Sponsor</option>
                          <option value="Gold Sponsor">Gold Sponsor</option>
                          <option value="Silver Sponsor">Silver Sponsor</option>
                          <option value="Scholarship Fund Partner">Scholarship Fund Partner</option>
                          <option value="Skill Development Partner">Skill Development Partner</option>
                          <option value="Community Impact Partner">Community Impact Partner</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '4px' }}>
                        Sponsorship Contribution (₹) <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <i className="fas fa-rupee-sign" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                        <input
                          type="text"
                          required
                          placeholder="Enter contribution amount"
                          value={csrForm.contributionAmount}
                          onChange={(e) => setCsrForm({ ...csrForm, contributionAmount: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #bfdbfe', background: '#f4f9ff', fontSize: '0.84rem', color: '#0f172a', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 6: Message / Sponsorship Proposal */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '4px' }}>
                      Message / Sponsorship Proposal <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <i className="fas fa-pen" style={{ position: 'absolute', left: '12px', top: '12px', color: '#1d4ed8', fontSize: '12px', pointerEvents: 'none' }} />
                      <textarea
                        required
                        rows={3}
                        placeholder="Enter your message or sponsorship proposal..."
                        value={csrForm.proposal}
                        onChange={(e) => setCsrForm({ ...csrForm, proposal: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '9px', border: '1px solid #bfdbfe', background: '#f4f9ff', fontSize: '0.84rem', color: '#0f172a', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
                      />
                    </div>
                  </div>

                  {/* Royal Blue Submit Button */}
                  <div style={{ textAlign: 'center', marginTop: '6px' }}>
                    <button
                      type="submit"
                      disabled={csrStatus.submitting}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '9px',
                        background: 'linear-gradient(135deg, #2563eb 0%, #0d3b9c 100%)',
                        color: '#ffffff',
                        border: 'none',
                        padding: '12px 42px',
                        borderRadius: '999px',
                        fontWeight: 800,
                        fontSize: '0.94rem',
                        cursor: csrStatus.submitting ? 'not-allowed' : 'pointer',
                        boxShadow: '0 10px 24px rgba(29, 78, 216, 0.34)',
                        transition: 'all 0.25s ease',
                      }}
                    >
                      <i className="fas fa-paper-plane" />
                      <span>{csrStatus.submitting ? 'Submitting...' : 'Submit CSR Sponsorship'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Sweeping Royal-Blue & Gold Bottom Wave */}
        <svg
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '26px',
            display: 'block',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          <path d="M0,18 C280,54 700,44 1200,8 L1200,60 L0,60 Z" fill="#0d3b7d" />
          <path d="M0,16 C280,52 700,42 1200,6" stroke="#e5b84b" strokeWidth="3.5" fill="none" />
        </svg>
      </section>

      {/* ===== CONTACT US SECTION (ROYAL BLUE, WHITE & GOLD THEME) ===== */}
      <section
        id="contact"
        style={{
          background: '#ffffff',
          padding: '44px 20px 66px 20px',
          position: 'relative',
          overflow: 'hidden',
          scrollMarginTop: '80px',
        }}
      >
        <div style={{ maxWidth: '1160px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
          {/* Elegant Contact Us Header */}
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '8px' }}>
              <svg width="30" height="38" viewBox="0 0 40 48" fill="none" aria-hidden="true">
                <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
                <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
                <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
                <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
                <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
                <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
                <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
              </svg>

              <h2
                style={{
                  fontFamily: "'Times New Roman', Georgia, serif",
                  fontSize: 'clamp(1.85rem, 3vw, 2.55rem)',
                  fontWeight: 800,
                  margin: 0,
                  lineHeight: 1.12,
                }}
              >
                <span style={{ color: '#0f1f4b' }}>Contact </span>
                <span style={{ color: '#1d4ed8' }}>Us</span>
              </h2>

              <svg width="30" height="38" viewBox="0 0 40 48" fill="none" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
                <path d="M28 44 C14 36, 10 22, 18 4" stroke="#d99b26" strokeWidth="2.2" strokeLinecap="round" />
                <ellipse cx="13" cy="36" rx="7" ry="3.2" transform="rotate(-25 13 36)" fill="#e5b03d" />
                <ellipse cx="22" cy="34" rx="6.5" ry="3" transform="rotate(30 22 34)" fill="#d99b26" />
                <ellipse cx="9" cy="26" rx="7" ry="3.2" transform="rotate(-15 9 26)" fill="#e5b03d" />
                <ellipse cx="18" cy="24" rx="6.5" ry="3" transform="rotate(35 18 24)" fill="#d99b26" />
                <ellipse cx="10" cy="15" rx="6.5" ry="3" transform="rotate(-5 10 15)" fill="#e5b03d" />
                <ellipse cx="19" cy="14" rx="6" ry="2.8" transform="rotate(40 19 14)" fill="#d99b26" />
              </svg>
            </div>

            <p style={{ maxWidth: '640px', margin: '0 auto 12px auto', color: '#334155', fontSize: '0.92rem', lineHeight: 1.5, fontWeight: 500 }}>
              We&apos;re here to help! Get in touch with Give Laurels Foundation of India for collaborations, partnerships, programs, or general inquiries.
            </p>

            {/* Dual Blue-and-Gold Divider */}
            <div style={{ display: 'inline-flex', width: '96px', height: '4px', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ flex: 1, background: '#1d4ed8' }} />
              <div style={{ flex: 1, background: '#f59e0b' }} />
            </div>
          </div>

          {/* 2-Column Responsive Contact Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
              gap: '26px',
              alignItems: 'stretch',
            }}
          >
            {/* LEFT CARD: Office Details + Location Map */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                border: '1.5px solid #dbeafe',
                padding: '24px 24px 20px 24px',
                boxShadow: '0 18px 42px rgba(15, 39, 94, 0.08), 0 4px 12px rgba(0, 0, 0, 0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                {/* 1. Administrative Office */}
                <div style={{ display: 'flex', gap: '14px', paddingBottom: '14px', marginBottom: '14px', borderBottom: '1px solid #e8f1ff' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      minWidth: '44px',
                      borderRadius: '12px',
                      background: '#e8f2ff',
                      color: '#1d4ed8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                    }}
                  >
                    <i className="fas fa-landmark" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f1f4b', margin: '0 0 4px 0' }}>
                      Administrative Office
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: '#334155', lineHeight: 1.48, margin: 0 }}>
                      #306, 3RD FLOOR SPACE TREE, UNITON I HUB, HUDA TECHNO ENCLAVE, BESIDE RAIDURG METRO STATION, HI TECH CITY, MADHAPUR, HYDERABAD- 500 081
                    </p>
                  </div>
                </div>

                {/* 2. Registered Office */}
                <div style={{ display: 'flex', gap: '14px', paddingBottom: '14px', marginBottom: '14px', borderBottom: '1px solid #e8f1ff' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      minWidth: '44px',
                      borderRadius: '12px',
                      background: '#e8f2ff',
                      color: '#1d4ed8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                    }}
                  >
                    <i className="fas fa-map-marker-alt" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f1f4b', margin: '0 0 4px 0' }}>
                      Registered Office
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: '#334155', lineHeight: 1.48, margin: 0 }}>
                      H NO 8-369/2/4, M N REDDY NAGAR, CHINTAL, HMT TOWNSHIP, TIRUMALAGIRI, HYDERABAD - 500054, TELANGANA
                    </p>
                  </div>
                </div>

                {/* 3. Phone */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', paddingBottom: '14px', marginBottom: '14px', borderBottom: '1px solid #e8f1ff' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      minWidth: '44px',
                      borderRadius: '12px',
                      background: '#e8f2ff',
                      color: '#1d4ed8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '17px',
                    }}
                  >
                    <i className="fas fa-phone-alt" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f1f4b', margin: '0 0 3px 0' }}>
                      Phone
                    </h4>
                    <p style={{ fontSize: '0.84rem', color: '#1e293b', fontWeight: 600, margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                      <a href="tel:+919347813942" style={{ color: '#082b59', textDecoration: 'none' }}>+91 9347813942</a>
                      <span style={{ color: '#cbd5e1' }}>|</span>
                      <a href="tel:+919347813943" style={{ color: '#082b59', textDecoration: 'none' }}>+91 9347813943</a>
                      <a
                        href="https://wa.me/919347813942"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          background: '#ecfdf5',
                          color: '#065f46',
                          border: '1px solid #86efac',
                          borderRadius: '999px',
                          padding: '2px 10px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        <i className="fab fa-whatsapp" style={{ color: '#16a34a' }} /> WhatsApp
                      </a>
                    </p>
                  </div>
                </div>

                {/* 4. Email */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      minWidth: '44px',
                      borderRadius: '12px',
                      background: '#e8f2ff',
                      color: '#1d4ed8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '17px',
                    }}
                  >
                    <i className="fas fa-envelope" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f1f4b', margin: '0 0 3px 0' }}>
                      Email
                    </h4>
                    <p style={{ fontSize: '0.84rem', color: '#1e293b', fontWeight: 600, margin: 0 }}>
                      <a href="mailto:info@givelaurelsfoundation.com" style={{ color: '#0b4db8', textDecoration: 'none' }}>
                        info@givelaurelsfoundation.com
                      </a>
                    </p>
                  </div>
                </div>
              </div>

              {/* 5. Location Map Box */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      background: 'linear-gradient(135deg, #1d5fd6 0%, #0d3b9c 100%)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      padding: '6px 16px',
                      borderRadius: '12px 12px 0 0',
                    }}
                  >
                    <i className="fas fa-map-marker-alt" />
                    <span>Location Map</span>
                  </span>
                  <a
                    href="https://maps.google.com/?q=17.441746,78.373897"
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: '#1d4ed8',
                      textDecoration: 'none',
                      paddingBottom: '4px',
                    }}
                  >
                    Get Directions ↗
                  </a>
                </div>

                <div
                  style={{
                    width: '100%',
                    height: '200px',
                    borderRadius: '0 14px 14px 14px',
                    overflow: 'hidden',
                    border: '1.5px solid #bfdbfe',
                    boxShadow: '0 6px 16px rgba(15, 39, 94, 0.06)',
                  }}
                >
                  <iframe
                    src="https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d3806.375220258812!2d78.37389787516615!3d17.441746083454696!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTfCsDI2JzMwLjMiTiA3OMKwMjInMzUuMyJF!5e0!3m2!1sen!2sin!4v1783144851049!5m2!1sen!2sin"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen=""
                    loading="lazy"
                    title="Google Map Location"
                  />
                </div>
              </div>
            </div>

            {/* RIGHT CARD: Send Us a Message Form Card (Blue Header + Gold Border) */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                border: '1.5px solid #eab308',
                boxShadow: '0 18px 42px rgba(15, 39, 94, 0.09), 0 4px 14px rgba(234, 179, 8, 0.08)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Royal Blue Top Banner with Gold Icon Badge */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #0b338a 0%, #1d5fd6 100%)',
                  padding: '20px 24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  position: 'relative',
                  borderBottom: '3px solid #eab308',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '14px',
                    background: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
                    color: '#0f1f4b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '20px',
                    flexShrink: 0,
                    boxShadow: '0 6px 14px rgba(217, 119, 6, 0.35)',
                  }}
                >
                  <i className="fas fa-envelope-open-text" />
                </div>
                <div style={{ textAlign: 'left' }}>
                  <h3 style={{ margin: '0 0 3px 0', fontFamily: "'Times New Roman', Georgia, serif", fontSize: '1.45rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.15 }}>
                    Send Us a Message
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#dbeafe', fontWeight: 500 }}>
                    Have a question, proposal or want to collaborate? Fill out the form below.
                  </p>
                </div>
              </div>

              {/* Form Body */}
              <div style={{ padding: '22px 24px 24px 24px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <form id="contactForm" onSubmit={handleContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {/* Row 1: Your Name + Your Email */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                    <div>
                      <label htmlFor="name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '5px' }}>
                        Your Name <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <i className="fas fa-user" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                        <input
                          type="text"
                          id="name"
                          placeholder="Enter your name"
                          required
                          value={contact.name}
                          onChange={(e) => setContact({ ...contact, name: e.target.value })}
                          style={{
                            width: '100%',
                            padding: '11px 14px 11px 36px',
                            borderRadius: '10px',
                            border: '1px solid #bfdbfe',
                            background: '#f4f9ff',
                            fontSize: '0.86rem',
                            color: '#0f172a',
                            boxSizing: 'border-box',
                            outline: 'none',
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="email" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '5px' }}>
                        Your Email <span style={{ color: '#dc2626' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <i className="fas fa-envelope" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                        <input
                          type="email"
                          id="email"
                          placeholder="Enter your email"
                          required
                          value={contact.email}
                          onChange={(e) => setContact({ ...contact, email: e.target.value })}
                          style={{
                            width: '100%',
                            padding: '11px 14px 11px 36px',
                            borderRadius: '10px',
                            border: '1px solid #bfdbfe',
                            background: '#f4f9ff',
                            fontSize: '0.86rem',
                            color: '#0f172a',
                            boxSizing: 'border-box',
                            outline: 'none',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Subject */}
                  <div>
                    <label htmlFor="subject" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '5px' }}>
                      Subject <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <i className="fas fa-file-alt" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        id="subject"
                        placeholder="Enter subject"
                        required
                        value={contact.subject}
                        onChange={(e) => setContact({ ...contact, subject: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '11px 14px 11px 36px',
                          borderRadius: '10px',
                          border: '1px solid #bfdbfe',
                          background: '#f4f9ff',
                          fontSize: '0.86rem',
                          color: '#0f172a',
                          boxSizing: 'border-box',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  {/* Row 3: Your Message */}
                  <div>
                    <label htmlFor="message" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0f1f4b', marginBottom: '5px' }}>
                      Your Message <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <i className="far fa-comment-dots" style={{ position: 'absolute', left: '13px', top: '13px', color: '#1d4ed8', fontSize: '13px', pointerEvents: 'none' }} />
                      <textarea
                        id="message"
                        rows="5"
                        placeholder="Type your message here..."
                        required
                        value={contact.message}
                        onChange={(e) => setContact({ ...contact, message: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '11px 14px 11px 36px',
                          borderRadius: '10px',
                          border: '1px solid #bfdbfe',
                          background: '#f4f9ff',
                          fontSize: '0.86rem',
                          color: '#0f172a',
                          boxSizing: 'border-box',
                          outline: 'none',
                          resize: 'vertical',
                          fontFamily: 'inherit',
                        }}
                      />
                    </div>
                  </div>

                  {/* Blue Gradient Submit Button with Gold Accent */}
                  <button
                    type="submit"
                    disabled={contactStatus.sending}
                    style={{
                      width: '100%',
                      padding: '13px 24px',
                      background: 'linear-gradient(135deg, #2563eb 0%, #0d3b9c 100%)',
                      color: '#ffffff',
                      border: '1.5px solid rgba(234, 179, 8, 0.55)',
                      borderRadius: '999px',
                      fontWeight: 800,
                      fontSize: '0.95rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      cursor: contactStatus.sending ? 'not-allowed' : 'pointer',
                      boxShadow: '0 10px 24px rgba(29, 78, 216, 0.3)',
                      transition: 'all 0.25s ease',
                      marginTop: '4px',
                    }}
                  >
                    {contactStatus.sending ? (
                      'Sending…'
                    ) : (
                      <>
                        <i className="fas fa-paper-plane" />
                        <span>Send Message</span>
                      </>
                    )}
                  </button>

                  {contactStatus.note && (
                    <p style={{ margin: '4px 0 0 0', textAlign: 'center', color: '#0f1f4b', fontWeight: 700, fontSize: '0.88rem' }}>
                      {contactStatus.note}
                    </p>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Sweeping Royal-Blue & Gold Bottom Wave */}
        <svg
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '26px',
            display: 'block',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          <path d="M0,18 C280,54 700,44 1200,8 L1200,60 L0,60 Z" fill="#0d3b7d" />
          <path d="M0,16 C280,52 700,42 1200,6" stroke="#e5b84b" strokeWidth="3.5" fill="none" />
        </svg>
      </section>

      {/* ===== EXAM ANNOUNCEMENT POPUP CARD ===== */}
      {showExamModal && (
        <div
          className="exam-modal-backdrop"
          onClick={() => setShowExamModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(2, 6, 23, 0.8)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            animation: 'examModalFadeIn 0.25s ease-out forwards'
          }}
        >
          <div
            className="exam-modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '780px',
              maxHeight: '94vh',
              background: 'linear-gradient(155deg, #07173e 0%, #0c2356 50%, #051438 100%)',
              borderRadius: '22px',
              border: '1.5px solid rgba(96, 165, 250, 0.45)',
              boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.9), 0 0 35px rgba(37, 99, 235, 0.3)',
              color: '#ffffff',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              animation: 'examModalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}
          >
            {/* Top Accent Gradient Line */}
            <div style={{ height: '4px', background: 'linear-gradient(90deg, #ef4444 0%, #f59e0b 30%, #38bdf8 70%, #2563eb 100%)', flexShrink: 0 }} />

            {/* Floating Close Button */}
            <button
              type="button"
              onClick={() => setShowExamModal(false)}
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                zIndex: 30,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontSize: '15px',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.6)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.95)';
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 1)';
                e.currentTarget.style.transform = 'scale(1.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(15, 23, 42, 0.85)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.25)';
                e.currentTarget.style.transform = 'scale(1)';
              }}
              title="Close announcement"
              aria-label="Close"
            >
              <i className="fas fa-times" />
            </button>

            {/* Poster / Timetable Image Container */}
            <div style={{
              position: 'relative',
              width: '100%',
              overflow: 'hidden',
              background: '#040d21',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 0
            }}>
              <img
                src={process.env.PUBLIC_URL + '/mock2_exam_timetable.jpg'}
                alt="GTST+ Final Exam Timetable & Instructions"
                style={{
                  width: '100%',
                  height: 'auto',
                  maxHeight: '74vh',
                  objectFit: 'contain',
                  display: 'block'
                }}
              />
            </div>

            {/* Bottom Actions Bar */}
            <div style={{
              padding: '12px 18px',
              background: 'linear-gradient(180deg, rgba(8, 22, 58, 0.98) 0%, rgba(4, 14, 38, 1) 100%)',
              borderTop: '1px solid rgba(59, 130, 246, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(34, 197, 94, 0.15)',
                  border: '1px solid rgba(74, 222, 128, 0.35)',
                  borderRadius: '20px',
                  padding: '4px 10px',
                  color: '#4ade80',
                  fontSize: '11.5px',
                  fontWeight: 700
                }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
                  Exam Date: 20 Dec 2026
                </span>
                <Link
                  to="/login?redirect=examresult"
                  onClick={() => setShowExamModal(false)}
                  style={{
                    color: '#93c5fd',
                    fontSize: '12px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = '#ffffff'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = '#93c5fd'; }}
                >
                  <i className="fas fa-chart-bar" /> Check Mock 1 Results
                </Link>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <Link
                  to="/login?redirect=onlineexam"
                  onClick={() => setShowExamModal(false)}
                  style={{
                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    border: '1px solid rgba(147, 197, 253, 0.45)',
                    color: '#ffffff',
                    padding: '8px 16px',
                    borderRadius: '10px',
                    fontWeight: 800,
                    fontSize: '13px',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#1d4ed8';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <i className="fas fa-desktop" style={{ fontSize: '12px' }} />
                  <span>Student Login & Exam</span>
                  <i className="fas fa-arrow-right" style={{ fontSize: '11px' }} />
                </Link>

                <button
                  type="button"
                  onClick={() => setShowExamModal(false)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    color: '#cbd5e1',
                    padding: '8px 14px',
                    borderRadius: '10px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#cbd5e1';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.16)';
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== STUDENT FEEDBACK ORIGINAL WHATSAPP SCREENSHOT LIGHTBOX MODAL ===== */}
      {showFeedbackModal && (
        <div
          className="exam-modal-backdrop"
          onClick={() => setShowFeedbackModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(2, 6, 23, 0.85)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            animation: 'examModalFadeIn 0.25s ease-out forwards'
          }}
        >
          <div
            className="exam-modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '520px',
              maxHeight: '92vh',
              background: '#075e54',
              borderRadius: '22px',
              border: '2px solid rgba(255, 255, 255, 0.25)',
              boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.9), 0 0 35px rgba(18, 140, 126, 0.4)',
              color: '#ffffff',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              animation: 'examModalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}
          >
            {/* Header */}
            <div style={{
              padding: '14px 18px',
              background: '#075e54',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(255, 255, 255, 0.15)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fab fa-whatsapp" style={{ fontSize: '22px', color: '#25d366' }} />
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 800 }}>Marella VSN SS Kaveri</div>
                  <div style={{ fontSize: '11px', color: '#dcfce7' }}>GTST+ Mock Exam 1 Feedback • Verified Submission</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFeedbackModal(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  border: 'none',
                  color: '#ffffff',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '14px',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#ef4444'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'; }}
                title="Close"
              >
                <i className="fas fa-times" />
              </button>
            </div>

            {/* Image Container with Scroll if tall */}
            <div style={{
              overflowY: 'auto',
              maxHeight: 'calc(92vh - 65px)',
              background: '#0b141a',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-start',
              padding: '14px'
            }}>
              <img
                src={process.env.PUBLIC_URL + '/student_feedback_kaveri.jpg'}
                alt="Student Feedback by Marella VSN SS Kaveri - GTST+ Mock Exam 1"
                style={{
                  width: '100%',
                  maxWidth: '440px',
                  height: 'auto',
                  borderRadius: '12px',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
                  display: 'block'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===== FREE BEAUTICIAN TRAINING COURSE REGISTRATION MODAL ===== */}
      {showBeauticianModal && (
        <div
          className="exam-modal-backdrop"
          onClick={() => setShowBeauticianModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(5, 20, 56, 0.75)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            animation: 'examModalFadeIn 0.25s ease-out forwards'
          }}
        >
          <div
            className="exam-modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '560px',
              maxHeight: '92vh',
              background: '#ffffff',
              borderRadius: '24px',
              border: '1.5px solid #e2e8f0',
              boxShadow: '0 25px 60px -10px rgba(5, 20, 56, 0.4), 0 0 35px rgba(236, 72, 153, 0.15)',
              color: '#1e293b',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              animation: 'examModalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}
          >
            {/* Modal Header */}
            <div style={{
              padding: '18px 24px',
              background: 'linear-gradient(135deg, #051438 0%, #0a2561 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '3px solid #ec4899'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: 'rgba(236, 72, 153, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="22" height="22" viewBox="0 0 64 64" fill="none">
                    <path d="M26 12C23 7 17 8 15 13C13 18 17 23 22 23C26 23 29 19 29 15C29 14 27 12 26 12Z" fill="#ec4899" />
                    <path d="M32 15C36 17 39 21 38 25C37 28 35 30 37 32C38 33 41 34 42 35C43 36 41 37 39 37.5C37.5 38 37 39 38 40C39 41 41 41.5 40 42.5C38.5 44 36 45 35 48C34 51 37 56 39 60C32 57 27 50 26 43C25 36 27 28 30 22C31 20 31.5 17 32 15Z" fill="#f43f5e" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: '16px', fontWeight: 800 }}>Free Beautician Training Course</div>
                  <div style={{ fontSize: '11px', color: '#93c5fd' }}>Give Laurels Foundation of India • 100% Free CSR Skill Initiative</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBeauticianModal(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  border: 'none',
                  color: '#ffffff',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '16px',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#ef4444'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'; }}
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div style={{ overflowY: 'auto', padding: '24px', maxHeight: 'calc(92vh - 80px)' }}>
              {/* Highlight summary bar */}
              <div style={{
                background: '#fdf2f8',
                border: '1px solid #fbcfe8',
                borderRadius: '14px',
                padding: '12px 16px',
                marginBottom: '20px',
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '8px',
                textAlign: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '10px', color: '#be185d', fontWeight: 600 }}>Duration</div>
                  <div style={{ fontSize: '12px', color: '#831843', fontWeight: 800 }}>1 Month</div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: '#be185d', fontWeight: 600 }}>Eligibility</div>
                  <div style={{ fontSize: '12px', color: '#831843', fontWeight: 800 }}>Age 18–28</div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: '#be185d', fontWeight: 600 }}>Qualification</div>
                  <div style={{ fontSize: '12px', color: '#831843', fontWeight: 800 }}>10th &amp; Above</div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: '#be185d', fontWeight: 600 }}>Seats</div>
                  <div style={{ fontSize: '12px', color: '#831843', fontWeight: 800 }}>25 Only</div>
                </div>
              </div>

              {beauticianStatus.success ? (
                <div style={{ textAlign: 'center', padding: '30px 10px' }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: '#dcfce7',
                    color: '#16a34a',
                    fontSize: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px auto'
                  }}>
                    ✓
                  </div>
                  <h4 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#14532d', margin: '0 0 10px 0' }}>
                    Registration Submitted Successfully!
                  </h4>
                  <p style={{ color: '#4b5563', fontSize: '0.95rem', lineHeight: 1.6, maxWidth: '400px', margin: '0 auto 24px auto' }}>
                    Thank you, <strong>{beauticianForm.name}</strong>! Our training coordinator will call you shortly on <strong>{beauticianForm.phone}</strong> to confirm your slot.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBeauticianModal(false);
                      setBeauticianStatus({ submitting: false, success: false, error: '' });
                      setBeauticianForm({ name: '', phone: '', age: '', qualification: '10th & Above', city: '' });
                    }}
                    style={{
                      background: '#0a2561',
                      color: '#ffffff',
                      border: 'none',
                      padding: '10px 28px',
                      borderRadius: '50px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBeauticianSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Enter your full name"
                      value={beauticianForm.name}
                      onChange={(e) => setBeauticianForm({ ...beauticianForm, name: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        border: '1.5px solid #cbd5e1',
                        fontSize: '14px',
                        boxSizing: 'border-box',
                        outline: 'none'
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="10-digit mobile"
                        value={beauticianForm.phone}
                        onChange={(e) => setBeauticianForm({ ...beauticianForm, phone: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          boxSizing: 'border-box',
                          outline: 'none'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        Age (18–28) *
                      </label>
                      <input
                        type="number"
                        min="18"
                        max="28"
                        placeholder="e.g. 21"
                        value={beauticianForm.age}
                        onChange={(e) => setBeauticianForm({ ...beauticianForm, age: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          boxSizing: 'border-box',
                          outline: 'none'
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        Qualification
                      </label>
                      <select
                        value={beauticianForm.qualification}
                        onChange={(e) => setBeauticianForm({ ...beauticianForm, qualification: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          boxSizing: 'border-box',
                          background: '#ffffff'
                        }}
                      >
                        <option value="10th & Above">10th &amp; Above</option>
                        <option value="10th Pass">10th Pass</option>
                        <option value="Intermediate / 12th">Intermediate / 12th</option>
                        <option value="Diploma">Diploma</option>
                        <option value="Graduate">Graduate</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        City / Location
                      </label>
                      <input
                        type="text"
                        placeholder="Your city"
                        value={beauticianForm.city}
                        onChange={(e) => setBeauticianForm({ ...beauticianForm, city: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          boxSizing: 'border-box',
                          outline: 'none'
                        }}
                      />
                    </div>
                  </div>

                  {beauticianStatus.error && (
                    <div style={{ color: '#dc2626', fontSize: '13px', fontWeight: 600 }}>
                      {beauticianStatus.error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={beauticianStatus.submitting}
                    style={{
                      background: 'linear-gradient(135deg, #ff6b00 0%, #ff5100 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '14px',
                      borderRadius: '50px',
                      fontWeight: 700,
                      fontSize: '1rem',
                      cursor: 'pointer',
                      boxShadow: '0 8px 20px rgba(255, 107, 0, 0.35)',
                      marginTop: '8px'
                    }}
                  >
                    {beauticianStatus.submitting ? 'Submitting Application...' : 'Submit Application &rarr;'}
                  </button>

                  <div style={{ textAlign: 'center', fontSize: '11px', color: '#64748b' }}>
                    100% Free CSR Training • No admission or material charges
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Home;
