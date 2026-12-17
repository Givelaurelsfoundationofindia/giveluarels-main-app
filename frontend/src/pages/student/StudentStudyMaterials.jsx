// src/pages/student/StudentStudyMaterials.jsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axiosInstance from '../../services/axiosConfig';

// Bundled official syllabus PDFs
const SYLLABUS_FILES = {
  '6': { classLevel: '6', title: 'Class 6 Official Syllabus', fileUrl: '/6th_class_Syllabus.pdf', color: '#2563eb', bg: '#eff6ff' },
  '7': { classLevel: '7', title: 'Class 7 Official Syllabus', fileUrl: '/7th_class_Syllabus.pdf', color: '#059669', bg: '#ecfdf5' },
  '8': { classLevel: '8', title: 'Class 8 Official Syllabus', fileUrl: '/8th_class_Syllabus.pdf', color: '#d97706', bg: '#fffbeb' },
  '9': { classLevel: '9', title: 'Class 9 Official Syllabus', fileUrl: '/9th_class_Syllabus.pdf', color: '#7c3aed', bg: '#f5f3ff' },
};

const SUBJECT_CONFIG = {
  English: { color: '#4f46e5', bg: '#eef2ff', icon: 'fas fa-book' },
  Science: { color: '#059669', bg: '#ecfdf5', icon: 'fas fa-flask' },
  Mathematics: { color: '#2563eb', bg: '#eff6ff', icon: 'fas fa-calculator' },
  Reasoning: { color: '#7c3aed', bg: '#f5f3ff', icon: 'fas fa-brain' },
  Syllabus: { color: '#d97706', bg: '#fffbeb', icon: 'fas fa-file-alt' },
  Other: { color: '#475569', bg: '#f1f5f9', icon: 'fas fa-file-pdf' },
};

const normalizeClass = (cls) => {
  if (!cls) return '';
  const match = String(cls).match(/\d+/);
  return match ? match[0] : String(cls).trim();
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
};

