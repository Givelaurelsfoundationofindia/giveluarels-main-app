import React from 'react';
import { FaUserCircle } from 'react-icons/fa';
import MobileHeader from '../components/MobileHeader';
import MobileBottomNav from '../components/MobileBottomNav';
import { studentNavItems } from '../navigation/studentNav';
import '../styles/mobile.css';

// Base shell for the student mobile app. Deliberately not wired into
// App.js's routes yet (Phase 4) — StudentDashboard.jsx currently manages
// its own full-screen tab UI internally, and wrapping it in a competing
// bottom nav before its content is adapted would produce broken double
// navigation. This shell exists so that reconciliation work has a
// finished, tested target to convert into.
export default function MobileStudentLayout({
  title,
  showBack = false,
  onBack,
  activeKey,
  onNavigate,
  onProfileClick,
  locked,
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
      <MobileBottomNav items={studentNavItems(locked)} activeKey={activeKey} onNavigate={onNavigate} />
    </div>
  );
}
