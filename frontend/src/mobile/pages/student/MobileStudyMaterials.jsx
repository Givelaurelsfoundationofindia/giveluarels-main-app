import React, { useEffect, useState } from 'react';
import axiosInstance from '../../../services/axiosConfig';
import { devError } from '../../../utils/logger';
import { MobileCard, MobileLoader, MobileEmptyState } from '../../components';

// The live desktop StudentStudyMaterials.jsx (frontend/src/pages/student/
// StudentStudyMaterials.jsx) shows a hardcoded, NOT class-filtered list of
// 4 bundled syllabus PDFs - it doesn't call the backend's /api/materials
// endpoint at all, even though that endpoint is real, already supports
// ?classLevel= filtering, and is already backed by a real study_materials
// table the admin portal manages (AdminMaterials.jsx). Since this phase's
// instructions are explicit that a student should only see materials for
// their own class, and the backend already supports exactly that with no
// invention required, this screen keeps the same 4 syllabus quick-links
// (real, currently-live content - not removed) AND adds a class-filtered
// section pulling from the real /api/materials?classLevel= endpoint for
// whatever the admin has actually uploaded there.
const SYLLABUS_FILES = [
  { classLevel: '6', fileUrl: '/6th_class_Syllabus.pdf' },
  { classLevel: '7', fileUrl: '/7th_class_Syllabus.pdf' },
  { classLevel: '8', fileUrl: '/8th_class_Syllabus.pdf' },
  { classLevel: '9', fileUrl: '/9th_class_Syllabus.pdf' },
];

// Capacitor's Android WebView never overrides WebChromeClient.onCreateWindow
// (see node_modules/@capacitor/android BridgeWebChromeClient.java), so
// window.open() is a silent no-op there - multi-window isn't supported.
// A real, DOM-appended <a target="_blank"> click still works (same code
// path the syllabus quick-links above already rely on): Android's WebView
// falls back to treating it as a normal top-level navigation, which
// Capacitor's bridge then hands to the external browser/PDF viewer since
// Supabase storage URLs aren't the app's own origin.
function openExternal(url) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export default function MobileStudyMaterials() {
  const [studentClass, setStudentClass] = useState(sessionStorage.getItem('studentClass') || '');
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const registrationId = sessionStorage.getItem('registrationId');
    const mobile = sessionStorage.getItem('studentMobile');

    const loadClassAndMaterials = async () => {
      let cls = studentClass;
      try {
        if (!cls && registrationId && mobile) {
          const regRes = await axiosInstance.get(`/registration/${registrationId}`, { params: { mobile } });
          cls = regRes.data.data?.studentClass || '';
          setStudentClass(cls);
        }
        const res = await axiosInstance.get('/materials', { params: cls ? { classLevel: cls } : {} });
        if (res.data.success) setMaterials(res.data.data || []);
      } catch (err) {
        devError('Study materials load error:', err);
      } finally {
        setLoading(false);
      }
    };
    loadClassAndMaterials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <MobileCard title="Syllabus">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {SYLLABUS_FILES.map((f) => (
            <a
              key={f.classLevel}
              href={encodeURI(f.fileUrl)}
              target="_blank"
              rel="noreferrer"
              className="mobile-card"
              style={{ border: 'none', textAlign: 'center', textDecoration: 'none', color: 'var(--mobile-text)' }}
            >
              <div style={{ fontSize: 22, marginBottom: 6 }} aria-hidden="true">📄</div>
              <p className="mobile-text-caption" style={{ fontWeight: 600 }}>Class {f.classLevel} Syllabus</p>
            </a>
          ))}
        </div>
      </MobileCard>

      <p className="mobile-text-section-title" style={{ margin: '20px 0 12px' }}>
        {studentClass ? `Class ${studentClass} Materials` : 'Materials'}
      </p>

      {loading ? (
        <MobileLoader label="Loading materials…" />
      ) : materials.length === 0 ? (
        <MobileEmptyState icon="📚" title="No materials yet" message="Study materials for your class will appear here once they're uploaded." />
      ) : (
        materials.map((m) => (
          <button
            key={m.id}
            type="button"
            className="mobile-doc-card"
            style={{ width: '100%', border: '1px solid var(--mobile-border)', cursor: 'pointer', textAlign: 'left' }}
            onClick={() => openExternal(m.fileUrl)}
          >
            <div className="mobile-doc-thumb" aria-hidden="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📄</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="mobile-text-body" style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.title}</p>
              <p className="mobile-text-caption">{m.subject || 'Study Material'}</p>
            </div>
          </button>
        ))
      )}
    </div>
  );
}
