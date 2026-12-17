import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import GtstLanding from './pages/GtstLanding';
import Home from './pages/Home';
import About from './pages/About';
import Eligibility from './pages/Eligibility';
import ExamDetails from './pages/ExamDetails';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentFailure from './pages/PaymentFailure';
import PaymentCallback from './pages/PaymentCallback';
import HallTicketLogin from './pages/HallTicketLogin';
import HallTicketDownload from './pages/HallTicketDownload';
import StudentLogin from './pages/StudentLogin';
import ExamDashboard from './pages/ExamDashboard';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ChatBot from './components/ChatBot';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import StudentDashboard from './pages/student/StudentDashboard';
import PaymentResponseHandler from './pages/PaymentResponseHandler';
import RefundPolicy from './pages/RefundPolicy';
import PrivacyPolicy from './pages/PrivacyPolicy';
import ReturnPolicy from './pages/ReturnPolicy';
import ContactUs from './pages/ContactUs';
import StudyMaterials from './pages/StudyMaterials';
import TermsConditions from './pages/TermsConditions';
import ScrollToTop from './components/ScrollToTop';
import ScrollExperience from './components/ScrollExperience';
import { Helmet } from 'react-helmet-async';
import AdminLogin from './admin/AdminLogin';
import AdminLayout from './admin/AdminLayout';
import AdminOverview from './admin/pages/AdminOverview';
import AdminRegistrations from './admin/pages/AdminRegistrations';
import AdminPayments from './admin/pages/AdminPayments';
import AdminHallTickets from './admin/pages/AdminHallTickets';
import AdminMaterials from './admin/pages/AdminMaterials';
import AdminMessages from './admin/pages/AdminMessages';
import AdminSettings from './admin/pages/AdminSettings';
import AdminBdms from './admin/pages/AdminBdms';
import BdmLogin from './bdm/BdmLogin';
import BdmLayout from './bdm/BdmLayout';
import BdmDashboard from './bdm/pages/BdmDashboard';
import BdmRegisterStudent from './bdm/pages/BdmRegisterStudent';
import BdmRegistrations from './bdm/pages/BdmRegistrations';
import BdmSuccess from './bdm/pages/BdmSuccess';
import ComingSoon from './pages/ComingSoon';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { initNativeSessionBridge } from './utils/nativeSession';
import { closeTopModalIfAny } from './mobile/utils/modalBackStack';
import MobileLogin from './mobile/pages/student/MobileLogin';
import MobileSignup from './mobile/pages/student/MobileSignup';
import MobileStudentApp from './mobile/pages/student/MobileStudentApp';
import MobilePaymentResponseHandler from './mobile/pages/student/MobilePaymentResponseHandler';
import MobilePaymentSuccess from './mobile/pages/student/MobilePaymentSuccess';
import MobilePaymentFailure from './mobile/pages/student/MobilePaymentFailure';
import MobileBdmLogin from './mobile/pages/bdm/MobileBdmLogin';
import MobileBdmApp from './mobile/pages/bdm/MobileBdmApp';
import './App.css';
import './styles/scrollAnimations.css';

// ============================================
// PROTECTED ROUTE COMPONENT
// ============================================
const ProtectedRoute = ({ children }) => {
  const isDirectResultView = typeof window !== 'undefined' && (
    window.location.hash.includes('examresult') ||
    window.location.hash.includes('result') ||
    new URLSearchParams(window.location.search).has('registrationId') ||
    new URLSearchParams(window.location.search).has('regId')
  );

  const isLoggedIn = sessionStorage.getItem('studentLoggedIn') === 'true' || isDirectResultView;
  const aadhaarNumber = sessionStorage.getItem('aadhaarNumber') || (isDirectResultView ? '999999999999' : null);
 
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
 
  if (!aadhaarNumber) {
    return <Navigate to="/signup" replace />;
  }
 
  return children;
};

// ============================================
// PUBLIC ROUTE (Redirects to dashboard if already logged in)
// ============================================
const PublicRoute = ({ children }) => {
  const isLoggedIn = sessionStorage.getItem('studentLoggedIn') === 'true';

  if (isLoggedIn) {
    return <Navigate to="/student/dashboard" replace />;
  }

  return children;
};

