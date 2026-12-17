import React from 'react';
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { adminLoggedIn, adminLogout } from './adminApi';
import './admin.css';

const AdminLayout = () => {
  const navigate = useNavigate();

  if (!adminLoggedIn()) return <Navigate to="/admin/login" replace />;

  const handleLogout = () => {
    adminLogout();
    navigate('/admin/login');
  };

  return (
    <div className="adm-root">
      <aside className="adm-sidebar">
        <div className="adm-brand">
          <img loading="lazy" src="/images/gtst-logo1.png" alt="GTST+" onError={(e) => (e.target.style.display = 'none')} />
          <div>
            <h1>GLF Admin</h1>
            <span>{localStorage.getItem('glf_admin_name') || 'Administrator'}</span>
          </div>
        </div>
        <nav className="adm-nav">
          <NavLink to="/admin" end><i className="fas fa-chart-pie"></i> Overview</NavLink>
          <NavLink to="/admin/registrations"><i className="fas fa-users"></i> Registrations</NavLink>
          <NavLink to="/admin/payments"><i className="fas fa-indian-rupee-sign"></i> Payments</NavLink>
          <NavLink to="/admin/hall-tickets"><i className="fas fa-ticket"></i> Hall Tickets</NavLink>
          <NavLink to="/admin/bdms"><i className="fas fa-user-tie"></i> BDM Management</NavLink>
          <NavLink to="/admin/materials"><i className="fas fa-book-open"></i> Study Materials</NavLink>
          <NavLink to="/admin/messages"><i className="fas fa-envelope"></i> Messages</NavLink>
          <NavLink to="/admin/settings"><i className="fas fa-gear"></i> Settings</NavLink>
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

export default AdminLayout;
