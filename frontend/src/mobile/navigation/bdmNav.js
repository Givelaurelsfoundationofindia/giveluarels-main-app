import React from 'react';
import { FaChartBar, FaUserPlus, FaListUl } from 'react-icons/fa';

// Matches the BDM's actual routes exactly (frontend/src/App.js:333-340):
// /bdm/dashboard, /bdm/register-student, /bdm/registrations.
// registration-success is a transient confirmation screen reached after
// completing a registration, not a nav destination — deliberately not a
// bottom-nav item, same reasoning as Payment for students.
export const bdmNavItems = [
  { key: 'dashboard', label: 'Dashboard', icon: <FaChartBar />, path: '/bdm/dashboard' },
  { key: 'register', label: 'Register', icon: <FaUserPlus />, path: '/bdm/register-student' },
  { key: 'registrations', label: 'Registrations', icon: <FaListUl />, path: '/bdm/registrations' },
];
