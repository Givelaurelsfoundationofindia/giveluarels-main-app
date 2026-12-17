// src/components/Footer.jsx
import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

const Footer = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState({
    mainMenu: false,
    programs: false,
    support: false,
  });

  const toggleSection = (sectionKey) => {
    setMobileOpen((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  const scrollToSection = (sectionId) => {
    const section = document.getElementById(sectionId);
    if (section) {
      const navbarHeight = 80;
      const elementPosition = section.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navbarHeight;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
  };

  const handleNavClick = (e, sectionId) => {
    e.preventDefault();
    if (location.pathname === '/') {
      scrollToSection(sectionId);
    } else {
      navigate('/');
      setTimeout(() => scrollToSection(sectionId), 300);
    }
  };

  const handleProgramLinkClick = (e, sectionId) => {
    e.preventDefault();
    if (location.pathname === '/gtst') {
      scrollToSection(sectionId);
    } else {
      navigate('/gtst');
      setTimeout(() => scrollToSection(sectionId), 300);
    }
  };

  const socialLinks = [
    {
      href: 'https://www.instagram.com/?hl=en',
      label: 'Instagram',
      icon: 'fab fa-instagram',
      bg: 'linear-gradient(135deg, #f58529 0%, #dd2a7b 55%, #8134af 100%)',
    },
    {
      href: 'https://x.com/givelaurels',
      label: 'Twitter / X',
      icon: 'fab fa-twitter',
      bg: 'linear-gradient(135deg, #1e293b 0%, #020617 100%)',
    },
    {
      href: 'https://www.linkedin.com/feed/',
      label: 'LinkedIn',
      icon: 'fab fa-linkedin-in',
      bg: 'linear-gradient(135deg, #0a66c2 0%, #004182 100%)',
    },
    {
      href: 'https://www.facebook.com/',
      label: 'Facebook',
      icon: 'fab fa-facebook-f',
      bg: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
    },
    {
      href: 'https://www.youtube.com/feed/you',
      label: 'YouTube',
      icon: 'fab fa-youtube',
      bg: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
    },
  ];

  return (
    <footer
      className="footer glf-footer"
      style={{
        background: 'radial-gradient(circle at 38% 20%, #134bc4 0%, #0a2a75 52%, #051640 100%)',
        color: '#f8fafc',
        position: 'relative',
        overflow: 'hidden',
        padding: 0,
      }}
    >
      {/* Top Flowing Gold-Trimmed Wave */}
      <svg
        viewBox="0 0 1440 48"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          display: 'block',
          width: '100%',
          height: '22px',
          marginBottom: '-2px',
          pointerEvents: 'none',
        }}
      >
        <path
          d="M0,18 C240,4 480,38 780,22 C1080,6 1280,10 1440,26 L1440,0 L0,0 Z"
          fill="#0d3b7d"
        />
        <path
          d="M0,20 C240,6 480,40 780,24 C1080,8 1280,12 1440,28"
          stroke="url(#footerGoldTop)"
          strokeWidth="5"
          fill="none"
        />
        <defs>
          <linearGradient id="footerGoldTop" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#eab308" />
            <stop offset="50%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
      </svg>

      {/* Enhanced Education Corner Illustrations (Books Left & Graduates Right) */}
      <img
        loading="lazy"
        src="/FOOTER_BOOKS.png"
        alt=""
        aria-hidden="true"
        className="footer-deco-left"
        style={{
          position: 'absolute',
          bottom: '34px',
          left: '8px',
          height: '92px',
          width: 'auto',
          objectFit: 'contain',
          pointerEvents: 'none',
          zIndex: 2,
          WebkitMaskImage: 'radial-gradient(ellipse 88% 88% at 48% 58%, black 58%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 88% 88% at 48% 58%, black 58%, transparent 100%)',
          filter: 'drop-shadow(0 0 18px rgba(56, 189, 248, 0.5))',
        }}
      />

      <img
        loading="lazy"
        src="/FOOTER_GRADS.png"
        alt=""
        aria-hidden="true"
        className="footer-deco-right"
        style={{
          position: 'absolute',
          bottom: '34px',
          right: '10px',
          height: '96px',
          width: 'auto',
          objectFit: 'contain',
          pointerEvents: 'none',
          zIndex: 2,
          WebkitMaskImage: 'radial-gradient(ellipse 88% 88% at 52% 58%, black 58%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 88% 88% at 52% 58%, black 58%, transparent 100%)',
          filter: 'drop-shadow(0 0 18px rgba(56, 189, 248, 0.5))',
        }}
      />

      {/* Main 4-Column Footer Content */}
      <div
        className="container"
        style={{
          maxWidth: '1180px',
          margin: '0 auto',
          padding: '16px 22px 18px 22px',
          position: 'relative',
          zIndex: 2,
        }}
      >
        <div
          className="footer-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '1.75fr 1fr 1fr 1fr',
            gap: '22px',
            alignItems: 'start',
          }}
        >
          {/* COLUMN 1: Foundation Logo, Branding, Mission & Social Icons */}
          <div className="footer-brand">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
              <div
                style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  background: '#ffffff',
                  padding: '3px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25), 0 0 0 2px rgba(250, 204, 21, 0.65)',
                }}
              >
                <img
                  loading="lazy"
                  src="/LOGO.png"
                  alt="Give Laurels Foundation of India"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </div>

              <div>
                <div
                  style={{
                    fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                    fontSize: '1.22rem',
                    fontWeight: 900,
                    color: '#ffffff',
                    letterSpacing: '0.5px',
                    lineHeight: 1.1,
                  }}
                >
                  GIVE LAURELS
                </div>
                <div
                  style={{
                    fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#dbeafe',
                    letterSpacing: '0.8px',
                    marginTop: '2px',
                  }}
                >
                  FOUNDATION OF INDIA
                </div>
                <div
                  style={{
                    width: '100%',
                    height: '2.5px',
                    background: 'linear-gradient(90deg, #f59e0b 0%, #fde047 65%, transparent 100%)',
                    marginTop: '4px',
                    borderRadius: '2px',
                  }}
                />
              </div>
            </div>

            <p
              style={{
                color: '#cbd5e1',
                fontSize: '0.84rem',
                margin: '0 0 12px 0',
                lineHeight: 1.5,
                maxWidth: '320px',
              }}
            >
              Empowering young minds and building India&apos;s future through education, scholarships, and talent recognition.
            </p>

            {/* Vibrant Circular Social Media Icons */}
            <div className="footer-social" style={{ display: 'flex', justifyContent: 'flex-start', gap: '10px', flexWrap: 'wrap', marginBottom: 0 }}>
              {socialLinks.map((soc) => (
                <a
                  key={soc.label}
                  href={soc.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={soc.label}
                  className="glf-footer-social-btn"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: soc.bg,
                    color: '#ffffff',
                    textDecoration: 'none',
                    fontSize: '14px',
                    marginRight: 0,
                    lineHeight: 1,
                    border: '1.5px solid rgba(250, 204, 21, 0.72)',
                    boxShadow: '0 4px 10px rgba(0, 0, 0, 0.25)',
                    transition: 'transform 0.25s ease, box-shadow 0.25s ease',
                  }}
                >
                  <i className={soc.icon} />
                </a>
              ))}
            </div>
          </div>

          {/* COLUMN 2: Main Menu */}
          <div className="footer-links glf-footer-col">
            <h4
              onClick={() => toggleSection('mainMenu')}
              className="footer-accordion-header"
              style={{
                margin: '0 0 8px 0',
                paddingBottom: 0,
                color: '#ffffff',
                fontSize: '1rem',
                fontWeight: 800,
                letterSpacing: '0.3px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <i className="fas fa-layer-group" style={{ color: '#facc15', fontSize: '14px' }} />
                <span>Main Menu</span>
              </span>
              <span className="footer-accordion-arrow">{mobileOpen.mainMenu ? '▲' : '▼'}</span>
            </h4>
            <div style={{ width: '42px', height: '2.5px', borderRadius: '3px', background: '#f59e0b', marginBottom: '10px' }} />

            <ul className={`footer-accordion-content ${mobileOpen.mainMenu ? 'open' : ''}`} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              <li style={{ marginBottom: '5px' }}>
                <a href="/#about" onClick={(e) => handleNavClick(e, 'about')} className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> About Us
                </a>
              </li>
              <li style={{ marginBottom: '5px' }}>
                <a href="#our-examination" onClick={(e) => handleNavClick(e, 'our-examination')} className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Our Programs
                </a>
              </li>
              <li style={{ marginBottom: '5px' }}>
                <a href="#our-core-values" onClick={(e) => handleNavClick(e, 'our-core-values')} className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Services
                </a>
              </li>
              <li style={{ marginBottom: '5px' }}>
                <a href="#iso-certifications" onClick={(e) => handleNavClick(e, 'iso-certifications')} className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> ISO Certifications
                </a>
              </li>
              <li style={{ marginBottom: 0 }}>
                <Link to="/contact-us" className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 3: Programs */}
          <div className="footer-links glf-footer-col">
            <h4
              onClick={() => toggleSection('programs')}
              className="footer-accordion-header"
              style={{
                margin: '0 0 8px 0',
                paddingBottom: 0,
                color: '#ffffff',
                fontSize: '1rem',
                fontWeight: 800,
                letterSpacing: '0.3px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <i className="fas fa-graduation-cap" style={{ color: '#facc15', fontSize: '15px' }} />
                <span>Programs</span>
              </span>
              <span className="footer-accordion-arrow">{mobileOpen.programs ? '▲' : '▼'}</span>
            </h4>
            <div style={{ width: '42px', height: '2.5px', borderRadius: '3px', background: '#f59e0b', marginBottom: '10px' }} />

            <ul className={`footer-accordion-content ${mobileOpen.programs ? 'open' : ''}`} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              <li style={{ marginBottom: '5px' }}>
                <Link to="/gtst" className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> GTST+ 2026
                </Link>
              </li>
              <li style={{ marginBottom: '5px' }}>
                <a href="/gtst#scholarships" onClick={(e) => handleProgramLinkClick(e, 'scholarships')} className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Scholarships
                </a>
              </li>
              <li style={{ marginBottom: '5px' }}>
                <Link to="/eligibility" className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Eligibility &amp; FAQs
                </Link>
              </li>
              <li style={{ marginBottom: '5px' }}>
                <Link to="/exam-details" className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Exam Pattern &amp; Syllabus
                </Link>
              </li>
              <li style={{ marginBottom: 0 }}>
                <Link to="/study-materials" className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Study Materials
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 4: Support */}
          <div className="footer-links glf-footer-col">
            <h4
              onClick={() => toggleSection('support')}
              className="footer-accordion-header"
              style={{
                margin: '0 0 8px 0',
                paddingBottom: 0,
                color: '#ffffff',
                fontSize: '1rem',
                fontWeight: 800,
                letterSpacing: '0.3px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <i className="fas fa-headset" style={{ color: '#facc15', fontSize: '14px' }} />
                <span>Support</span>
              </span>
              <span className="footer-accordion-arrow">{mobileOpen.support ? '▲' : '▼'}</span>
            </h4>
            <div style={{ width: '42px', height: '2.5px', borderRadius: '3px', background: '#f59e0b', marginBottom: '10px' }} />

            <ul className={`footer-accordion-content ${mobileOpen.support ? 'open' : ''}`} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              <li style={{ marginBottom: '5px' }}>
                <Link to="/terms-and-conditions" className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Terms &amp; Conditions
                </Link>
              </li>
              <li style={{ marginBottom: '5px' }}>
                <Link to="/privacy-policy" className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Privacy Policy
                </Link>
              </li>
              <li style={{ marginBottom: '5px' }}>
                <Link to="/refund-policy" className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Refund Policy
                </Link>
              </li>
              <li style={{ marginBottom: 0 }}>
                <Link to="/return-policy" className="glf-footer-link">
                  <i className="fas fa-chevron-right glf-footer-chevron" /> Return Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Flowing Gold-Trimmed Bottom Wave + Copyright Strip */}
      <svg
        viewBox="0 0 1440 34"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          display: 'block',
          width: '100%',
          height: '22px',
          marginBottom: '-1px',
          position: 'relative',
          zIndex: 2,
          pointerEvents: 'none',
        }}
      >
        <path
          d="M0,22 C240,36 480,8 780,14 C1080,20 1280,34 1440,10 L1440,34 L0,34 Z"
          fill="#05153c"
        />
        <path
          d="M0,22 C240,36 480,8 780,14 C1080,20 1280,34 1440,10"
          stroke="url(#footerGoldTop)"
          strokeWidth="4"
          fill="none"
        />
      </svg>

      <div
        className="glf-footer-bottom"
        style={{
          background: 'linear-gradient(180deg, #05153c 0%, #030e2b 100%)',
          padding: '8px 20px 11px 20px',
          marginTop: 0,
          textAlign: 'center',
          color: '#e2e8f0',
          fontSize: '0.84rem',
          fontWeight: 500,
          position: 'relative',
          zIndex: 2,
        }}
      >
        <p style={{ margin: 0, letterSpacing: '0.2px', lineHeight: 1.4 }}>
          &copy; 2026 Give Laurels Foundation of India. All rights reserved.
        </p>
      </div>

      {/* FOOTER INTERACTION & RESPONSIVE ACCORDION STYLES */}
      <style>{`
        .glf-footer {
          padding: 0 !important;
        }

        .glf-footer .footer-links h4::after {
          display: none !important;
          content: none !important;
        }

        .glf-footer-col {
          position: relative;
          padding-left: 24px;
        }

        .glf-footer-col::before {
          content: '';
          position: absolute;
          left: 0;
          top: 4px;
          bottom: 4px;
          width: 1.5px;
          background: linear-gradient(180deg, rgba(56, 189, 248, 0) 0%, rgba(96, 165, 250, 0.72) 50%, rgba(56, 189, 248, 0) 100%);
        }

        .glf-footer-link {
          color: #e2e8f0 !important;
          text-decoration: none;
          display: inline-flex !important;
          align-items: center;
          gap: 8px;
          font-size: 0.85rem !important;
          font-weight: 500;
          transition: color 0.2s ease, transform 0.2s ease;
          cursor: pointer;
        }

        .glf-footer-link:hover {
          color: #fde047 !important;
          transform: translateX(4px);
        }

        .glf-footer-chevron {
          font-size: 0.62rem !important;
          color: #facc15 !important;
          opacity: 1 !important;
        }

        .glf-footer-social-btn:hover {
          transform: translateY(-3px) scale(1.06);
          box-shadow: 0 10px 22px rgba(250, 204, 21, 0.32) !important;
        }

        .footer-accordion-arrow {
          display: none;
          font-size: 0.75rem;
          color: #facc15;
        }

        @media (max-width: 900px) {
          .footer-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          .glf-footer-col {
            border-left: none;
            padding-left: 0;
          }
        }

        @media (max-width: 768px) {
          .footer-grid {
            grid-template-columns: 1fr !important;
            gap: 1.2rem !important;
          }

          .footer-deco-left,
          .footer-deco-right {
            display: none !important;
          }

          .footer-accordion-header {
            cursor: pointer;
            padding-bottom: 8px !important;
            border-bottom: 1px solid rgba(255, 255, 255, 0.14) !important;
            margin-bottom: 0.5rem !important;
          }

          .footer-accordion-arrow {
            display: inline-block !important;
          }

          .footer-accordion-content {
            display: none !important;
            padding-top: 6px;
            padding-bottom: 10px;
          }

          .footer-accordion-content.open {
            display: block !important;
            animation: footerFadeDown 0.25s ease;
          }
        }

        @keyframes footerFadeDown {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </footer>
  );
};

export default Footer;