const StudentStudyMaterials = ({ studentClass }) => {
  const propClass = normalizeClass(studentClass);
  const [currentClass, setCurrentClass] = useState(
    () => propClass || normalizeClass(sessionStorage.getItem('studentClass')) || ''
  );
  const [loadingClass, setLoadingClass] = useState(
    !propClass && !sessionStorage.getItem('studentClass')
  );

  const [selectedSubject, setSelectedSubject] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sync if studentClass updates via prop
  useEffect(() => {
    const norm = normalizeClass(studentClass);
    if (norm) {
      setCurrentClass(norm);
      setLoadingClass(false);
    }
  }, [studentClass]);

  // If class is still unknown, try loading it from registration record
  useEffect(() => {
    if (!currentClass) {
      const regId = sessionStorage.getItem('registrationId');
      const mobile = sessionStorage.getItem('studentMobile');
      if (regId && mobile) {
        axiosInstance
          .get(`/registration/${regId}`, { params: { mobile } })
          .then((res) => {
            const cls = normalizeClass(
              res.data?.data?.studentClass ||
                res.data?.data?.classLevel ||
                res.data?.data?.class
            );
            if (cls) {
              setCurrentClass(cls);
              sessionStorage.setItem('studentClass', cls);
            }
          })
          .catch((err) => {
            console.error('Error fetching student class:', err);
          })
          .finally(() => setLoadingClass(false));
      } else {
        setLoadingClass(false);
      }
    }
  }, [currentClass]);

  // Fetch materials strictly for the student's class
  const fetchMaterials = useCallback(async (cls) => {
    if (!cls) {
      setMaterials([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await axiosInstance.get('/materials', { params: { classLevel: cls } });
      if (res.data && res.data.success) {
        // Enforce strict filter: ONLY the student's class
        const classOnly = (res.data.data || []).filter(
          (m) => String(m.classLevel) === String(cls)
        );
        setMaterials(classOnly);
      } else {
        setMaterials([]);
      }
    } catch (err) {
      console.error('Failed to load study materials:', err);
      setError('Could not load study materials at this time. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentClass) {
      fetchMaterials(currentClass);
    }
  }, [currentClass, fetchMaterials]);

  // Filtered materials by subject and search within this student's class only
  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      // Security check: NEVER allow other classes
      if (currentClass && String(item.classLevel) !== String(currentClass)) {
        return false;
      }
      if (selectedSubject && selectedSubject !== 'All') {
        if ((item.subject || '').toLowerCase() !== selectedSubject.toLowerCase()) {
          return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = (item.title || '').toLowerCase().includes(q);
        const matchSubject = (item.subject || '').toLowerCase().includes(q);
        const matchDesc = (item.description || '').toLowerCase().includes(q);
        if (!matchTitle && !matchSubject && !matchDesc) {
          return false;
        }
      }
      return true;
    });
  }, [materials, currentClass, selectedSubject, searchQuery]);

  const handleDownload = (fileUrl) => {
    if (!fileUrl) return;
    const a = document.createElement('a');
    a.href = fileUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const availableSubjects = useMemo(() => {
    const set = new Set(['All']);
    materials.forEach((m) => {
      if (m.subject) set.add(m.subject);
    });
    return Array.from(set);
  }, [materials]);

  const syllabusItem = currentClass ? SYLLABUS_FILES[currentClass] : null;

  if (loadingClass) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px', color: '#64748b' }}>
        <div style={{ fontSize: '32px', color: '#024fd0', marginBottom: '14px' }}>
          <i className="fas fa-circle-notch fa-spin" />
        </div>
        <p style={{ margin: 0, fontWeight: 600, fontSize: '15px' }}>Loading your class study materials…</p>
      </div>
    );
  }

  if (!currentClass) {
    return (
      <div
        style={{
          maxWidth: '800px',
          margin: '40px auto',
          padding: '40px 24px',
          background: '#ffffff',
          borderRadius: '16px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: '48px', color: '#f59e0b', marginBottom: '16px' }}>
          <i className="fas fa-exclamation-triangle" />
        </div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e293b', marginBottom: '8px' }}>
          Class Information Not Found
        </h3>
        <p style={{ color: '#64748b', fontSize: '14px', maxWidth: '480px', margin: '0 auto 20px' }}>
          We could not determine your registered class. Please complete your registration details or check your profile to access your class-specific study materials.
        </p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1180px', margin: '0 auto', paddingBottom: '40px' }}>
      {/* Top Banner */}
      <div
        className="dashboard-banner-card"
        style={{
          background: 'linear-gradient(90deg, #024fd0 0%, #0c5ce3 55%, #0d63f0 100%)',
          borderRadius: '16px',
          padding: '24px 32px',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px',
          boxShadow: '0 8px 24px rgba(2, 79, 208, 0.22)',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.18)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
              color: '#ffffff',
              flexShrink: 0,
            }}
          >
            <i className="fas fa-book-reader" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
              <h1 style={{ fontSize: '24px', fontWeight: 800, margin: 0, color: '#ffffff' }}>
                Class {currentClass} Study Materials
              </h1>
              <span
                style={{
                  background: 'rgba(255, 255, 255, 0.22)',
                  border: '1px solid rgba(255, 255, 255, 0.35)',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '12px',
                }}
              >
                Class {currentClass} Only
              </span>
            </div>
            <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.9)', fontSize: '14px' }}>
              Official curriculum and study resources specifically curated for your class.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.18)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '999px',
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13.5px',
              fontWeight: 700,
            }}
          >
            <i className="fas fa-file-pdf" style={{ color: '#ffffff' }} />
            <span>{materials.length} Materials for Class {currentClass}</span>
          </div>
          <button
            onClick={() => fetchMaterials(currentClass)}
            title="Refresh materials"
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: '1px solid rgba(255, 255, 255, 0.35)',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '15px',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'; }}
          >
            <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Official Syllabus Section — STRICTLY for the student's class */}
      {syllabusItem && (
        <div
          className="dashboard-content-card"
          style={{
            background: 'white',
            borderRadius: '16px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
            padding: '24px',
            marginBottom: '28px',
            borderLeft: `5px solid ${syllabusItem.color}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '14px',
                  background: syllabusItem.bg,
                  color: syllabusItem.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '26px',
                  flexShrink: 0,
                }}
              >
                <i className="fas fa-file-pdf" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: '#1e293b' }}>
                    {syllabusItem.title}
                  </h3>
                  <span
                    style={{
                      background: syllabusItem.bg,
                      color: syllabusItem.color,
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                    }}
                  >
                    Official Curriculum
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b' }}>
                  Download the comprehensive exam syllabus and question distribution for Class {currentClass}.
                </p>
              </div>
            </div>

            <a
              href={encodeURI(syllabusItem.fileUrl)}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: syllabusItem.color,
                color: '#ffffff',
                padding: '12px 22px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '13.5px',
                textDecoration: 'none',
                boxShadow: `0 4px 12px ${syllabusItem.color}40`,
                transition: 'opacity 0.2s ease',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.9'; }}
              onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
            >
              <i className="fas fa-download" /> Download Class {currentClass} Syllabus PDF
            </a>
          </div>
        </div>
      )}

      {/* Uploaded Study Materials & Notes Section */}
      <div
        className="dashboard-content-card"
        style={{
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
          padding: '28px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '22px',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 4px', color: '#0f172a' }}>
              <i className="fas fa-graduation-cap" style={{ color: '#024fd0', marginRight: '8px' }} />
              Class {currentClass} Study Materials & Notes
            </h3>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b' }}>
              Subject notes, practice question sets, and study guides for Class {currentClass}
            </p>
          </div>

          {/* Search bar */}
          <div style={{ position: 'relative', width: '100%', maxWidth: '300px' }}>
            <i
              className="fas fa-search"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
                fontSize: '13px',
              }}
            />
            <input
              type="text"
              placeholder={`Search Class ${currentClass} materials…`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 34px 9px 34px',
                borderRadius: '10px',
                border: '1.5px solid #e2e8f0',
                fontSize: '13.5px',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => { e.target.style.borderColor = '#024fd0'; }}
              onBlur={(e) => { e.target.style.borderColor = '#e2e8f0'; }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: '14px',
                  padding: '2px',
                }}
              >
                <i className="fas fa-times" />
              </button>
            )}
          </div>
        </div>

        {/* Subject Filter Controls */}
        {availableSubjects.length > 1 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 18px',
              background: '#f8fafc',
              borderRadius: '12px',
              marginBottom: '24px',
              border: '1px solid #e2e8f0',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
              <i className="fas fa-tags" style={{ marginRight: '6px', color: '#024fd0' }} />
              Filter by Subject:
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {availableSubjects.map((sub) => {
                const isSelected = selectedSubject === sub;
                return (
                  <button
                    key={sub}
                    onClick={() => setSelectedSubject(sub)}
                    style={{
                      padding: '5px 14px',
                      borderRadius: '16px',
                      border: isSelected ? '1.5px solid #024fd0' : '1px solid #e2e8f0',
                      background: isSelected ? '#024fd0' : '#ffffff',
                      color: isSelected ? '#ffffff' : '#64748b',
                      fontWeight: isSelected ? 700 : 500,
                      fontSize: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Content list / Loading / Empty State */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
            <div style={{ fontSize: '32px', color: '#024fd0', marginBottom: '14px' }}>
              <i className="fas fa-circle-notch fa-spin" />
            </div>
            <p style={{ margin: 0, fontWeight: 600, fontSize: '15px' }}>
              Loading Class {currentClass} study materials…
            </p>
          </div>
        ) : error ? (
          <div
            style={{
              padding: '24px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '12px',
              textAlign: 'center',
              color: '#991b1b',
            }}
          >
            <i className="fas fa-exclamation-circle" style={{ fontSize: '24px', marginBottom: '8px' }} />
            <p style={{ margin: '0 0 12px', fontWeight: 600 }}>{error}</p>
            <button
              onClick={() => fetchMaterials(currentClass)}
              style={{
                padding: '8px 18px',
                background: '#dc2626',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '50px 20px',
              background: '#f8fafc',
              borderRadius: '14px',
              border: '1px dashed #cbd5e1',
            }}
          >
            <div style={{ fontSize: '42px', color: '#94a3b8', marginBottom: '12px' }}>
              <i className="fas fa-folder-open" />
            </div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#334155', margin: '0 0 6px' }}>
              No Study Materials Available for Class {currentClass}
            </h4>
            <p style={{ fontSize: '13.5px', color: '#64748b', maxWidth: '440px', margin: '0 auto 16px' }}>
              {selectedSubject !== 'All' || searchQuery
                ? `No materials match the selected filters for Class ${currentClass}. Try selecting "All" subjects or clearing your search.`
                : `New study materials and subject notes for Class ${currentClass} will appear here as soon as they are uploaded by administrators.`}
            </p>
            {(selectedSubject !== 'All' || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedSubject('All');
                  setSearchQuery('');
                }}
                style={{
                  padding: '8px 18px',
                  background: '#024fd0',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>
                Showing <strong>{filteredMaterials.length}</strong> {filteredMaterials.length === 1 ? 'material' : 'materials'} for <strong>Class {currentClass}</strong>
                {selectedSubject !== 'All' && ` • Subject: ${selectedSubject}`}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '18px',
              }}
            >
              {filteredMaterials.map((m) => {
                const cfg = SUBJECT_CONFIG[m.subject] || SUBJECT_CONFIG.Other;
                return (
                  <div
                    key={m.id}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '14px',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-3px)';
                      e.currentTarget.style.boxShadow = '0 8px 18px rgba(0,0,0,0.08)';
                      e.currentTarget.style.borderColor = '#cbd5e1';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.04)';
                      e.currentTarget.style.borderColor = '#e2e8f0';
                    }}
                  >
                    <div>
                      {/* Top Badges */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                        <span
                          style={{
                            background: cfg.bg,
                            color: cfg.color,
                            fontSize: '12px',
                            fontWeight: 700,
                            padding: '4px 10px',
                            borderRadius: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <i className={cfg.icon} />
                          {m.subject || 'General'}
                        </span>
                        <span
                          style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            padding: '4px 10px',
                            borderRadius: '8px',
                          }}
                        >
                          Class {m.classLevel}
                        </span>
                      </div>

                      {/* Material Title */}
                      <h4
                        style={{
                          fontSize: '1.05rem',
                          fontWeight: 700,
                          color: '#0f172a',
                          margin: '0 0 8px',
                          lineHeight: 1.35,
                        }}
                      >
                        {m.title}
                      </h4>

                      {/* Description (if provided) */}
                      {m.description && (
                        <p
                          style={{
                            fontSize: '13px',
                            color: '#64748b',
                            margin: '0 0 14px',
                            lineHeight: 1.45,
                          }}
                        >
                          {m.description}
                        </p>
                      )}
                    </div>

                    <div>
                      {/* File Details */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          fontSize: '12px',
                          color: '#94a3b8',
                          padding: '10px 0',
                          borderTop: '1px solid #f1f5f9',
                          marginBottom: '12px',
                        }}
                      >
                        {m.fileSize && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <i className="fas fa-file-pdf" style={{ color: '#ef4444' }} /> {m.fileSize}
                          </span>
                        )}
                        {m.createdAt && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <i className="far fa-calendar-alt" /> {formatDate(m.createdAt)}
                          </span>
                        )}
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => handleDownload(m.fileUrl)}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          background: 'linear-gradient(135deg, #024fd0 0%, #0c5ce3 100%)',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          boxShadow: '0 2px 6px rgba(2, 79, 208, 0.25)',
                          transition: 'opacity 0.2s',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.92'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
                      >
                        <i className="fas fa-download" /> View / Download Material
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentStudyMaterials;
