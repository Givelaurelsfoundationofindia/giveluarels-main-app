// src/components/ScrollExperience.jsx
import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Global lightweight scroll animation & micro-interaction controller:
 * - GPU-accelerated top scroll progress bar (zero React re-renders on scroll)
 * - Floating Back-to-Top button (appears after scrolling 420px)
 * - Pure BOTTOM-TO-TOP sequential (one-by-one) card & section reveal via Native IntersectionObserver
 * - Full prefers-reduced-motion support & clean teardown on route change/unmount
 */
const ScrollExperience = () => {
  const location = useLocation();
  const progressBarRef = useRef(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // 1. Scroll Progress Bar + Back-to-Top Visibility
  useEffect(() => {
    let rafId = null;
    let lastVisible = false;

    const updateOnScroll = () => {
      rafId = null;
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      const docHeight =
        Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight
        ) - window.innerHeight;

      const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }

      const shouldShow = scrollTop > 420;
      if (shouldShow !== lastVisible) {
        lastVisible = shouldShow;
        setShowBackToTop(shouldShow);
      }
    };

    const handleScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateOnScroll);
      }
    };

    updateOnScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [location.pathname]);

  // 2. Sequential Bottom-to-Top Scroll Reveal Engine (One Card After Another)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observerRef = { current: null };
    const revealTimers = [];

    const setupTimer = window.setTimeout(() => {
      // Each group has a trigger container and an ordered list of elements that
      // animate bottom-to-top strictly ONE AFTER ANOTHER when that group enters view.
      const groups = [];

      const addGroup = (triggerEl, items, stepMs = 180, interactive = false) => {
        if (!triggerEl || !items || items.length === 0) return;
        const cleanItems = Array.from(items).filter(
          (el) => el && el.dataset.glfObserved !== '1'
        );
        if (cleanItems.length === 0) return;

        cleanItems.forEach((el) => {
          el.dataset.glfObserved = '1';
          el.classList.add('glf-reveal');
          if (interactive) {
            el.classList.add('glf-card-interactive');
          }
        });

        groups.push({ triggerEl, items: cleanItems, stepMs });
      };

      // Helper: find direct card grids inside a section reliably via computed style
      const findCardGrids = (sectionEl, minChildren = 2) => {
        if (!sectionEl) return [];
        const allDivs = sectionEl.querySelectorAll('div');
        const grids = [];
        allDivs.forEach((div) => {
          if (div.children.length < minChildren) return;
          // Skip small inner metadata/form grids (like inputs or 2x2 schedule pills)
          if (div.closest('form')) return;
          const style = window.getComputedStyle(div);
          if (style.display === 'grid') {
            // Only top-level card grids (not nested inside another already-collected grid)
            const isNested = grids.some((g) => g.contains(div));
            if (!isNested) {
              grids.push(div);
            }
          }
        });
        return grids;
      };

      // A. About Us (#about): photo collage, text block, then 4 feature cards one by one
      const aboutSec = document.getElementById('about');
      if (aboutSec) {
        const heroGrid = aboutSec.querySelector('.about-hero-grid');
        if (heroGrid && heroGrid.children.length >= 2) {
          addGroup(aboutSec, [heroGrid.children[0], heroGrid.children[1]], 130, false);
        }
        const featureWrap = aboutSec.querySelector('.about-feature-cards');
        if (featureWrap) {
          addGroup(featureWrap, featureWrap.children, 120, true);
        }
      }

      // B. Mission & Vision (#mission): heading -> Mission card -> Vision card, plus gentle float
      const missionSec = document.getElementById('mission');
      if (missionSec) {
        const h2 = missionSec.querySelector('h2');
        if (h2) addGroup(missionSec, [h2.parentElement], 0, false);
        const grids = findCardGrids(missionSec, 2);
        if (grids[0]) {
          addGroup(grids[0], grids[0].children, 160, true);
        }
        missionSec.querySelectorAll('img[src="/mv_books.png"], img[src="/mv_mountain.png"]').forEach((img) => {
          img.classList.add('glf-float-gentle');
        });
      }

      // C. Our Programs (#our-examination): heading -> 3 program cards one by one
      const progSec = document.getElementById('our-examination');
      if (progSec) {
        const h2 = progSec.querySelector('h2');
        if (h2) addGroup(progSec, [h2.parentElement], 0, false);
        const grids = findCardGrids(progSec, 3);
        if (grids[0]) {
          addGroup(grids[0], grids[0].children, 150, true);
        }
      }

      // D. Core Focus Areas (#our-core-values): heading -> 6 cards one by one
      const focusSec = document.getElementById('our-core-values');
      if (focusSec) {
        const h2 = focusSec.querySelector('h2');
        if (h2) addGroup(focusSec, [h2.parentElement], 0, false);
        const grids = findCardGrids(focusSec, 6);
        if (grids[0]) {
          addGroup(grids[0], grids[0].children, 120, true);
        }
      }

      // D2. Our Journey & Upcoming Initiatives (#our-journey): heading -> 5 milestones one by one
      const journeySec = document.getElementById('our-journey');
      if (journeySec) {
        const h2 = journeySec.querySelector('h2');
        if (h2) addGroup(journeySec, [h2.parentElement], 0, false);
        const grids = findCardGrids(journeySec, 5);
        if (grids[0]) {
          addGroup(grids[0], grids[0].children, 130, true);
        }
      }

      // E. Student Testimonials (#student-feedback): heading -> review card -> WhatsApp card
      const fbSec = document.getElementById('student-feedback');
      if (fbSec) {
        const h2 = fbSec.querySelector('h2');
        if (h2) addGroup(fbSec, [h2.parentElement], 0, false);
        const grids = findCardGrids(fbSec, 2);
        if (grids[0]) {
          addGroup(grids[0], grids[0].children, 160, true);
        }
      }

      // F. ISO Certifications (#iso-certifications): heading -> ISO 9001 -> ISO 21001
      const isoSec = document.getElementById('iso-certifications');
      if (isoSec) {
        const h2 = isoSec.querySelector('h2');
        if (h2) addGroup(isoSec, [h2.parentElement], 0, false);
        const grids = findCardGrids(isoSec, 2);
        if (grids[0]) {
          addGroup(grids[0], grids[0].children, 160, true);
        }
      }

      // G. Certifications & Accreditations Marquee (#certification)
      const certSec = document.getElementById('certification');
      if (certSec) {
        const h2 = certSec.querySelector('h2');
        const marquee = certSec.querySelector('.certs-marquee-container');
        addGroup(certSec, [h2?.parentElement, marquee].filter(Boolean), 130, false);
      }

      // H. CSR Sponsorship (#csr-sponsorship): header -> left panel -> right form card
      const csrSec = document.getElementById('csr-sponsorship');
      if (csrSec) {
        const mainCard = csrSec.firstElementChild;
        if (mainCard) {
          const grids = findCardGrids(csrSec, 2);
          // Last 2-col grid is the Royal Blue partnership + white form split
          const splitGrid = grids[grids.length - 1];
          if (splitGrid && splitGrid.children.length >= 2) {
            addGroup(splitGrid, [splitGrid.children[0], splitGrid.children[1]], 160, false);
          } else {
            addGroup(csrSec, [mainCard], 0, false);
          }
        }
      }

      // I. Contact Us (#contact): heading -> office/map card -> message form card
      const contactSec = document.getElementById('contact');
      if (contactSec) {
        const h2 = contactSec.querySelector('h2');
        if (h2) addGroup(contactSec, [h2.parentElement], 0, false);
        const grids = findCardGrids(contactSec, 2);
        if (grids[0]) {
          addGroup(grids[0], grids[0].children, 160, false);
        }
      }

      // J. Footer: 4 columns one by one + copyright
      const footerEl = document.querySelector('footer.glf-footer');
      if (footerEl) {
        const cols = Array.from(footerEl.querySelectorAll('.footer-grid > div'));
        const copyright = footerEl.querySelector('.glf-footer-bottom');
        addGroup(footerEl, [...cols, copyright].filter(Boolean), 110, false);
      }

      // K. Fallback for inner pages (/about, /gtst, /eligibility, /contact-us, etc.)
      if (location.pathname !== '/') {
        const secs = Array.from(document.querySelectorAll('main section, section')).slice(1);
        secs.forEach((sec) => addGroup(sec, [sec], 0, false));
      }

      const revealGroup = (group) => {
        const step = group.stepMs || 180;
        group.items.forEach((el, idx) => {
          const t = window.setTimeout(() => {
            el.classList.add('glf-revealed');
          }, idx * step);
          revealTimers.push(t);
        });
      };

      const groupByTrigger = new Map();
      groups.forEach((g) => {
        const existing = groupByTrigger.get(g.triggerEl);
        if (existing) {
          existing.items.push(...g.items);
        } else {
          groupByTrigger.set(g.triggerEl, g);
        }
      });

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const grp = groupByTrigger.get(entry.target);
              if (grp) revealGroup(grp);
              observer.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.08,
          rootMargin: '0px 0px -40px 0px',
        }
      );

      groupByTrigger.forEach((grp, triggerEl) => {
        const rect = triggerEl.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
          revealGroup(grp);
        } else {
          observer.observe(triggerEl);
        }
      });

      observerRef.current = observer;
    }, 60);

    return () => {
      window.clearTimeout(setupTimer);
      revealTimers.forEach((t) => window.clearTimeout(t));
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [location.pathname]);

  const handleBackToTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <>
      {/* Top Royal-Blue to Gold Scroll Progress Indicator */}
      <div className="glf-scroll-progress-track" aria-hidden="true">
        <div className="glf-scroll-progress-bar" ref={progressBarRef} />
      </div>

      {/* Floating Back-to-Top Button */}
      <button
        type="button"
        onClick={handleBackToTop}
        aria-label="Back to top"
        title="Back to top"
        className={`glf-back-to-top ${showBackToTop ? 'visible' : ''}`}
      >
        <i className="fas fa-arrow-up" />
      </button>
    </>
  );
};

export default ScrollExperience;
