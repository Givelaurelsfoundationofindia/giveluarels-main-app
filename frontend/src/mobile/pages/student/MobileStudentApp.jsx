import React, { useEffect, useState } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import axiosInstance from '../../../services/axiosConfig';
import MobileStudentLayout from '../../layouts/MobileStudentLayout';
import MobileDashboardHome from './MobileDashboardHome';
import MobileApplication from './MobileApplication';
import MobileProfile from './MobileProfile';
import MobilePayment from './MobilePayment';
import MobileHallTicket from './MobileHallTicket';
import MobileStudyMaterials from './MobileStudyMaterials';

// Mounted at /student/dashboard/* when native (see App.js). Real URL-based
// sub-routes (not just tab state) so the Android back button work from
// Phase 2 (canGoBack -> history.back()) has real history entries to walk
// back through — bottom-nav destinations replace history (no stacking,
// matching how switching tabs behaves in every native app), nested
// screens (Profile, Payment, registration wizard steps) push a new entry.
//
// Grows across Phase 4 groups: Home ships in Group A; Application/Profile
// in Group B; Payment/Receipt/Hall Ticket in Group C; Study Materials in
// Group D. Each addition is one more <Route> here plus the corresponding
// bottom-nav "locked" flag going false once the screen is real.
export default function MobileStudentApp() {
  const location = useLocation();
  const navigate = useNavigate();
  const sub = location.pathname.replace(/^\/student\/dashboard\/?/, '').split('/')[0];

  // Drives the bottom nav's "locked" indicator only (Hall Ticket/Materials
  // still self-gate their own content regardless) - one lightweight fetch,
  // re-run only when landing back on Home (the natural return point after
  // a payment completes), not on every tab switch.
  const [isPaid, setIsPaid] = useState(false);
  useEffect(() => {
    if (sub !== '') return;
    const registrationId = sessionStorage.getItem('registrationId');
    if (!registrationId) return;
    axiosInstance.get(`/payment/registration/${registrationId}`)
      .then((res) => setIsPaid(res.data.data?.paymentStatus === 'SUCCESS'))
      .catch(() => {});
  }, [sub]);

  const activeKey = sub === '' ? 'home' : sub === 'application' ? 'application' : sub;
  const isRootTab = ['', 'application', 'hallticket', 'materials'].includes(sub);

  const handleNavigate = (item) => {
    const target = item.path.replace('/student/dashboard', '') || '/';
    navigate(target === '/' ? '/student/dashboard' : `/student/dashboard${target}`, { replace: true });
  };

  const titles = {
    home: 'Home',
    application: 'Application',
    hallticket: 'Hall Ticket',
    materials: 'Study Materials',
    profile: 'Profile',
    payment: 'Payment',
    receipt: 'Receipt',
  };

  return (
    <MobileStudentLayout
      title={titles[activeKey] || 'Give Laurels Foundation'}
      showBack={!isRootTab}
      onBack={() => navigate(-1)}
      activeKey={activeKey}
      onNavigate={handleNavigate}
      onProfileClick={() => navigate('/student/dashboard/profile')}
      locked={{ hallticket: !isPaid, studymaterials: !isPaid }}
    >
      <Routes>
        <Route index element={<MobileDashboardHome />} />
        <Route path="application" element={<MobileApplication />} />
        <Route path="profile" element={<MobileProfile />} />
        <Route path="payment" element={<MobilePayment />} />
        <Route path="hallticket" element={<MobileHallTicket />} />
        <Route path="materials" element={<MobileStudyMaterials />} />
      </Routes>
    </MobileStudentLayout>
  );
}
