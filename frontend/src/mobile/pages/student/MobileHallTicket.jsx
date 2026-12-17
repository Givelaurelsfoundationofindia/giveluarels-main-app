import React, { useCallback, useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import axiosInstance from '../../../services/axiosConfig';
import { devError } from '../../../utils/logger';
import { formatDob } from '../../../utils/dateUtils';
import QRCodeImage from '../../../components/QRCodeImage';
import { EXAM_SCHEDULE, getHallTicketExam } from '../../../config/examSchedule';
import { MobileCard, MobileLoader, MobileErrorState } from '../../components';

const valueOrUnavailable = (value) => value || 'Not available';

export default function MobileHallTicket() {
  const [hallTicket, setHallTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(null);
  const [photoFailed, setPhotoFailed] = useState(false);
  const ticketRef = useRef(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await axiosInstance.get('/student/hall-ticket');
      setHallTicket(response.data.data);
    } catch (err) {
      devError('Hall ticket load error:', err);
      setHallTicket(null);
      setError(err.response?.data?.message || (err.response ? 'error' : 'offline'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const refreshId = setInterval(load, 30000);
    return () => clearInterval(refreshId);
  }, [load]);

  const download = async () => {
    if (!ticketRef.current || !hallTicket?.ticket) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(ticketRef.current, {
        scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageHeight = canvas.height * pageWidth / canvas.width;
      const scale = Math.min(1, pageHeight / imageHeight);
      const width = pageWidth * scale;
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', (pageWidth - width) / 2, 0, width, imageHeight * scale);
      const fileId = hallTicket.ticket.hallTicketNumber || hallTicket.ticket.registrationId;
      pdf.save(`GTST_HallTicket_${String(fileId).replace(/[^A-Za-z0-9_-]+/g, '_')}.pdf`);
    } catch (err) {
      devError('Hall ticket PDF generation failed:', err);
      setError('Could not download the Hall Ticket. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <MobileLoader label="Loading Hall Ticket…" />;
  if (error && !hallTicket?.released) return <MobileErrorState kind="error" onRetry={() => { setLoading(true); load(); }} />;
  if (!hallTicket?.released) {
    return (
      <MobileCard>
        <div style={{ textAlign: 'center', padding: '20px 8px' }}>
          <div style={{ fontSize: 38, marginBottom: 10 }} aria-hidden="true">🎫</div>
          <div className="mobile-text-caption">GTST+ · GIVE LAURELS FOUNDATION</div>
          <h2 className="mobile-text-screen-title">Hall Ticket Not Released Yet</h2>
          <p className="mobile-text-body">Your official GTST Exam Hall Ticket will appear here once it has been released by the administrator.</p>
        </div>
      </MobileCard>
    );
  }

  const ticket = hallTicket.ticket;
  // Upcoming exam details: defaults to the next configured exam.
  const upcomingExam = getHallTicketExam(hallTicket.exam);
  const examName = upcomingExam?.name || 'FINAL EXAM';
  const examTime = hallTicket.exam?.time || EXAM_SCHEDULE.examTime;
  const examDate = upcomingExam?.date
    ? new Date(`${upcomingExam.date}T00:00:00`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    : 'Unavailable';
  const photoUrl = ticket.photoUrl;

  return (
    <div>
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 8mm; }
          html, body { background: #fff !important; }
          body * { visibility: hidden !important; }
          .mobile-gtst-hall-ticket, .mobile-gtst-hall-ticket * { visibility: visible !important; }
          .mobile-gtst-hall-ticket { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button type="button" onClick={download} disabled={downloading} className="mobile-btn mobile-btn--primary">
          {downloading ? 'Generating PDF…' : 'Download Hall Ticket'}
        </button>
        <button type="button" onClick={() => window.print()} className="mobile-btn mobile-btn--secondary">
          Print Hall Ticket
        </button>
      </div>
      <MobileCard>
        <article ref={ticketRef} className="mobile-gtst-hall-ticket" style={{ background: '#fff', color: '#172554' }}>
          <header style={{ padding: '16px 10px', color: '#10245b', background: '#f2f9ff', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <img src="/LOGO.png" alt="Give Laurels Foundation of India logo" style={{ width: 60, height: 60, objectFit: 'contain' }} />
              <img src="/gtst_logo.png" alt="GTST+ logo" style={{ width: 86, height: 60, objectFit: 'contain' }} />
            </div>
            <div style={{ marginTop: 8, fontSize: 11, fontWeight: 800, letterSpacing: 1 }}>GIVE LAURELS FOUNDATION OF INDIA</div>
            <h1 style={{ color: '#10245b', fontSize: 18, margin: '6px 0' }}>GTST+ SCHOLARSHIP FINAL EXAM 2026</h1>
            <div style={{ color: '#64748b', fontSize: 12 }}>Global Talent Scholarship Test Plus</div>
            <div style={{ display: 'inline-block', marginTop: 8, padding: '3px 12px', borderRadius: 999, background: '#10245b', color: '#fff', fontSize: 11, fontWeight: 800, letterSpacing: 1 }}>HALL TICKET</div>
            <div style={{ marginTop: 8, color: '#c2410c', fontSize: 15, fontWeight: 800, letterSpacing: 1 }}>{examName}</div>
            <div style={{ marginTop: 8, color: '#1769e0', fontSize: 12, fontWeight: 800 }}>ONLINE EXAMINATION · {examDate} · {examTime}</div>
          </header>
          <div style={{ textAlign: 'center', padding: '14px 0 0' }}>
            {photoUrl && !photoFailed ? (
              <img src={photoUrl} alt="Student" crossOrigin="anonymous" onError={() => setPhotoFailed(true)}
                style={{ width: 92, height: 110, objectFit: 'cover', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            ) : (
              <div style={{ width: 92, height: 110, margin: '0 auto', display: 'grid', placeItems: 'center', background: '#f1f5f9', color: '#64748b', border: '1px dashed #94a3b8' }}>Student Photo</div>
            )}
          </div>
          <div style={{ padding: 14 }}>
            {[
              ['Student Name', ticket.fullName],
              ['Hall Ticket Number', ticket.hallTicketNumber],
              ['Registration ID', ticket.registrationId],
              ['Date of Birth', formatDob(ticket.dateOfBirth || ticket.dob)],
              ['Class', ticket.classLevel || ticket.studentClass],
              ['District', ticket.district],
              ['School Name', ticket.schoolName],
              ['Exam', examName],
              ['Exam Date', examDate],
              ['Exam Time', examTime]
            ].map(([label, value]) => (
              <div key={label} style={{ padding: '9px 0', borderBottom: '1px solid #e2e8f0' }}>
                <div style={{ color: '#64748b', fontSize: 10, textTransform: 'uppercase', fontWeight: 700 }}>{label}</div>
                <div style={{ color: '#0f172a', fontSize: 13, fontWeight: 700, overflowWrap: 'anywhere' }}>{valueOrUnavailable(value)}</div>
              </div>
            ))}
            <h2 style={{ fontSize: 15, margin: '16px 0 8px' }}>Before the Examination</h2>
            <ol style={{ paddingLeft: 18, color: '#334155', fontSize: 11, lineHeight: 1.6 }}>
              <li>Use a laptop/desktop with a stable internet connection and the charger connected.</li>
              <li>Keep this Hall Ticket and your registered mobile number with you.</li>
              <li>Sit in a well-lit, quiet place. Camera and microphone are used for proctoring.</li>
            </ol>
            <h2 style={{ fontSize: 15, margin: '16px 0 8px' }}>Important Instructions</h2>
            <ol style={{ paddingLeft: 18, color: '#334155', fontSize: 11, lineHeight: 1.6 }}>
              <li>This Hall Ticket is valid only for the candidate named above for the GTST+ 2026 examination.</li>
              <li>Log in with your registered credentials before the scheduled start time.</li>
              <li>Answers are auto-saved. Review unanswered questions and submit before the timer ends.</li>
              <li>Do not refresh or close the exam page while the examination is in progress.</li>
              <li>Keep your camera and microphone switched on for the entire examination.</li>
              <li>Contact Give Laurels Foundation support immediately if any detail on this ticket is incorrect.</li>
            </ol>
            <div style={{ marginTop: 14, padding: 12, background: '#f2f9ff', border: '1px solid #dbeafe', borderRadius: 8, fontSize: 11, overflowWrap: 'anywhere', textAlign: 'center' }}>
              <strong>HALL TICKET VERIFICATION</strong>
              <div style={{ color: '#1769e0', marginTop: 4 }}>Hall Ticket No: {valueOrUnavailable(ticket.hallTicketNumber)}</div>
              <a href={hallTicket.qrUrl} target="_blank" rel="noreferrer" aria-label="Open hall ticket verification link" style={{ display: 'inline-block', padding: 8, marginTop: 8, background: '#fff', borderRadius: 8 }}>
                <QRCodeImage value={hallTicket.qrUrl} size={160} label="Hall ticket verification QR code" />
              </a>
              <div style={{ marginTop: 4, color: '#64748b' }}>Scan to Exam Portel</div>
            </div>
            <div style={{ marginTop: 12, padding: 12, background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8, color: '#15803d', fontSize: 12 }}>
              <strong>OFFICIAL HALL TICKET</strong>
              <div style={{ marginTop: 4, color: '#166534' }}>Registration and payment confirmed for GTST+ 2026.</div>
            </div>
          </div>
        </article>
      </MobileCard>
      {error && <p role="alert" className="mobile-text-caption" style={{ color: '#b91c1c' }}>{error}</p>}
    </div>
  );
}
