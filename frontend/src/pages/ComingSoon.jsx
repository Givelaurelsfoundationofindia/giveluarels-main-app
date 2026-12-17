import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

const ComingSoon = () => {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 45%, #334155 100%)'
    }}>
      {/* This placeholder backs several different disabled routes (hall
          ticket login/download, student login) - no single canonical path
          to give it, and it has no real content of its own, so it should
          never be indexed under any of them. */}
      <Helmet>
        <title>Coming Soon | Give Laurels Foundation of India</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div style={{
        maxWidth: '680px',
        width: '100%',
        background: 'rgba(255, 255, 255, 0.96)',
        borderRadius: '28px',
        padding: '42px 32px',
        textAlign: 'center',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.18)',
        border: '1px solid rgba(255, 255, 255, 0.45)'
      }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '84px',
          height: '84px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
          color: '#ffffff',
          fontSize: '2rem',
          marginBottom: '18px'
        }}>
          !
        </div>

        <h1 style={{
          margin: '0 0 12px 0',
          fontSize: 'clamp(2rem, 4vw, 3rem)',
          color: '#0f172a',
          fontWeight: 800,
          lineHeight: 1.1
        }}>
          Coming Soon
        </h1>

        <p style={{
          margin: '0 auto 24px',
          maxWidth: '520px',
          fontSize: '1rem',
          lineHeight: 1.7,
          color: '#475569'
        }}>
          This page is temporarily hidden. It will be activated later when you are ready.
        </p>

        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '12px 26px',
            borderRadius: '999px',
            textDecoration: 'none',
            fontWeight: 700,
            color: '#ffffff',
            background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            boxShadow: '0 10px 24px rgba(37, 99, 235, 0.25)'
          }}
        >
          Go Home
        </Link>
      </div>
    </div>
  );
};

export default ComingSoon;
