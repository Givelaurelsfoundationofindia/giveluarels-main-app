import React from 'react';
import { FaUserCircle } from 'react-icons/fa';
import MobileHeader from '../components/MobileHeader';
import MobileBottomNav from '../components/MobileBottomNav';
import { bdmNavItems } from '../navigation/bdmNav';
import '../styles/mobile.css';

// Base shell for the BDM mobile app — same pattern as
// MobileStudentLayout, kept as a separate component (not a shared
// "MobilePortalLayout") because the two navigation structures are
// genuinely different (3 items vs 4, different destinations), matching
// the Phase 3 plan's decision not to force one shape onto both roles.
export default function MobileBdmLayout({
  title,
  showBack = false,
  onBack,
  activeKey,
  onNavigate,
  onProfileClick,
  children,
}) {
  return (
    <div className="mobile-app">
      <MobileHeader
        title={title}
        showBack={showBack}
        onBack={onBack}
        profileAction={
          <button type="button" className="mobile-header-icon-btn" onClick={onProfileClick} aria-label="Profile">
            <FaUserCircle />
          </button>
        }
      />
      <main className="mobile-screen">
        <div className="mobile-content">{children}</div>
      </main>
      <MobileBottomNav items={bdmNavItems} activeKey={activeKey} onNavigate={onNavigate} />
    </div>
  );
}
