// src/components/ScrollToTop.jsx
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    // Nav/footer links like '/#about' land here after navigating from a
    // different page. The target section (rendered by the home page) isn't
    // in the DOM yet on this same tick, so poll briefly for it instead of
    // just scrolling to top.
    if (hash) {
      const id = hash.replace('#', '');
      const navbarHeight = 80;
      let attempts = 0;
      const tryScroll = () => {
        const el = document.getElementById(id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.pageYOffset - navbarHeight;
          window.scrollTo({ top, behavior: 'smooth' });
        } else if (attempts < 20) {
          attempts += 1;
          setTimeout(tryScroll, 50);
        }
      };
      tryScroll();
      return;
    }

    // Scroll to top on route change, but only for certain paths
    // Exclude footer/legal pages from auto-scroll
    const excludedPaths = [
      '/terms-and-conditions',
      '/privacy-policy',
      '/refund-policy',
      '/return-policy',
      '/contact-us'
    ];

    // If the path is in excluded list, don't scroll to top
    if (excludedPaths.includes(pathname)) {
      return;
    }

    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
};

export default ScrollToTop;