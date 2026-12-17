import React, { useState } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { bdmLoggedIn, bdmLogout } from '../../../bdm/bdmApi';
import MobileBdmLayout from '../../layouts/MobileBdmLayout';
import MobileBdmDashboardHome from './MobileBdmDashboardHome';
import MobileBdmRegisterStudent from './MobileBdmRegisterStudent';
import MobileBdmRegistrations from './MobileBdmRegistrations';
import MobileBdmSuccess from './MobileBdmSuccess';
import { MobileConfirmationDialog } from '../../components';

// Mounted at /bdm/* when native (see App.js), mirroring
// MobileStudentApp's structure. Grows across Group E (Dashboard) and
// Group F (Register Student, Registrations, Registration Success).
//
// The desktop BdmLayout.jsx does its own auth guard inline
// (bdmLoggedIn() check -> redirect to /bdm/login) rather than relying on
// a wrapper component - replicated here exactly, since without it a
// native user could land on BDM screens unauthenticated.
export default function MobileBdmApp() {
  const location = useLocation();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);

  if (!bdmLoggedIn()) return <Navigate to="/bdm/login" replace />;

  const sub = location.pathname.replace(/^\/bdm\/?/, '').split('/')[0];
  const activeKey = sub === 'dashboard' || sub === '' ? 'dashboard' : sub === 'register-student' ? 'register' : sub === 'registrations' ? 'registrations' : sub;
  const isRootTab = ['dashboard', '', 'register-student', 'registrations'].includes(sub);

  const handleNavigate = (item) => {
    const target = item.path.replace('/bdm', '');
    navigate(`/bdm${target}`, { replace: true });
  };

  const handleLogout = () => {
    bdmLogout();
    navigate('/bdm/login');
  };

  const titles = {
    dashboard: 'Dashboard',
    'register-student': 'Register Student',
    registrations: 'Registrations',
    'registration-success': 'Registration Complete',
  };

  return (
    <>
      <MobileBdmLayout
        title={titles[sub] || 'BDM Portal'}
        showBack={!isRootTab}
        onBack={() => navigate(-1)}
        activeKey={activeKey}
        onNavigate={handleNavigate}
        onProfileClick={() => setConfirmLogout(true)}
      >
        <Routes>
          <Route index element={<Navigate to="/bdm/dashboard" replace />} />
          <Route path="dashboard" element={<MobileBdmDashboardHome />} />
          <Route path="register-student" element={<MobileBdmRegisterStudent />} />
          <Route path="registrations" element={<MobileBdmRegistrations />} />
          <Route path="registration-success" element={<MobileBdmSuccess />} />
        </Routes>
      </MobileBdmLayout>

      <MobileConfirmationDialog
        open={confirmLogout}
        title={`${localStorage.getItem('glf_bdm_name') || 'BDM'} (${localStorage.getItem('glf_bdm_code') || ''})`}
        message="Logout of the BDM Portal?"
        confirmLabel="Logout"
        danger
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </>
  );
}
