import React from 'react';
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { bdmLoggedIn, bdmLogout } from './bdmApi';
import '../admin/admin.css';

// Mirrors frontend/src/admin/AdminLayout.jsx — same sidebar shell/classes,
// scoped to the 3 things a BDM is allowed to do: see their dashboard,
// register a student, and browse their own registrations. No admin nav
// items are rendered here at all — a BDM has no route to Admin pages, and
// every /api/admin/* call would 401 regardless (server-side requireAdmin).
const BdmLayout = () => {
  const navigate = useNavigate();

  if (!bdmLoggedIn()) return <Navigate to="/bdm/login" replace />;

  const handleLogout = () => {
    bdmLogout();
    navigate('/bdm/login');
  };

  return (
    <div className="adm-root">
      <aside className="adm-sidebar">
        <div className="adm-brand">
          <img loading="lazy" src="/images/gtst-logo1.png" alt="GTST+" onError={(e) => (e.target.style.display = 'none')} />
          <div>
            <h1>BDM Portal</h1>
            <span>{localStorage.getItem('glf_bdm_name') || 'BDM'} · {localStorage.getItem('glf_bdm_code') || ''}</span>
          </div>
        </div>
        <nav className="adm-nav">
          <NavLink to="/bdm/dashboard" end><i className="fas fa-chart-pie"></i> Dashboard</NavLink>
          <NavLink to="/bdm/register-student"><i className="fas fa-user-plus"></i> Register Student</NavLink>
          <NavLink to="/bdm/registrations"><i className="fas fa-users"></i> My Registrations</NavLink>
        </nav>
        <button className="adm-logout" onClick={handleLogout}>
          <i className="fas fa-right-from-bracket"></i> Log out
        </button>
      </aside>
      <main className="adm-main">
        <Outlet />
      </main>
    </div>
  );
};

export default BdmLayout;
