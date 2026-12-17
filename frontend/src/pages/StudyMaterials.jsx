// Public study-materials library. Reuses the existing, already-public
// backend endpoint (GET /api/materials — backend/src/routes/materials.routes.js,
// no auth required) that no page anywhere in the app was actually calling;
// the protected student dashboard has its own separate hardcoded syllabus
// PDF list. This is real, admin-managed data (see admin/pages/AdminMaterials.jsx),
// not placeholder content.
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import Seo from '../components/Seo';
import { breadcrumbSchema } from '../seo/siteConfig';

const CLASSES = ['6', '7', '8', '9'];

const StudyMaterials = () => {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [classFilter, setClassFilter] = useState('');

  useEffect(() => {
    axiosInstance.get('/materials')
      .then((res) => setMaterials(res.data.data || []))
      .catch(() => setError('Study materials could not be loaded right now. Please try again shortly.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (classFilter ? materials.filter((m) => String(m.classLevel) === classFilter) : materials),
    [materials, classFilter]
  );

  const grouped = useMemo(() => {
    const byClass = {};
    for (const m of filtered) {
      const key = m.classLevel || 'Other';
      if (!byClass[key]) byClass[key] = [];
      byClass[key].push(m);
    }
    return Object.entries(byClass).sort(([a], [b]) => String(a).localeCompare(String(b)));
  }, [filtered]);

  return (
    <div style={{ minHeight: '100vh', background: '#fff', paddingTop: '124px' }}>
      <Seo
        title="Free Study Materials — GTST+ Scholarship Exam Preparation"
        description="Download free class 6–9 study materials, syllabus guides and subject notes to prepare for the GTST+ Scholarship Exam, from Give Laurels Foundation of India."
        path="/study-materials"
        jsonLd={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Study Materials', path: '/study-materials' },
        ])}
      />

      <div
        style={{
          background: 'linear-gradient(135deg, #062B54 0%, #0B6B3A 100%)',
          minHeight: '220px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '30px 8%',
          color: '#fff',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)' }}>Study Materials</h1>
        <nav aria-label="breadcrumb">
          <span style={{ fontSize: 'clamp(16px, 2vw, 22px)', fontWeight: 400 }}>
            <Link to="/" style={{ color: '#fff', textDecoration: 'none' }}>Home</Link> / Study Materials
          </span>
        </nav>
      </div>

      <div style={{ maxWidth: '1100px', margin: '50px auto', padding: '0 20px 60px', color: '#444' }}>
        <p style={{ fontSize: '16px', lineHeight: 1.8, marginBottom: '30px' }}>
          Free preparation resources for students appearing in the <Link to="/gtst" style={{ color: '#0B6B3A', fontWeight: 600 }}>GTST+ Scholarship Exam</Link> —
          browse by class below. Check <Link to="/eligibility" style={{ color: '#0B6B3A', fontWeight: 600 }}>eligibility &amp; FAQs</Link> or view the{' '}
          <Link to="/exam-details" style={{ color: '#0B6B3A', fontWeight: 600 }}>exam pattern &amp; syllabus</Link> for full details.
        </p>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '30px' }}>
          <button
            onClick={() => setClassFilter('')}
            style={{
              padding: '8px 18px', borderRadius: '20px', border: '1.5px solid #0B6B3A', cursor: 'pointer',
              background: classFilter === '' ? '#0B6B3A' : '#fff', color: classFilter === '' ? '#fff' : '#0B6B3A', fontWeight: 600,
            }}
          >
            All Classes
          </button>
          {CLASSES.map((c) => (
            <button
              key={c}
              onClick={() => setClassFilter(c)}
              style={{
                padding: '8px 18px', borderRadius: '20px', border: '1.5px solid #0B6B3A', cursor: 'pointer',
                background: classFilter === c ? '#0B6B3A' : '#fff', color: classFilter === c ? '#fff' : '#0B6B3A', fontWeight: 600,
              }}
            >
              Class {c}
            </button>
          ))}
        </div>

        {loading && <p>Loading study materials…</p>}
        {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

        {!loading && !error && grouped.length === 0 && (
          <div style={{ padding: '40px 20px', textAlign: 'center', background: '#f8f9fa', borderRadius: '10px' }}>
            <p style={{ margin: 0 }}>
              No study materials have been published yet — check back soon, or see the{' '}
              <Link to="/exam-details" style={{ color: '#0B6B3A', fontWeight: 600 }}>syllabus overview</Link> in the meantime.
            </p>
          </div>
        )}

        {grouped.map(([classLevel, items]) => (
          <section key={classLevel} style={{ marginBottom: '40px' }}>
            <h2 style={{ color: '#062B54', fontSize: 'clamp(20px, 2.5vw, 26px)', marginBottom: '16px' }}>
              Class {classLevel}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '18px' }}>
              {items.map((m) => (
                <div key={m.id} style={{ border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '18px' }}>
                  <h3 style={{ color: '#E91E63', fontSize: '16px', margin: '0 0 6px' }}>{m.title}</h3>
                  <p style={{ fontSize: '13px', color: '#888', margin: '0 0 10px' }}>{m.subject}{m.fileSize ? ` · ${m.fileSize}` : ''}</p>
                  {m.description && <p style={{ fontSize: '14px', margin: '0 0 14px' }}>{m.description}</p>}
                  <a
                    href={m.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#0B6B3A', fontWeight: 600, textDecoration: 'none' }}
                  >
                    📥 Download
                  </a>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

export default StudyMaterials;