// ============================================
// REGISTER ROUTE — every "Register Now" link on the public site (navbar,
// home, about, eligibility, exam details) points at /register. The
// registration form itself only ever lives inside the student dashboard
// now (StudentDashboard's "register" tab) so a logged-in visitor with an
// in-progress application stays inside the dashboard shell instead of
// landing on the bare marketing-page version with no way back. A session
// that's actually gone (not just "hasn't paid yet") goes to /login instead
// of silently showing an empty form.
// ============================================
const RegisterRoute = () => {
  const isLoggedIn = sessionStorage.getItem('studentLoggedIn') === 'true';
  return <Navigate to={isLoggedIn ? '/student/dashboard' : '/login'} replace />;
};

// ============================================
// APP COMPONENT
// ============================================
function App() {
  // Computed once — platform doesn't change during a running session.
  // Always false on the website, so every ternary below that checks this
  // renders exactly the existing desktop component there, unchanged.
  const isNative = Capacitor.isNativePlatform();

  const featureFlags = {
    // Both re-enabled as part of the SEO pass — these are fully-built,
    // content-rich pages (exam pattern/syllabus/schedule, eligibility FAQ)
    // that were sitting behind a flag showing a bare "Coming Soon"
    // placeholder to every visitor and every crawler. They directly cover
    // 2 of the requested SEO pages ("GTST+ Scholarship Exam", eligibility
    // FAQs) and were the only realistic way to deliver that content without
    // duplicating it onto a new page.
    eligibility: true,
    examDetails: true,
    hallticketLogin: false,
    hallticketDownload: false,
    studentLogin: false,
    studentDashboard: true,
    admin: true,
  };

  useEffect(() => {
    const checkSession = () => {
      const isLoggedIn = sessionStorage.getItem('studentLoggedIn');
      const aadhaarNumber = sessionStorage.getItem('aadhaarNumber');
     
      if (isLoggedIn === 'true' && !aadhaarNumber) {
        sessionStorage.removeItem('studentLoggedIn');
        sessionStorage.removeItem('studentName');
        sessionStorage.removeItem('hallTicketNumber');
        sessionStorage.removeItem('registrationId');
        sessionStorage.removeItem('studentMobile');
      }
    };
   
    checkSession();
  }, []);

  // Native-only (no-op on web, see Capacitor.isNativePlatform() below).
  // Two independent things, both gated the same way so neither can affect
  // the website:
  //  1. Registers the appStateChange listener that snapshots the student
  //     session into durable storage on backgrounding (nativeSession.js).
  //  2. Maps the Android hardware back button onto browser history, which
  //     is what every route in this Router already responds to — child ->
  //     previous, details -> parent, form -> previous all fall out of
  //     history.back() for free since React Router pushes an entry per
  //     navigation. At the root of history (canGoBack === false) this
  //     confirms before exiting instead of the OS default of silently
  //     killing the app. Modal -> close first: every mobile modal shares
  //     one MobileModal primitive, which registers its onClose into
  //     modalBackStack.js while open — checked here before touching
  //     history so an open modal is dismissed instead of navigating the
  //     page underneath it.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    initNativeSessionBridge();

    // Content draws under the status bar (matches Android 15+ targetSdk
    // 36's enforced edge-to-edge anyway - this makes it explicit and
    // consistent on older OS versions too); mobile.css's
    // env(safe-area-inset-top/bottom) padding on the header/bottom-nav/
    // page content (see mobile.css, already in place since Phase 3) is
    // what actually keeps content clear of the status/nav bars.
    // Style.Light = dark icons, correct default for the light
    // (--mobile-bg) login/signup screens shown before any dark header
    // exists yet. MobileHeader.jsx switches this to Style.Dark (light
    // icons) while it's mounted, since every screen with a header uses
    // the dark blue gradient.
    StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
    StatusBar.setStyle({ style: Style.Light }).catch(() => {});

    let listenerHandle;
    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (closeTopModalIfAny()) return;
      if (canGoBack) {
        window.history.back();
      } else if (window.confirm('Exit Give Laurels Foundation app?')) {
        CapacitorApp.exitApp();
      }
    }).then((handle) => { listenerHandle = handle; });

    return () => { listenerHandle?.remove(); };
  }, []);

  return (
    <Router>
      <ScrollToTop />
      {!isNative && <ScrollExperience />}
      <Routes>
        {/* ===== HOME ROUTE - Uses Navbar and Home ===== */}
        <Route path="/" element={
          <>
            <Navbar />
            <Home />
            <Footer />
            <ChatBot />
          </>
        } />

        {/* ===== GTST ROUTE ===== */}
        <Route path="/gtst" element={
          <>
            <Navbar />
            <GtstLanding />
            <Footer />
            <ChatBot />
          </>
        } />
       
        {/* ===== OTHER PUBLIC ROUTES ===== */}
        <Route path="/about" element={
          <>
            <Navbar />
            <About />
            <Footer />
            <ChatBot />
          </>
        } />
       
        {/* ===== ELIGIBILITY ROUTE ===== */}
        <Route path="/eligibility" element={featureFlags.eligibility ? (
          <>
            <Navbar />
            <Eligibility />
            <Footer />
            <ChatBot />
          </>
        ) : <ComingSoon />} />
       
        {/* ===== EXAM DETAILS ROUTE ===== */}
        <Route path="/exam-details" element={featureFlags.examDetails ? (
          <>
            <Navbar />
            <ExamDetails />
            <Footer />
            <ChatBot />
          </>
        ) : <ComingSoon />} />
       
        {/* ===== REGISTER ROUTE — redirects into the dashboard or to login,
             see RegisterRoute above ===== */}
        <Route path="/register" element={<RegisterRoute />} />
       
        {/* ===== LOGIN ROUTE =====
             PublicRoute's redirect-if-logged-in behavior is shared as-is;
             only the rendered content differs by platform. ===== */}
        <Route path="/login" element={
          <PublicRoute>
            {isNative ? <MobileLogin /> : (
              <>
                <Navbar />
                <LoginPage />
                <Footer />
                <ChatBot />
              </>
            )}
          </PublicRoute>
        } />

        {/* ===== SIGNUP ROUTE ===== */}
        <Route path="/signup" element={
          <PublicRoute>
            {isNative ? <MobileSignup /> : (
              <>
                <Navbar />
                <SignUpPage />
                <Footer />
                <ChatBot />
              </>
            )}
          </PublicRoute>
        } />
       
        {/* ===== LEGAL PAGES ===== */}
        <Route path="/refund-policy" element={
          <>
            <Navbar />
            <RefundPolicy />
            <Footer />
            <ChatBot />
          </>
        } />
       
        <Route path="/return-policy" element={
          <>
            <Navbar />
            <ReturnPolicy />
            <Footer />
            <ChatBot />
          </>
        } />
       
        <Route path="/privacy-policy" element={
          <>
            <Navbar />
            <PrivacyPolicy />
            <Footer />
            <ChatBot />
          </>
        } />
       
        <Route path="/terms-and-conditions" element={
          <>
            <Navbar />
            <TermsConditions />
            <Footer />
            <ChatBot />
          </>
        } />
       
        <Route path="/contact-us" element={
          <>
            <Navbar />
            <ContactUs />
            <Footer />
            <ChatBot />
          </>
        } />

        {/* ===== STUDY MATERIALS — public, backed by the existing GET
             /api/materials endpoint (no auth) ===== */}
        <Route path="/study-materials" element={
          <>
            <Navbar />
            <StudyMaterials />
            <Footer />
            <ChatBot />
          </>
        } />

        {/* ===== PAYMENT ROUTES - NO NAVBAR =====
             These are the exact paths the backend's Easebuzz-return
             handler redirects to (backend/src/routes/payment.routes.js)
             - fixed regardless of platform, so only the rendered content
             branches on isNative, same pattern as every other route
             here. ===== */}
        {/* Easebuzz payment response handler */}
        <Route path="/payment-response" element={isNative ? <MobilePaymentResponseHandler /> : <PaymentResponseHandler />} />

        {/* ✅ FIXED: Payment success and failure pages */}
        <Route path="/payment-success" element={isNative ? <MobilePaymentSuccess /> : <PaymentSuccess />} />
        <Route path="/payment-failure" element={isNative ? <MobilePaymentFailure /> : <PaymentFailure />} />
       
        {/* ✅ FIXED: Payment callback (if needed) */}
        <Route path="/payment-callback" element={<PaymentCallback />} />

        {/* ===== HALL TICKET ROUTES ===== */}
        <Route path="/hallticket/login" element={featureFlags.hallticketLogin ? <HallTicketLogin /> : <ComingSoon />} />
        <Route path="/hallticket/download" element={featureFlags.hallticketDownload ? <HallTicketDownload /> : <ComingSoon />} />

        {/* ===== EXAM ROUTES ===== */}
        <Route path="/student-login" element={featureFlags.studentLogin ? <StudentLogin /> : <ComingSoon />} />
        <Route path="/exam-dashboard" element={<ExamDashboard />} />

        {/* ===== ✅ FIXED: PROTECTED STUDENT ROUTES =====
             MobileStudentApp manages its own nested <Routes> for
             /student/dashboard/* (see frontend/src/mobile/pages/student/
             MobileStudentApp.jsx) so it needs the wildcard match, same as
             StudentDashboard already gets on the desktop side. ===== */}
        <Route path="/student/dashboard" element={
          featureFlags.studentDashboard ? (
            <ProtectedRoute>
              {isNative ? <MobileStudentApp /> : <StudentDashboard />}
            </ProtectedRoute>
          ) : (
            <ComingSoon />
          )
        } />

        <Route path="/student/dashboard/*" element={
          featureFlags.studentDashboard ? (
            <ProtectedRoute>
              {isNative ? <MobileStudentApp /> : <StudentDashboard />}
            </ProtectedRoute>
          ) : (
            <ComingSoon />
          )
        } />

        {/* ===== ADMIN DASHBOARD ===== */}
        <Route path="/admin/login" element={featureFlags.admin ? <AdminLogin /> : <ComingSoon />} />
        <Route path="/admin/*" element={featureFlags.admin ? <AdminLayout /> : <ComingSoon />}>
          {featureFlags.admin && (
            <>
              <Route index element={<AdminOverview />} />
              <Route path="registrations" element={<AdminRegistrations />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="hall-tickets" element={<AdminHallTickets />} />
              <Route path="materials" element={<AdminMaterials />} />
              <Route path="messages" element={<AdminMessages />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="bdms" element={<AdminBdms />} />
            </>
          )}
        </Route>

        {/* ===== BDM PORTAL =====
             Own auth (glf_bdm_token, separate from both the admin and
             student sessions — see frontend/src/bdm/bdmApi.js), own
             layout/nav, no shared routes with /admin or /student.
             MobileBdmApp handles its own nested routing (and its own
             bdmLoggedIn() guard, mirroring BdmLayout's) so it needs the
             wildcard match instead of the desktop's Outlet-based
             children. */}
        <Route path="/bdm/login" element={isNative ? <MobileBdmLogin /> : <BdmLogin />} />
        {isNative ? (
          <Route path="/bdm/*" element={<MobileBdmApp />} />
        ) : (
          <Route path="/bdm" element={<BdmLayout />}>
            <Route index element={<Navigate to="/bdm/dashboard" replace />} />
            <Route path="dashboard" element={<BdmDashboard />} />
            <Route path="register-student" element={<BdmRegisterStudent />} />
            <Route path="registrations" element={<BdmRegistrations />} />
            <Route path="registration-success" element={<BdmSuccess />} />
          </Route>
        )}

        {/* ===== 404 - CATCH ALL =====
             This is a client-side-only 404 (react-scripts/Vercel's SPA
             fallback serves index.html with a real HTTP 200 for any
             unmatched path - there's no server route table to hook a true
             404 status into without a much bigger infra change). noindex
             is the standard mitigation: it stops this soft-404 content
             from ever being indexed even though Googlebot technically gets
             a 200 when it renders the JS. ===== */}
        <Route path="*" element={
          <>
            <Helmet>
              <title>Page Not Found | Give Laurels Foundation of India</title>
              <meta name="robots" content="noindex, nofollow" />
            </Helmet>
            <Navbar />
            <div style={{
              minHeight: '60vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '40px 20px',
              textAlign: 'center'
            }}>
              <h1 style={{ fontSize: '72px', color: '#1a237e', margin: 0 }}>404</h1>
              <h2 style={{ color: '#333', marginTop: '10px' }}>Page Not Found</h2>
              <p style={{ color: '#666', maxWidth: '400px' }}>
                The page you are looking for might have been removed, had its name changed,
                or is temporarily unavailable.
              </p>
              <a href="/" style={{
                marginTop: '20px',
                padding: '12px 35px',
                background: 'linear-gradient(135deg, #1a237e, #283593)',
                color: 'white',
                textDecoration: 'none',
                borderRadius: '30px',
                fontWeight: '600',
                transition: 'transform 0.3s ease'
              }}
              onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
              onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}>
                Go Home
              </a>
            </div>
            <Footer />
            <ChatBot />
          </>
        } />
      </Routes>
    </Router>
  );
}

export default App;