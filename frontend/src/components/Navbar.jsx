// src/components/Navbar.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

const Navbar = () => {
  const [isMenuActive, setIsMenuActive] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState('');
  const navbarRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Track active route & scroll-spy section on homepage
  useEffect(() => {
    if (location.pathname === '/contact-us') {
      setActiveNav('contact');
      return undefined;
    }
    if (location.pathname !== '/') {
      setActiveNav('');
      return undefined;
    }

    const sections = ['about', 'our-examination', 'our-core-values', 'csr-sponsorship', 'contact'];
    const handleActiveScroll = () => {
      const scrollPos = window.scrollY + 140;
      let current = '';
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          current = id;
        }
      }
      setActiveNav(current);
    };

    handleActiveScroll();
    window.addEventListener('scroll', handleActiveScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleActiveScroll);
  }, [location.pathname]);

  // Toggle mobile menu
  const toggleMenu = () => {
    setIsMenuActive(!isMenuActive);
  };

  // Navbar scroll effect
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
        if (navbarRef.current) {
          navbarRef.current.classList.add('scrolled');
        }
      } else {
        setIsScrolled(false);
        if (navbarRef.current) {
          navbarRef.current.classList.remove('scrolled');
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle Apply Now click - close mobile menu
  const handleApplyNow = () => {
    setIsMenuActive(false);
  };

  // Handle smooth scroll for anchor links
  const handleNavClick = (e, sectionId) => {
    e.preventDefault();
    setIsMenuActive(false);
    setActiveNav(sectionId);
    
    const section = document.getElementById(sectionId);
    if (section) {
      const navbarHeight = 80;
      const elementPosition = section.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navbarHeight;
      
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    } else {
      // If section not found, navigate to home with hash
      navigate(`/#${sectionId}`);
    }
  };

  // Handle logo click - navigate to home
  const handleLogoClick = (e) => {
    e.preventDefault();
    setIsMenuActive(false);
    if (window.location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`} id="navbar" ref={navbarRef}>
      <style>{`
        #navbar {
          background: #ffffff !important;
          border-bottom: 1.5px solid rgba(250, 204, 21, 0.58) !important;
          box-shadow: 0 8px 26px rgba(8, 43, 89, 0.09) !important;
          height: 62px !important;
          min-height: 62px !important;
          padding: 0 !important;
        }
        #navbar .nav-container {
          height: 100% !important;
          min-height: 0 !important;
          padding: 0 18px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
        }
        #navbar .nav-cta-btn {
          padding: 8px 18px !important;
          font-size: 0.88rem !important;
          line-height: 1.15 !important;
          border-radius: 999px !important;
        }
        @media (min-width: 992px) {
          #navbar {
            top: 10px !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            width: calc(100% - 40px) !important;
            max-width: 1198px !important;
            height: 62px !important;
            min-height: 62px !important;
            border-radius: 16px !important;
            border: 1.5px solid rgba(250, 204, 21, 0.62) !important;
            box-shadow: 0 10px 28px rgba(8, 43, 89, 0.1) !important;
          }
          #navbar .nav-container {
            gap: 18px !important;
            padding: 0 22px !important;
            align-items: center !important;
          }
          #navbar .nav-logo {
            flex-shrink: 0 !important;
            display: flex !important;
            align-items: center !important;
          }
          #navbar .nav-menu {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: clamp(14px, 1.8vw, 24px) !important;
            flex-wrap: nowrap !important;
          }
          #navbar .nav-menu li {
            flex-shrink: 0 !important;
          }
          #navbar .nav-menu li a {
            white-space: nowrap !important;
            font-size: 0.9rem !important;
            line-height: 1 !important;
            display: inline-flex !important;
            align-items: center !important;
            padding: 7px 13px !important;
            border-radius: 999px !important;
            transition: background 0.2s ease, color 0.2s ease !important;
          }
          #navbar .nav-menu li a.nav-link-active {
            background: #e8f1ff !important;
            color: #1b5da8 !important;
            font-weight: 700 !important;
          }
          #navbar .nav-right,
          #navbar .nav-cta-btn {
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }
        }
      `}</style>
      <div className="nav-container">
        <Link to="/" className="nav-logo" onClick={handleLogoClick}>
          <img loading="lazy" src="/LOGO.png" alt="Give Laurels Foundation Logo" style={{ height: '42px', width: 'auto', objectFit: 'contain' }} />
          <img loading="lazy" src="/LOGO_NAME.png" alt="Give Laurels Foundation" style={{ height: '28px', width: 'auto', objectFit: 'contain', marginLeft: '6px' }} />
        </Link>
        <ul className={`nav-menu ${isMenuActive ? 'active' : ''}`} id="navMenu">
          <li>
            {/* Scrolls to the About section (id="about") on the home page.
                From any other page, navigate home first then scroll once
                the section is mounted. */}
            <a
              href="/#about"
              className={activeNav === 'about' ? 'nav-link-active' : ''}
              onClick={(e) => handleNavClick(e, 'about')}
            >
              About Us
            </a>
          </li>
          <li>
            <a
              href="/#our-examination"
              className={activeNav === 'our-examination' ? 'nav-link-active' : ''}
              onClick={(e) => {
                handleNavClick(e, 'our-examination');
              }}
            >
              Our Programs
            </a>
          </li>
          <li>
            <a
              href="/#csr-sponsorship"
              className={activeNav === 'csr-sponsorship' ? 'nav-link-active' : ''}
              onClick={(e) => handleNavClick(e, 'csr-sponsorship')}
            >
              CSR Sponsorship
            </a>
          </li>
          <li>
            <a 
              href="/#our-core-values" 
              className={activeNav === 'our-core-values' ? 'nav-link-active' : ''}
              onClick={(e) => handleNavClick(e, 'our-core-values')}
            >
              Services
            </a>
          </li>
          <li>
            {/* Same fix as About Us above - real link to the dedicated
                Contact Us page instead of a same-page-only anchor. */}
            <Link
              to="/contact-us"
              className={activeNav === 'contact' ? 'nav-link-active' : ''}
              onClick={() => {
                setIsMenuActive(false);
                setActiveNav('contact');
              }}
            >
              Contact Us
            </Link>
          </li>
          <li className="mobile-register-item">
            <Link 
              to="/register" 
              className="btn-glowing-pulse"
              onClick={handleApplyNow}
              style={{
                width: '100%',
                margin: '10px 0 0 0',
                justifyContent: 'center',
                boxSizing: 'border-box'
              }}
            >
              <span>Register Now</span>
              <i className="fas fa-arrow-right"></i>
            </Link>
          </li>
        </ul>
        <div className="nav-right">
          <Link 
            to="/register" 
            className="nav-cta-btn btn-glowing-pulse"
            onClick={handleApplyNow}
          >
            <span>Register Now</span>
            <i className="fas fa-arrow-right"></i>
          </Link>
          <button 
            className={`hamburger ${isMenuActive ? 'active' : ''}`} 
            id="hamburger" 
            aria-label="Toggle menu" 
            onClick={toggleMenu}
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;