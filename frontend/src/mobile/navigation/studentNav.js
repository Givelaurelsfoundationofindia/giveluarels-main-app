import React from 'react';
import { FaHome, FaFileAlt, FaIdCard, FaBook } from 'react-icons/fa';

// Matches the student's actual functionality — see StudentDashboard.jsx's
// own tab set ('application', 'payment', 'profile', 'hallticket',
// 'studymaterials'). Payment isn't listed here: it's a status/action
// inside Application, not something a student browses to as a
// destination. Profile isn't here either — it goes behind the header's
// profile icon (secondary, not primary nav) per the Phase 3 plan.
//
// Paths are real routes handled by MobileStudentApp's nested <Routes>
// (Phase 4) - the #hash form used in Phase 3 was a placeholder before
// that routing existed.
export const studentNavItems = (locked = { hallticket: true, studymaterials: true }) => [
  { key: 'home', label: 'Home', icon: <FaHome />, path: '/student/dashboard' },
  { key: 'application', label: 'Application', icon: <FaFileAlt />, path: '/student/dashboard/application' },
  { key: 'hallticket', label: 'Hall Ticket', icon: <FaIdCard />, path: '/student/dashboard/hallticket', locked: Boolean(locked.hallticket) },
  { key: 'materials', label: 'Materials', icon: <FaBook />, path: '/student/dashboard/materials', locked: Boolean(locked.studymaterials) },
];
