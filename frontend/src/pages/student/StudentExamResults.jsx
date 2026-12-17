import React, { useEffect, useState, useMemo } from 'react';
import axiosInstance from '../../services/axiosConfig';

export default function StudentExamResults({ student = {}, registrationId = '', aadhaarNumber = '' }) {
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Interactive Filters
  const [subjectFilter, setSubjectFilter] = useState('all'); // 'all', 'english', 'science', 'maths', 'reasoning'
  const [statusFilter, setStatusFilter] = useState('all');   // 'all', 'incorrect', 'correct', 'unattempted'
  const [inputAadhaar, setInputAadhaar] = useState('');
  const [manualOverrideAadhaar, setManualOverrideAadhaar] = useState('');
  const [manualOverrideId, setManualOverrideId] = useState('');

  // Extract Aadhaar Number cleanly from props, student profile, or storage
  const resolvedAadhaar = useMemo(() => {
    if (aadhaarNumber && String(aadhaarNumber).trim()) {
      return String(aadhaarNumber).replace(/\D/g, '');
    }
    const fromStudent = student?.aadhaar_number || student?.aadhaarNumber || student?.aadhaar;
    if (fromStudent && String(fromStudent).trim()) {
      return String(fromStudent).replace(/\D/g, '');
    }
    if (typeof window !== 'undefined') {
      const urlParam = new URLSearchParams(window.location.search).get('aadhaar') || 
                       new URLSearchParams(window.location.search).get('aadhaarNumber');
      if (urlParam && urlParam.trim()) return urlParam.replace(/\D/g, '');
      const stored = sessionStorage.getItem('aadhaarNumber') || sessionStorage.getItem('studentAadhaar') || localStorage.getItem('aadhaarNumber');
      if (stored && stored.trim()) return stored.replace(/\D/g, '');
      try {
        const user = JSON.parse(sessionStorage.getItem('user') || localStorage.getItem('user') || '{}');
        const userAadhaar = user?.aadhaar_number || user?.aadhaarNumber || user?.aadhaar;
        if (userAadhaar && String(userAadhaar).trim()) return String(userAadhaar).replace(/\D/g, '');
      } catch (_) {}
    }
    return '';
  }, [aadhaarNumber, student?.aadhaar_number, student?.aadhaarNumber, student?.aadhaar]);

  // Extract student ID cleanly from primitive props or storage without re-render loops
  const resolvedStudentId = useMemo(() => {
    if (registrationId && String(registrationId).trim()) {
      return String(registrationId).trim().toUpperCase();
    }
    const fromStudent = student?.registrationId || student?.registration_id || student?.registrationNo;
    if (fromStudent && String(fromStudent).trim()) {
      return String(fromStudent).trim().toUpperCase();
    }
    if (typeof window !== 'undefined') {
      const urlParam = new URLSearchParams(window.location.search).get('registrationId') || 
                       new URLSearchParams(window.location.search).get('regId');
      if (urlParam && urlParam.trim()) return urlParam.trim().toUpperCase();
      const stored = sessionStorage.getItem('registrationId') || localStorage.getItem('registrationId');
      if (stored && stored.trim()) return stored.trim().toUpperCase();
      try {
        const user = JSON.parse(sessionStorage.getItem('user') || localStorage.getItem('user') || '{}');
        const userReg = user?.registrationId || user?.registration_id;
        if (userReg && String(userReg).trim()) return String(userReg).trim().toUpperCase();
      } catch (_) {}
    }
    return '';
  }, [registrationId, student?.registrationId, student?.registration_id, student?.registrationNo]);

  const activeAadhaar = manualOverrideAadhaar || resolvedAadhaar || '';
  const activeRegId = manualOverrideId || resolvedStudentId || '';

  // Fetch results based on Aadhaar Card Number
  useEffect(() => {
    let isCancelled = false;

    const fetchResult = async () => {
      // If no identifier available yet, stop loading and wait for user to enter Aadhaar
      if (!activeAadhaar && !activeRegId) {
        setLoading(false);
        setPayload(null);
        return;
      }

      setLoading(true);
      setError('');
      try {
        let res = null;
        setError(null);
        const queryTarget = activeAadhaar || activeRegId;

        try {
          res = await axiosInstance.get('/student/exam-results', {
            params: {
              ...(activeAadhaar ? { aadhaarNumber: activeAadhaar } : { registrationId: activeRegId }),
              examType: 'mock2'
            }
          });
        } catch (apiErr) {
          // Fallback to direct lookup endpoint with target
          if (queryTarget) {
            res = await axiosInstance.get(`/student/exam-result/${queryTarget}`, {
              params: { examType: 'mock2' }
            });
          } else {
            throw apiErr;
          }
        }

        if (!isCancelled && res?.data?.data) {
          setPayload(res.data.data);
          setError(null);
        }
      } catch (err) {
        if (!isCancelled) {
          const queryTarget = activeAadhaar || activeRegId;
          if (queryTarget) {
            try {
              const directRes = await axiosInstance.get(`/student/exam-result/${queryTarget}`, {
                params: { examType: 'mock2' }
              });
              if (!isCancelled && directRes?.data?.data) {
                setPayload(directRes.data.data);
                setError(null);
                return;
              }
            } catch (_) {}
          }
          const rawMsg = err.response?.data?.message;
          setError(rawMsg && rawMsg !== 'Internal server error' 
            ? rawMsg 
            : `No GTST+ Mock-2 exam result found for Aadhaar: ${activeAadhaar || activeRegId}. Please verify your 12-digit Aadhaar Card number.`);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchResult();

    return () => {
      isCancelled = true;
    };
  }, [activeAadhaar, activeRegId]);

  const handleAadhaarSearch = (e) => {
    e.preventDefault();
    const cleanDigits = inputAadhaar.replace(/\D/g, '');
    if (cleanDigits.length !== 12) {
      setError('Please enter a valid 12-digit Aadhaar Card number.');
      return;
    }
    setError(null);
    setManualOverrideAadhaar(cleanDigits);
  };

  const handleRefresh = () => {
    const queryTarget = activeAadhaar || activeRegId;
    if (!queryTarget) return;

    setLoading(true);
    setError(null);
    axiosInstance.get('/student/exam-results', {
      params: {
        ...(activeAadhaar ? { aadhaarNumber: activeAadhaar } : { registrationId: activeRegId }),
        examType: 'mock2'
      }
    }).then((res) => {
      setPayload(res.data?.data || null);
      setError(null);
    }).catch(() => {
      axiosInstance.get(`/student/exam-result/${queryTarget}`, {
        params: { examType: 'mock2' }
      })
        .then((res) => {
          setPayload(res.data?.data || null);
          setError(null);
        })
        .catch((e) => {
          const rawMsg = e.response?.data?.message;
          setError(rawMsg && rawMsg !== 'Internal server error' ? rawMsg : 'Unable to refresh results. Please try again.');
        });
    }).finally(() => setLoading(false));
  };

  const printResult = () => window.print();

  const status = payload?.status;
  const result = payload?.result;
  const studentInfo = payload?.student || {};
  const examInfo = payload?.exam || {};
  const sessionInfo = payload?.session || {};

  // Extract authoritatively computed values
  const studentName = result?.studentName || studentInfo?.fullName || student?.fullName || student?.name || 'Student Candidate';
  const regId = result?.registrationId || studentInfo?.registrationId || activeRegId || 'Candidate';
  const studentClass = result?.studentClass || studentInfo?.studentClass || student?.classLevel || 'Class 7';
  const examName = result?.examName || examInfo?.examName || 'GTST+ MOCK-2 EXAM';
  const displayAadhaar = result?.aadhaarNumber || studentInfo?.aadhaarNumber || activeAadhaar || '';
  const formattedDisplayAadhaar = displayAadhaar ? displayAadhaar.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3') : '';
  const examDate = result?.examDate || sessionInfo?.submittedAt || sessionInfo?.startedAt || 'Nov 15, 2026';

  const totalScore = typeof result?.totalScore === 'number' ? result.totalScore : (result?.score ?? 0);
  const maxScore = result?.maxScore ?? 60;
  const percentage = result?.percentage ?? (maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0);

  const correctCount = typeof result?.correctCount === 'number' ? result.correctCount : 0;
  const incorrectCount = typeof result?.incorrectCount === 'number' ? result.incorrectCount : 0;
  const unattemptedCount = typeof result?.unattemptedCount === 'number' 
    ? result.unattemptedCount 
    : (typeof result?.unansweredCount === 'number' ? result.unansweredCount : 0);
  const attemptedCount = typeof result?.attemptedCount === 'number'
    ? result.attemptedCount
    : (typeof result?.answeredCount === 'number' ? result.answeredCount : (correctCount + incorrectCount));

  const timeTaken = result?.timeTaken || result?.durationFormatted || sessionInfo?.timeTaken || sessionInfo?.durationFormatted || '—';
  const startedAt = result?.startedAt || sessionInfo?.startedAt;
  const submittedAt = result?.submittedAt || sessionInfo?.submittedAt || examDate;
  const totalViolations = typeof result?.totalViolations === 'number'
    ? result.totalViolations
    : (Array.isArray(result?.violations) ? result.violations.length : (typeof result?.violationsCount === 'number' ? result.violationsCount : 0));
  const violationsList = Array.isArray(result?.violations) ? result.violations : [];
  const violationBreakdown = Array.isArray(result?.violationBreakdown) ? result.violationBreakdown : [];
  const proctoringStatus = result?.proctoringStatus || (totalViolations > 0 ? 'FLAGGED' : 'CLEAN');

  const questionsList = useMemo(() => {
    return Array.isArray(result?.questionResponses) ? result.questionResponses : [];
  }, [result?.questionResponses]);

  const subjectsTable = useMemo(() => {
    if (Array.isArray(result?.subjectResults) && result.subjectResults.length > 0) {
      return result.subjectResults;
    }
    if (Array.isArray(result?.sections) && result.sections.length > 0) {
      return result.sections.map((s) => ({
        subjectId: s.key,
        subjectName: s.name,
        marksObtained: s.scoredMarks,
        maxMarks: s.maxMarks,
        correct: s.correctCount,
        incorrect: s.incorrectCount,
        unattempted: s.unattemptedCount,
        attempted: s.questionsAttempted,
        percentage: s.percentage,
        grade: s.grade
      }));
    }
    return [];
  }, [result?.subjectResults, result?.sections]);

  // Filter questions based on student selections
  const filteredQuestions = useMemo(() => {
    return questionsList.filter((q) => {
      // Filter by subject
      if (subjectFilter !== 'all') {
        const qSub = (q.subjectKey || '').toLowerCase();
        if (qSub !== subjectFilter.toLowerCase()) return false;
      }
      // Filter by status
      if (statusFilter === 'correct') {
        if (!q.isCorrect) return false;
      } else if (statusFilter === 'incorrect') {
        if (!q.isAttempted || q.isCorrect) return false;
      } else if (statusFilter === 'unattempted') {
        if (q.isAttempted) return false;
      }
      return true;
    });
  }, [questionsList, subjectFilter, statusFilter]);

  return (
    <main style={{ maxWidth: 1140, margin: '0 auto', padding: '0 16px 40px', color: '#0f172a', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Header Banner */}
      <header style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #2563eb 100%)',
        color: '#ffffff',
        borderRadius: 18,
        padding: '24px 28px',
        marginBottom: 20,
        boxShadow: '0 10px 25px -5px rgba(30, 58, 138, 0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.14)', padding: '4px 12px', borderRadius: 999, fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 10 }}>
            <span>🏛️</span> GIVE LAURELS FOUNDATION · GTST+ MOCK-2 PORTAL
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 6px', letterSpacing: -0.5 }}>GTST+ Mock-2 Official Exam Result & Scorecard</h1>
          <div style={{ fontSize: 13.5, opacity: 0.9, color: '#e0e7ff' }}>Authoritative Evaluation for 15 November 2026 Examination · Retrieved Based on Aadhaar Card</div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleRefresh}
            style={{
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.12)',
              color: '#ffffff',
              padding: '10px 16px',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            ↻ Refresh Result
          </button>
          {result && (
            <button
              type="button"
              onClick={printResult}
              style={{
                border: 0,
                borderRadius: 10,
                background: '#ffffff',
                color: '#1e40af',
                padding: '10px 18px',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              🖨️ Print / Save PDF
            </button>
          )}
        </div>
      </header>

      {/* Aadhaar Card Dedicated Retrieval Box for Mock-2 */}
      <section style={{
        background: '#ffffff',
        borderRadius: 16,
        padding: '18px 22px',
        marginBottom: 20,
        border: '1.5px solid #3b82f6',
        boxShadow: '0 4px 14px rgba(37, 99, 235, 0.08)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg, #1d4ed8, #2563eb)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, boxShadow: '0 3px 8px rgba(37, 99, 235, 0.25)' }}>
              🪪
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                AADHAAR CARD RETRIEVAL · GTST+ MOCK-2 ONLY
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                Retrieve GTST+ Mock-2 Exam Result via Aadhaar Card
              </div>
            </div>
          </div>

          {(formattedDisplayAadhaar || activeAadhaar) && (
            <span style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: 12.5, fontWeight: 700, padding: '5px 12px', borderRadius: 8, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span>✓</span> Verified Aadhaar: <strong>{formattedDisplayAadhaar || activeAadhaar.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3')}</strong>
            </span>
          )}
        </div>

        <p style={{ margin: '0 0 12px', fontSize: 13.5, color: '#475569', lineHeight: 1.5 }}>
          Enter the student's <strong>12-digit Aadhaar Card number</strong> to retrieve the authoritative GTST+ Mock-2 exam result, scorecard, state rank, subject breakdown, and question mistake review.
        </p>

        <form onSubmit={handleAadhaarSearch} style={{ display: 'flex', gap: 10, maxWidth: 540, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 280px' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 16, color: '#64748b' }}>
              🪪
            </span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={14}
              placeholder="Enter 12-digit Aadhaar (e.g. 8166 1326 2715)"
              value={inputAadhaar}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
                const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
                setInputAadhaar(formatted);
              }}
              style={{
                width: '100%',
                padding: '11px 12px 11px 38px',
                border: '1.5px solid #cbd5e1',
                borderRadius: 9,
                fontSize: 14,
                fontWeight: 600,
                letterSpacing: 1,
                boxSizing: 'border-box',
                outline: 'none',
              }}
              onFocus={(e) => e.target.style.borderColor = '#2563eb'}
              onBlur={(e) => e.target.style.borderColor = '#cbd5e1'}
            />
          </div>

          <button
            type="submit"
            style={{
              padding: '11px 22px',
              borderRadius: 9,
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              fontWeight: 700,
              fontSize: 13.5,
              cursor: 'pointer',
              boxShadow: '0 3px 10px rgba(37, 99, 235, 0.25)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span>Retrieve Mock-2 Result</span>
            <span>→</span>
          </button>
        </form>
      </section>

      {/* Loading State */}
      {loading ? (
        <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '60px 20px', textAlign: 'center', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>⏳</div>
          <h2 style={{ fontSize: 20, fontWeight: 750, color: '#1e293b', margin: '0 0 8px' }}>Retrieving Authoritative Mock-2 Records…</h2>
          <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>Connecting to the examination database using your Aadhaar Card to fetch your detailed Mock-2 scorecard and answers.</p>
        </section>
      ) : error ? (
        <section style={{ background: '#ffffff', border: '1px solid #fecaca', borderRadius: 16, padding: '40px 24px', textAlign: 'center', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
          <h2 style={{ fontSize: 20, fontWeight: 750, color: '#dc2626', margin: '0 0 8px' }}>Unable to Retrieve Mock-2 Exam Result</h2>
          <p style={{ color: '#64748b', fontSize: 14, maxWidth: 500, margin: '0 auto 18px' }}>{error}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
            <button
              type="button"
              onClick={handleRefresh}
              style={{ border: 0, borderRadius: 8, background: '#2563eb', color: '#fff', padding: '10px 20px', fontWeight: 600, cursor: 'pointer' }}
            >
              Try Again
            </button>
          </div>
          <form onSubmit={handleAadhaarSearch} style={{ display: 'flex', justifyContent: 'center', gap: 8, maxWidth: 440, margin: '0 auto' }}>
            <input
              type="text"
              inputMode="numeric"
              maxLength={14}
              placeholder="Enter 12-digit Aadhaar Number (e.g. 8166 1326 2715)"
              value={inputAadhaar}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
                const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
                setInputAadhaar(formatted);
              }}
              style={{ flex: 1, padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: 8, fontSize: 13.5, letterSpacing: 0.8 }}
            />
            <button
              type="submit"
              style={{ border: 0, background: '#0f172a', color: '#fff', padding: '10px 18px', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            >
              Search
            </button>
          </form>
        </section>
      ) : status === 'PUBLISHED' && result ? (
        <div className="gtst-result-print">
          {/* Student Profile & Total Score Card */}
          <section style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 16,
            padding: '24px 28px',
            marginBottom: 20,
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
              <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: 1.2 }}>
                  OFFICIAL CANDIDATE SCORECARD
                </span>
                <h2 style={{ margin: '6px 0 10px', fontSize: 24, fontWeight: 800, color: '#0f172a' }}>
                  {examName}
                </h2>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px 16px', fontSize: 13.5, color: '#334155' }}>
                  <div>
                    <span style={{ color: '#64748b' }}>Student Name: </span>
                    <strong style={{ color: '#0f172a' }}>{studentName}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>Aadhaar Card: </span>
                    <strong style={{ color: '#0f172a', letterSpacing: 0.5 }}>
                      🪪 {formattedDisplayAadhaar || (activeAadhaar ? activeAadhaar.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3') : 'Verified')}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>Registration ID: </span>
                    <strong style={{ color: '#0f172a', fontFamily: 'monospace', letterSpacing: 0.5 }}>{regId}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>Class Level: </span>
                    <strong style={{ color: '#0f172a' }}>{studentClass}</strong>
                  </div>
                  {examDate && (
                    <div>
                      <span style={{ color: '#64748b' }}>Submitted Date: </span>
                      <strong style={{ color: '#0f172a' }}>{examDate}</strong>
                    </div>
                  )}
                </div>

                {/* State Rank and Distinction Badges */}
                <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                  {result.stateRank && (
                    <span style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
                      🏆 State Rank: #{result.stateRank}
                    </span>
                  )}
                  {result.percentile && (
                    <span style={{ background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe', padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
                      📊 Percentile: {result.percentile}%
                    </span>
                  )}
                  {result.qualificationStatus && (
                    <span style={{ background: '#faf5ff', color: '#6b21a8', border: '1px solid #e9d5ff', padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
                      🎖️ {result.qualificationStatus}
                    </span>
                  )}
                </div>
              </div>

              {/* Total Score Display Badge */}
              <div style={{
                textAlign: 'center',
                borderRadius: 16,
                background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                border: '1px solid #bfdbfe',
                padding: '20px 32px',
                minWidth: 180,
                flexShrink: 0
              }}>
                <div style={{ color: '#1d4ed8', fontSize: 12, fontWeight: 800, letterSpacing: 1 }}>TOTAL SCORE</div>
                <div style={{ fontSize: 40, color: '#1e3a8a', fontWeight: 900, lineHeight: 1.1, margin: '6px 0 4px' }}>
                  {totalScore}
                  <span style={{ fontSize: 20, color: '#64748b', fontWeight: 600 }}> / {maxScore}</span>
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#2563eb' }}>
                  {percentage}%
                </div>
              </div>
            </div>
          </section>

          {/* 4 Performance Metric Cards: Correct, Incorrect, Unattempted, Attempted */}
          <section style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 16,
            marginBottom: 24
          }}>
            {/* Card 1: Correct answers */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #bbf7d0',
              borderRadius: 14,
              padding: '18px 20px',
              boxShadow: '0 2px 6px rgba(34, 197, 94, 0.06)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#166534' }}>Correct answers</span>
                <span style={{ background: '#dcfce7', color: '#15803d', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800 }}>✓</span>
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#15803d', lineHeight: 1 }}>
                {correctCount}
              </div>
              <div style={{ fontSize: 11.5, color: '#16a34a', marginTop: 6, fontWeight: 600 }}>
                +1 Mark per question
              </div>
            </div>

            {/* Card 2: Incorrect answers */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #fecaca',
              borderRadius: 14,
              padding: '18px 20px',
              boxShadow: '0 2px 6px rgba(239, 68, 68, 0.06)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#991b1b' }}>Incorrect answers</span>
                <span style={{ background: '#fee2e2', color: '#b91c1c', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800 }}>✗</span>
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#b91c1c', lineHeight: 1 }}>
                {incorrectCount}
              </div>
              <div style={{ fontSize: 11.5, color: '#dc2626', marginTop: 6, fontWeight: 600 }}>
                Mistakes to review below
              </div>
            </div>

            {/* Card 3: Unattempted answers */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #fde68a',
              borderRadius: 14,
              padding: '18px 20px',
              boxShadow: '0 2px 6px rgba(245, 158, 11, 0.06)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#92400e' }}>Unattempted answers</span>
                <span style={{ background: '#fef3c7', color: '#b45309', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800 }}>○</span>
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#b45309', lineHeight: 1 }}>
                {unattemptedCount}
              </div>
              <div style={{ fontSize: 11.5, color: '#d97706', marginTop: 6, fontWeight: 600 }}>
                Skipped / not answered
              </div>
            </div>

            {/* Card 4: Attempted answers */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #bfdbfe',
              borderRadius: 14,
              padding: '18px 20px',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.06)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#1e40af' }}>Attempted answers</span>
                <span style={{ background: '#dbeafe', color: '#1d4ed8', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800 }}>📝</span>
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#1d4ed8', lineHeight: 1 }}>
                {attemptedCount}
              </div>
              <div style={{ fontSize: 11.5, color: '#2563eb', marginTop: 6, fontWeight: 600 }}>
                Total questions answered
              </div>
            </div>

            {/* Card 5: Time Taken / Exam Duration */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #c7d2fe',
              borderRadius: 14,
              padding: '18px 20px',
              boxShadow: '0 2px 6px rgba(99, 102, 241, 0.06)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#3730a3' }}>Time Taken</span>
                <span style={{ background: '#e0e7ff', color: '#4338ca', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800 }}>⏱️</span>
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, color: '#3730a3', lineHeight: 1 }}>
                {timeTaken}
              </div>
              <div style={{ fontSize: 11.5, color: '#4f46e5', marginTop: 6, fontWeight: 600 }}>
                Exam Duration / 60 Mins
              </div>
            </div>

            {/* Card 6: Proctoring Violations */}
            <div style={{
              background: '#ffffff',
              border: totalViolations > 0 ? '1px solid #fecaca' : '1px solid #bbf7d0',
              borderRadius: 14,
              padding: '18px 20px',
              boxShadow: totalViolations > 0 ? '0 2px 6px rgba(239, 68, 68, 0.06)' : '0 2px 6px rgba(34, 197, 94, 0.06)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: totalViolations > 0 ? '#991b1b' : '#166534' }}>Proctoring Alerts</span>
                <span style={{
                  background: totalViolations > 0 ? '#fee2e2' : '#dcfce7',
                  color: totalViolations > 0 ? '#b91c1c' : '#15803d',
                  borderRadius: '50%',
                  width: 24,
                  height: 24,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 13,
                  fontWeight: 800
                }}>
                  {totalViolations > 0 ? '⚠️' : '🛡️'}
                </span>
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, color: totalViolations > 0 ? '#b91c1c' : '#15803d', lineHeight: 1 }}>
                {totalViolations > 0 ? `${totalViolations} Alert${totalViolations > 1 ? 's' : ''}` : '0 Clean'}
              </div>
              <div style={{ fontSize: 11.5, color: totalViolations > 0 ? '#dc2626' : '#16a34a', marginTop: 6, fontWeight: 600 }}>
                {totalViolations > 0 ? 'Violations flagged during exam' : 'Clean proctoring record'}
              </div>
            </div>
          </section>

          {/* Subject-wise Performance Table */}
          <section style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 16,
            padding: '24px 28px',
            marginBottom: 28,
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                  📊 Subject-Wise Performance
                </h3>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 13 }}>
                  Breakdown across the 4 core GTST examination subjects
                </p>
              </div>
            </div>

            {subjectsTable.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', color: '#475569', textAlign: 'left', borderBottom: '2px solid #e2e8f0' }}>
                      <th style={{ padding: '12px 14px', fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>Subject</th>
                      <th style={{ padding: '12px 14px', fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>Marks Scored</th>
                      <th style={{ padding: '12px 14px', fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>Attempted</th>
                      <th style={{ padding: '12px 14px', fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: '#15803d' }}>Correct</th>
                      <th style={{ padding: '12px 14px', fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: '#b91c1c' }}>Incorrect</th>
                      <th style={{ padding: '12px 14px', fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: '#b45309' }}>Unattempted</th>
                      <th style={{ padding: '12px 14px', fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjectsTable.map((sub, idx) => (
                      <tr key={sub.subjectId || idx} style={{ borderBottom: '1px solid #f1f5f9', background: idx % 2 === 0 ? '#ffffff' : '#fcfcfd' }}>
                        <td style={{ padding: '14px 14px', fontWeight: 750, color: '#1e293b' }}>{sub.subjectName}</td>
                        <td style={{ padding: '14px 14px', fontWeight: 800, color: '#2563eb' }}>{sub.marksObtained} <span style={{ color: '#94a3b8', fontWeight: 500 }}>/ {sub.maxMarks}</span></td>
                        <td style={{ padding: '14px 14px', color: '#334155' }}>{sub.attempted ?? (sub.correct + sub.incorrect)}</td>
                        <td style={{ padding: '14px 14px', fontWeight: 750, color: '#15803d' }}>{sub.correct}</td>
                        <td style={{ padding: '14px 14px', fontWeight: 750, color: '#b91c1c' }}>{sub.incorrect}</td>
                        <td style={{ padding: '14px 14px', fontWeight: 750, color: '#b45309' }}>{sub.unattempted}</td>
                        <td style={{ padding: '14px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, height: 6, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden', minWidth: 60 }}>
                              <div style={{
                                width: `${Math.min(100, sub.percentage)}%`,
                                height: '100%',
                                background: sub.percentage >= 75 ? '#22c55e' : sub.percentage >= 50 ? '#3b82f6' : '#f59e0b',
                                borderRadius: 999
                              }} />
                            </div>
                            <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>{sub.percentage}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: '#64748b', fontSize: 13.5 }}>Subject-wise marks are being processed from your submission.</p>
            )}
          </section>

          {/* ========================================================================= */}
          {/* EXAM DURATION & PROCTORING INTEGRITY REPORT                               */}
          {/* ========================================================================= */}
          <section style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 16,
            padding: '24px 28px',
            marginBottom: 20,
            boxShadow: '0 4px 12px rgba(0,0,0,0.04)'
          }}>
            <div style={{ marginBottom: 20 }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: totalViolations > 0 ? '#fee2e2' : '#ecfdf5',
                color: totalViolations > 0 ? '#b91c1c' : '#065f46',
                border: totalViolations > 0 ? '1px solid #fecaca' : '1px solid #a7f3d0',
                padding: '4px 10px',
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: 0.8,
                marginBottom: 8
              }}>
                <span>{totalViolations > 0 ? '⚠️' : '🛡️'}</span> EXAM INTEGRITY & PROCTORING REPORT
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: '#0f172a' }}>
                Exam Duration & Proctoring Violations Log
              </h3>
              <p style={{ margin: 0, color: '#64748b', fontSize: 13.5 }}>
                Authoritative record of student completion timing, session timestamps, and automated proctoring monitor alerts during the GTST examination.
              </p>
            </div>

            {/* Top 2 Cards: Duration Analysis & Proctoring Status */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
              marginBottom: 20
            }}>
              {/* Duration Analysis Card */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 14,
                padding: '18px 20px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#4338ca', textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                    ⏱️ Session Duration
                  </span>
                  <span style={{ background: '#e0e7ff', color: '#3730a3', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6 }}>
                    Max: 60 Mins
                  </span>
                </div>
                <div style={{ fontSize: 32, fontWeight: 900, color: '#1e1b4b', lineHeight: 1, marginBottom: 14 }}>
                  {timeTaken}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12, color: '#475569', borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
                  <div>
                    <span style={{ color: '#94a3b8', display: 'block', fontSize: 11 }}>Session Started</span>
                    <strong style={{ color: '#1e293b' }}>{startedAt ? startedAt : 'Session Start'}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#94a3b8', display: 'block', fontSize: 11 }}>Final Submission</span>
                    <strong style={{ color: '#1e293b' }}>{submittedAt ? submittedAt : 'Session Submitted'}</strong>
                  </div>
                </div>
              </div>

              {/* Proctoring Status Card */}
              <div style={{
                background: totalViolations > 0 ? '#fff5f5' : '#f0fdf4',
                border: totalViolations > 0 ? '1px solid #fed7d7' : '1px solid #bbf7d0',
                borderRadius: 14,
                padding: '18px 20px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: totalViolations > 0 ? '#c53030' : '#15803d',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}>
                    🛡️ Proctoring Status
                  </span>
                  <span style={{
                    background: totalViolations > 0 ? '#fee2e2' : '#dcfce7',
                    color: totalViolations > 0 ? '#991b1b' : '#166534',
                    fontSize: 11,
                    fontWeight: 750,
                    padding: '2px 8px',
                    borderRadius: 6
                  }}>
                    {totalViolations > 0 ? 'FLAGGED ALERTS' : 'VERIFIED CLEAN'}
                  </span>
                </div>
                <div style={{ fontSize: 32, fontWeight: 900, color: totalViolations > 0 ? '#991b1b' : '#15803d', lineHeight: 1, marginBottom: 14 }}>
                  {totalViolations > 0 ? `${totalViolations} Alert${totalViolations > 1 ? 's' : ''}` : '0 Clean Conduct'}
                </div>
                <div style={{ fontSize: 12, color: totalViolations > 0 ? '#991b1b' : '#166534', borderTop: totalViolations > 0 ? '1px solid #fecaca' : '1px solid #dcfce7', paddingTop: 12 }}>
                  {totalViolations > 0
                    ? `${totalViolations} behavioral anomaly events were logged by the automated proctor during this exam session.`
                    : 'Candidate completed the test without any face occlusions, multiple faces, tab switches, or browser interruptions.'}
                </div>
              </div>
            </div>

            {/* Violation Category Breakdown Pills (if any) */}
            {violationBreakdown.length > 0 && (
              <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>Violation Breakdown:</span>
                {violationBreakdown.map((item, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: '#fee2e2',
                      color: '#991b1b',
                      border: '1px solid #fecaca',
                      padding: '4px 10px',
                      borderRadius: 8,
                      fontSize: 11.5,
                      fontWeight: 700
                    }}
                  >
                    <span>⚠️</span> {item.label || item.type}: <strong>{item.count}</strong>
                  </span>
                ))}
              </div>
            )}

            {/* Chronological Violations Table / List */}
            {violationsList.length > 0 ? (
              <div style={{ borderRadius: 12, border: '1px solid #fecaca', background: '#fffafa', overflow: 'hidden' }}>
                <div style={{ padding: '12px 16px', background: '#fee2e2', borderBottom: '1px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 800, color: '#991b1b' }}>
                    Detailed Violation Events Timeline ({violationsList.length} events logged)
                  </span>
                  <span style={{ fontSize: 11, color: '#b91c1c', fontWeight: 600 }}>Automated Proctor System</span>
                </div>
                <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                  {violationsList.map((v, idx) => {
                    const warningNum = v.warningNumber ?? idx + 1;
                    const label = v.label || v.eventType || v.type || 'Proctoring Warning';
                    const message = v.message || 'Irregularity detected during exam';
                    const time = v.timeFormatted || v.occurredAt || 'During exam';

                    return (
                      <div
                        key={v.id || idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 16px',
                          borderBottom: idx < violationsList.length - 1 ? '1px solid #fecaca' : 'none',
                          gap: 14,
                          fontSize: 12.5
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span style={{
                            background: '#ef4444',
                            color: '#ffffff',
                            fontWeight: 800,
                            fontSize: 10.5,
                            padding: '3px 8px',
                            borderRadius: 6,
                            whiteSpace: 'nowrap'
                          }}>
                            Warning #{warningNum}
                          </span>
                          <div>
                            <div style={{ fontWeight: 800, color: '#0f172a' }}>{label}</div>
                            <div style={{ color: '#64748b', fontSize: 11.5, marginTop: 2 }}>{message}</div>
                          </div>
                        </div>
                        <div style={{ color: '#94a3b8', fontSize: 11, whiteSpace: 'nowrap', fontFamily: 'monospace' }}>
                          {time}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : totalViolations === 0 ? (
              <div style={{
                borderRadius: 12,
                border: '1px solid #bbf7d0',
                background: '#f0fdf4',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: 12
              }}>
                <span style={{ fontSize: 24 }}>✅</span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#15803d' }}>
                    Zero Violations Recorded
                  </div>
                  <div style={{ fontSize: 12, color: '#166534', marginTop: 2 }}>
                    This candidate adhered to all proctoring standards with camera on, zero multiple faces, and no tab switches.
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          {/* ========================================================================= */}
          {/* DETAILED QUESTION-BY-QUESTION REVIEW — STUDENT MISTAKES & ANSWER KEY       */}
          {/* ========================================================================= */}
          <section style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 16,
            padding: '24px 28px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.04)'
          }}>
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fee2e2', color: '#b91c1c', padding: '4px 10px', borderRadius: 8, fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 }}>
                <span>🔍</span> IDENTIFY YOUR MISTAKES & REVIEW ANSWERS
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: '#0f172a' }}>
                All Questions & Detailed Answer Review
              </h3>
              <p style={{ margin: 0, color: '#64748b', fontSize: 13.5 }}>
                Each question displays your selected option alongside the official correct option so you can learn from errors and prepare effectively.
              </p>
            </div>

            {/* Filter Tabs Toolbar */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
              padding: '14px 16px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              marginBottom: 20
            }}>
              {/* Subject Tabs */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[
                  ['all', 'All Subjects'],
                  ['english', 'English'],
                  ['science', 'Science'],
                  ['maths', 'Mathematics'],
                  ['reasoning', 'Reasoning']
                ].map(([key, label]) => {
                  const isActive = subjectFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSubjectFilter(key)}
                      style={{
                        border: isActive ? '1px solid #2563eb' : '1px solid #cbd5e1',
                        borderRadius: 8,
                        background: isActive ? '#2563eb' : '#ffffff',
                        color: isActive ? '#ffffff' : '#475569',
                        padding: '6px 12px',
                        fontSize: 12.5,
                        fontWeight: isActive ? 750 : 600,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Status Tabs (All, Mistakes / Incorrect, Correct, Unattempted) */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  style={{
                    border: statusFilter === 'all' ? '1px solid #0f172a' : '1px solid #cbd5e1',
                    borderRadius: 8,
                    background: statusFilter === 'all' ? '#0f172a' : '#ffffff',
                    color: statusFilter === 'all' ? '#ffffff' : '#475569',
                    padding: '6px 12px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  All ({questionsList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('incorrect')}
                  style={{
                    border: statusFilter === 'incorrect' ? '1px solid #dc2626' : '1px solid #fecaca',
                    borderRadius: 8,
                    background: statusFilter === 'incorrect' ? '#dc2626' : '#fff5f5',
                    color: statusFilter === 'incorrect' ? '#ffffff' : '#b91c1c',
                    padding: '6px 12px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ✗ Mistakes ({incorrectCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('correct')}
                  style={{
                    border: statusFilter === 'correct' ? '1px solid #16a34a' : '1px solid #bbf7d0',
                    borderRadius: 8,
                    background: statusFilter === 'correct' ? '#16a34a' : '#f0fdf4',
                    color: statusFilter === 'correct' ? '#ffffff' : '#15803d',
                    padding: '6px 12px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ✓ Correct ({correctCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('unattempted')}
                  style={{
                    border: statusFilter === 'unattempted' ? '1px solid #d97706' : '1px solid #fde68a',
                    borderRadius: 8,
                    background: statusFilter === 'unattempted' ? '#d97706' : '#fffbeb',
                    color: statusFilter === 'unattempted' ? '#ffffff' : '#b45309',
                    padding: '6px 12px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ○ Unattempted ({unattemptedCount})
                </button>
              </div>
            </div>

            {/* Questions List */}
            {filteredQuestions.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {filteredQuestions.map((q) => {
                  const isAtt = q.isAttempted;
                  const isCorr = q.isCorrect;
                  const uOpt = q.selectedOption;
                  const cOpt = q.correctOption;

                  return (
                    <div
                      key={q.globalNumber}
                      style={{
                        background: '#ffffff',
                        border: isCorr ? '1px solid #bbf7d0' : isAtt ? '1px solid #fecaca' : '1px solid #e2e8f0',
                        borderRadius: 14,
                        padding: '18px 20px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                        transition: 'box-shadow 0.2s ease'
                      }}
                    >
                      {/* Question Top Header */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            background: '#0f172a',
                            color: '#ffffff',
                            fontWeight: 800,
                            fontSize: 12,
                            padding: '3px 8px',
                            borderRadius: 6
                          }}>
                            Q{q.globalNumber}
                          </span>
                          <span style={{
                            background: '#f1f5f9',
                            color: '#475569',
                            fontWeight: 700,
                            fontSize: 11.5,
                            padding: '3px 8px',
                            borderRadius: 6,
                            textTransform: 'uppercase'
                          }}>
                            {q.subjectName} · Question #{q.questionNumber}
                          </span>
                          <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                            1 Mark
                          </span>
                        </div>

                        {/* Status Badge */}
                        <div>
                          {isCorr ? (
                            <span style={{
                              background: '#dcfce7',
                              color: '#15803d',
                              border: '1px solid #86efac',
                              padding: '4px 10px',
                              borderRadius: 999,
                              fontSize: 12,
                              fontWeight: 750,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5
                            }}>
                              ✓ Correct (+1 Mark)
                            </span>
                          ) : isAtt ? (
                            <span style={{
                              background: '#fee2e2',
                              color: '#b91c1c',
                              border: '1px solid #fca5a5',
                              padding: '4px 10px',
                              borderRadius: 999,
                              fontSize: 12,
                              fontWeight: 750,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5
                            }}>
                              ✗ Incorrect (0 Marks)
                            </span>
                          ) : (
                            <span style={{
                              background: '#fef3c7',
                              color: '#92400e',
                              border: '1px solid #fde68a',
                              padding: '4px 10px',
                              borderRadius: 999,
                              fontSize: 12,
                              fontWeight: 750,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5
                            }}>
                              ○ Unattempted (0 Marks)
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Optional Passage Block */}
                      {q.passage && (
                        <div style={{
                          marginBottom: 12,
                          padding: '10px 14px',
                          background: '#f8fafc',
                          borderLeft: '4px solid #3b82f6',
                          borderRadius: 6,
                          fontSize: 12.5,
                          color: '#334155',
                          fontStyle: 'italic',
                          lineHeight: 1.5
                        }}>
                          {q.passage}
                        </div>
                      )}

                      {/* Question Text */}
                      <p style={{
                        fontSize: 14.5,
                        fontWeight: 700,
                        color: '#0f172a',
                        lineHeight: 1.5,
                        margin: '0 0 14px',
                        whiteSpace: 'pre-line'
                      }}>
                        {q.questionText}
                      </p>

                      {/* 4 Options Grid */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                        gap: 10,
                        marginBottom: 14
                      }}>
                        {['A', 'B', 'C', 'D'].map((letter) => {
                          const optText = (q.options || {})[letter] || '';
                          const isUserSelected = uOpt === letter;
                          const isAnswerKey = cOpt === letter;

                          let borderColor = '#e2e8f0';
                          let bgColor = '#ffffff';
                          let textColor = '#334155';
                          let badge = null;

                          if (isUserSelected && isAnswerKey) {
                            borderColor = '#22c55e';
                            bgColor = '#f0fdf4';
                            textColor = '#14532d';
                            badge = (
                              <span style={{ background: '#22c55e', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 999 }}>
                                ✓ Your Choice (Correct)
                              </span>
                            );
                          } else if (isUserSelected && !isAnswerKey) {
                            borderColor = '#ef4444';
                            bgColor = '#fef2f2';
                            textColor = '#7f1d1d';
                            badge = (
                              <span style={{ background: '#ef4444', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 999 }}>
                                ✗ Your Choice (Mistake)
                              </span>
                            );
                          } else if (!isUserSelected && isAnswerKey) {
                            borderColor = '#16a34a';
                            bgColor = '#f0fdf4';
                            textColor = '#15803d';
                            badge = (
                              <span style={{ background: '#16a34a', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 999 }}>
                                ✓ Correct Answer
                              </span>
                            );
                          }

                          return (
                            <div
                              key={letter}
                              style={{
                                border: `1.5px solid ${borderColor}`,
                                background: bgColor,
                                borderRadius: 10,
                                padding: '10px 14px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 8,
                                fontSize: 13,
                                color: textColor,
                                fontWeight: (isUserSelected || isAnswerKey) ? 700 : 500
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: '50%',
                                  background: isUserSelected ? (isAnswerKey ? '#22c55e' : '#ef4444') : isAnswerKey ? '#16a34a' : '#f1f5f9',
                                  color: (isUserSelected || isAnswerKey) ? '#ffffff' : '#475569',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 11,
                                  fontWeight: 800,
                                  flexShrink: 0
                                }}>
                                  {letter}
                                </span>
                                <span>{optText}</span>
                              </div>
                              {badge}
                            </div>
                          );
                        })}
                      </div>

                      {/* Bottom Comparative Strip */}
                      <div style={{
                        padding: '10px 14px',
                        background: '#f8fafc',
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 10,
                        fontSize: 12.5
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                          <div>
                            <span style={{ color: '#64748b' }}>Student's Selected Answer: </span>
                            <strong style={{ color: isCorr ? '#15803d' : isAtt ? '#b91c1c' : '#b45309' }}>
                              {uOpt ? `${uOpt}. ${(q.options || {})[uOpt]}` : '○ Not answered (Skipped)'}
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: '#64748b' }}>Correct Answer: </span>
                            <strong style={{ color: '#15803d' }}>
                              {cOpt ? `${cOpt}. ${(q.options || {})[cOpt]}` : 'Key Unavailable'}
                            </strong>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          {q.savedAt && (
                            <span style={{ color: '#94a3b8', fontSize: 11 }}>
                              Saved: {q.savedAt}
                            </span>
                          )}
                          <span style={{ fontWeight: 800, color: isCorr ? '#15803d' : '#64748b' }}>
                            {isCorr ? '1 / 1 Mark' : '0 / 1 Mark'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
                <p style={{ margin: 0, fontSize: 14 }}>No questions matched your selected filter.</p>
                <button
                  type="button"
                  onClick={() => { setSubjectFilter('all'); setStatusFilter('all'); }}
                  style={{ marginTop: 10, border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', padding: '6px 14px', fontSize: 12, cursor: 'pointer' }}
                >
                  Reset Filters
                </button>
              </div>
            )}
          </section>
        </div>
      ) : (
        <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '50px 24px', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 14 }}>
            {status === 'PAUSED' ? '⏸️' : status === 'IN_PROGRESS' ? '⏳' : '🪪'}
          </div>
          <h2 style={{ fontSize: 21, fontWeight: 800, color: '#1e293b', margin: '0 0 8px' }}>
            {status === 'PAUSED'
              ? 'Mock-2 Examination Session Paused (Not Submitted)'
              : status === 'IN_PROGRESS' || status === 'NOT_COMPLETED'
              ? 'Mock-2 Exam Session In Progress (Not Submitted)'
              : 'No GTST+ Mock-2 Examination Submission Found'}
          </h2>
          <p style={{ color: '#64748b', fontSize: 14, maxWidth: 540, margin: '0 auto 20px', lineHeight: 1.5 }}>
            {status === 'PAUSED'
              ? `The examination for ${studentName} was paused and was not submitted before the window closed. Scorecards are only generated for submitted examinations.`
              : status === 'IN_PROGRESS' || status === 'NOT_COMPLETED'
              ? 'Your GTST+ Mock-2 examination has been started but final submission is not complete yet. Once submitted, your scores and mistake review will appear here.'
              : `We could not locate a submitted GTST+ Mock-2 examination record for Aadhaar Card: ${formattedDisplayAadhaar || activeAadhaar || 'this account'}. Please enter your 12-digit Aadhaar Card number below.`}
          </p>

          {/* Quick Aadhaar Number Search Form */}
          <form onSubmit={handleAadhaarSearch} style={{ display: 'inline-flex', gap: 8, maxWidth: 440, width: '100%', marginBottom: 14 }}>
            <input
              type="text"
              inputMode="numeric"
              maxLength={14}
              placeholder="Enter 12-digit Aadhaar (e.g. 8166 1326 2715)"
              value={inputAadhaar}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
                const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
                setInputAadhaar(formatted);
              }}
              style={{ flex: 1, padding: '10px 14px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13.5, letterSpacing: 0.8 }}
            />
            <button
              type="submit"
              style={{ border: 0, borderRadius: 8, background: '#2563eb', color: '#fff', padding: '10px 18px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
            >
              Retrieve Result
            </button>
          </form>

          <div>
            <button type="button" onClick={handleRefresh} style={{ border: '1px solid #cbd5e1', borderRadius: 8, background: '#f8fafc', padding: '8px 16px', fontSize: 13, color: '#334155', cursor: 'pointer' }}>
              ↻ Try Refreshing
            </button>
          </div>
        </section>
      )}

      {/* Print Stylesheet */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .gtst-result-print, .gtst-result-print * { visibility: visible !important; }
          .gtst-result-print { position: absolute; left: 0; top: 0; width: 100%; margin: 0; padding: 0; }
          button { display: none !important; }
        }
      `}</style>
    </main>
  );
}
