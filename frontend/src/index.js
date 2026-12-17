// src/index.js
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import './index.css';
import App from './App';
import { hydrateStudentSession } from './utils/nativeSession';

// Native-only, synchronous, no-op on web — restores the student session
// (if any) from durable storage before the app's route guards run. See
// frontend/src/utils/nativeSession.js for why this is needed.
hydrateStudentSession();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </React.StrictMode>
);