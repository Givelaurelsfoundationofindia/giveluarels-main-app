// Native-only bridge that lets the student login session survive an
// Android app restart.
//
// Why this exists: the student flow (LoginPage/SignUpPage/StudentDashboard)
// keys its session off sessionStorage, which is scoped to the current
// window/session — on the website that's the right choice (tab-scoped,
// clears on close). Inside the packaged Android app, sessionStorage does
// NOT survive the OS killing the app process (unlike localStorage, which
// is backed by on-disk storage and already persists correctly there — the
// same mechanism the BDM portal (glf_bdm_token) and admin portal
// (glf_admin_token) already rely on in frontend/src/bdm/bdmApi.js and
// frontend/src/admin/adminApi.js).
//
// This file does not touch sessionStorage reads or writes anywhere else in
// the app. It only mirrors a fixed allowlist of keys into localStorage
// (under a glf_student_ prefix, matching the existing glf_bdm_/glf_admin_
// convention) so a killed-and-reopened native app can restore them. On the
// website, every function here is a no-op — Capacitor.isNativePlatform()
// is always false in a browser.
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

const PREFIX = 'glf_student_';

// Exactly the keys LoginPage.jsx and SignUpPage.jsx set together at
// login/signup — see frontend/src/pages/LoginPage.jsx:117-128 and
// frontend/src/pages/SignUpPage.jsx:351-368.
const KEYS = [
  'studentLoggedIn',
  'authToken',
  'aadhaarNumber',
  'registrationId',
  'studentName',
  'hallTicketNumber',
  'studentClass',
  'studentEmail',
  'studentMobile',
  'schoolName',
  'studentDob',
];

const isNative = () => Capacitor.isNativePlatform();

// Called once at boot (frontend/src/index.js), before the app renders, so
// route guards (App.js ProtectedRoute) see a restored session immediately.
export function hydrateStudentSession() {
  if (!isNative()) return;
  for (const key of KEYS) {
    if (sessionStorage.getItem(key) != null) continue; // don't clobber a live session
    const stored = localStorage.getItem(PREFIX + key);
    if (stored != null) sessionStorage.setItem(key, stored);
  }
}

// Snapshots the current sessionStorage values into the durable store.
// Called whenever the app is backgrounded (not on every keystroke/save) —
// see the appStateChange listener below.
export function persistStudentSession() {
  if (!isNative()) return;
  for (const key of KEYS) {
    const value = sessionStorage.getItem(key);
    if (value == null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, value);
  }
}

// Called from the two existing sessionStorage.clear() logout sites
// (Navbar.jsx, StudentDashboard.jsx) so logout is immediate and durable,
// rather than waiting for the next backgrounding event to overwrite it.
export function clearStudentNativeSession() {
  if (!isNative()) return;
  for (const key of KEYS) localStorage.removeItem(PREFIX + key);
}

// Wires up automatic persistence on backgrounding. Safe to call on web —
// it simply does nothing there.
export function initNativeSessionBridge() {
  if (!isNative()) return;
  hydrateStudentSession();
  CapacitorApp.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) persistStudentSession();
  });
  // Extra safety net alongside appStateChange — fires in more edge cases
  // (e.g. the WebView being paused without a full state-change callback).
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') persistStudentSession();
  });
}
