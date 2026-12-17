import React, { useEffect } from 'react';
import { FaArrowLeft } from 'react-icons/fa';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

// Fixed top bar. Root screens (bottom-nav destinations) show the logo;
// nested screens show a back button + title instead — matches the back-
// button rule (nested screen -> parent) from the native back-button work.
//
// Icons here use react-icons (bundled SVG, already an installed
// dependency though unused elsewhere) rather than the site's usual
// Font Awesome CSS classes, which load from a CDN
// (frontend/public/index.html) and would not render offline inside the
// packaged Android app. This header is primary navigation chrome that
// must always render, network or not.
export default function MobileHeader({
  title,
  showBack = false,
  onBack,
  profileAction,
  rightAction,
}) {
  // This header is always the dark blue gradient (see mobile.css
  // .mobile-header), so status bar icons need to be light while it's on
  // screen — reverted to dark icons on unmount, for the light
  // (--mobile-bg) screens that have no header (login/signup/payment
  // handoff). See App.js for the Style.Light default set at native boot.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    return () => { StatusBar.setStyle({ style: Style.Light }).catch(() => {}); };
  }, []);

  return (
    <header className="mobile-header">
      <div className="mobile-header-side">
        {showBack ? (
          <button type="button" className="mobile-header-icon-btn" onClick={onBack} aria-label="Go back">
            <FaArrowLeft />
          </button>
        ) : (
          <img className="mobile-header-logo" src="/LOGO.png" alt="Give Laurels Foundation" />
        )}
      </div>

      <h1 className="mobile-header-title">{title}</h1>

      <div className="mobile-header-side" style={{ justifyContent: 'flex-end' }}>
        {rightAction}
        {profileAction}
      </div>
    </header>
  );
}
