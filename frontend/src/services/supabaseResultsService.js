import axios from 'axios';
import { getBaseUrl } from './axiosConfig';

// Official GTST+ Supabase project URL for metadata and configuration
export const RESULTS_SUPABASE_URL =
  process.env.REACT_APP_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://udyuqjhriadbdzehzvvp.supabase.co';

export const RESULTS_SUPABASE_ANON_KEY =
  process.env.REACT_APP_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_fh3rTjAdhIVWGJLOLGLcyg_fhOfYeqj';

// Official GTST+ structure: Total 60 marks, 4 subjects, 15 questions & 15 marks each (1 mark per question)
export const GTST_PORTAL_SUBJECTS = [
  { key: 'english', name: 'English', displayOrder: 1, totalQuestions: 15, maxMarks: 15 },
  { key: 'science', name: 'Science', displayOrder: 2, totalQuestions: 15, maxMarks: 15 },
  { key: 'maths', name: 'Mathematics', displayOrder: 3, totalQuestions: 15, maxMarks: 15 },
  { key: 'reasoning', name: 'Reasoning', displayOrder: 4, totalQuestions: 15, maxMarks: 15 },
];

/**
 * Fetch candidate's authoritative exam session & results directly from the GTST Exam Portal database.
 * 
 * Secure mapping:
 * Give Laurels Student -> Give Laurels Registration -> GTST exam_candidates -> exam_sessions -> exam_answers
 * 
 * Handled result states:
 * - PUBLISHED: Full scorecard, subject-wise breakdown, and verified question review.
 * - UNPUBLISHED: Notification that results are not published yet (no marks leaked).
 * - IN_PROGRESS: Notification that exam has not been completed yet.
 * - NO_EXAM_RECORD: Notification that no exam record exists for this account.
 * - ERROR: Clean error state with retry.
 */
export async function getStudentExamPortalResult(registrationId, studentProfile = {}, examType = 'mock2') {
  // Resolve registration ID
  let cleanRegId = '';
  if (registrationId && String(registrationId).trim()) {
    cleanRegId = String(registrationId).trim().toUpperCase();
  } else if (studentProfile?.registrationId || studentProfile?.registration_id) {
    cleanRegId = String(studentProfile.registrationId || studentProfile.registration_id).trim().toUpperCase();
  } else if (typeof window !== 'undefined') {
    const urlParam = new URLSearchParams(window.location.search).get('registrationId') || new URLSearchParams(window.location.search).get('regId');
    const stored = sessionStorage.getItem('registrationId') || localStorage.getItem('registrationId');
    cleanRegId = String(urlParam || stored || '').trim().toUpperCase();
  }

  if (!cleanRegId) {
    return {
      source: 'gtst_backend_authoritative',
      isConnected: true,
      status: 'NO_EXAM_RECORD',
      message: 'No student registration ID provided.',
      registrationId: '',
      candidate: null,
      hasLiveSession: false,
    };
  }

  const apiBase = typeof getBaseUrl === 'function' ? getBaseUrl() : (process.env.REACT_APP_API_URL || 'http://localhost:8080/api');

  // Attach JWT Bearer token if user is logged in
  const headers = {};
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  try {
    const res = await axios.get(`${apiBase}/student/exam-result/${cleanRegId}`, {
      headers,
      params: { examType: examType || 'mock2' },
      timeout: 15000,
    });

    if (res?.data?.success && res.data.data) {
      const payload = res.data.data;
      const status = payload.status || 'PUBLISHED';
      const student = payload.student || {};
      const exam = payload.exam || {};
      const session = payload.session || {};
      const result = payload.result || {};

      const candidateObj = {
        id: cleanRegId,
        registration_id: student.registrationId || cleanRegId,
        full_name: student.fullName || studentProfile?.fullName || 'Candidate',
        student_class: student.studentClass || studentProfile?.studentClass || 'Class 7',
        school_name: student.schoolName || studentProfile?.schoolName || 'School',
        district: student.district || studentProfile?.district || 'District',
        state: student.state || studentProfile?.state || 'State',
        hall_ticket_number: student.hallTicketNumber || studentProfile?.hallTicketNumber || '',
        payment_status: student.paymentStatus || 'SUCCESS',
      };

      if (status === 'NO_EXAM_RECORD') {
        return {
          source: 'gtst_backend_authoritative',
          isConnected: true,
          status: 'NO_EXAM_RECORD',
          message: payload.message || 'No examination record was found for your account.',
          registrationId: cleanRegId,
          candidate: candidateObj,
          registration: candidateObj,
          hasLiveSession: false,
          sessionStatus: 'NO_RECORD',
          examTitle: exam.examName || 'GTST + MOCK EXAM 1',
          examCode: exam.examCode || 'GTST-2026',
        };
      }

      if (status === 'UNPUBLISHED') {
        return {
          source: 'gtst_backend_authoritative',
          isConnected: true,
          status: 'UNPUBLISHED',
          message: payload.message || 'Your examination result has not been published yet. Please check again later.',
          registrationId: cleanRegId,
          candidate: candidateObj,
          registration: candidateObj,
          hasLiveSession: true,
          sessionStatus: session.status || 'SUBMITTED',
          examTitle: exam.examName || 'GTST + MOCK EXAM 1',
          examCode: exam.examCode || 'GTST-2026',
          examDate: exam.examDate || '2026-10-11',
          startedAt: session.startedAt,
          submittedAt: session.submittedAt,
        };
      }

      if (status === 'IN_PROGRESS') {
        return {
          source: 'gtst_backend_authoritative',
          isConnected: true,
          status: 'IN_PROGRESS',
          message: payload.message || 'You have not completed the examination yet.',
          registrationId: cleanRegId,
          candidate: candidateObj,
          registration: candidateObj,
          hasLiveSession: true,
          sessionStatus: 'IN_PROGRESS',
          examTitle: exam.examName || 'GTST + MOCK EXAM 1',
          examCode: exam.examCode || 'GTST-2026',
          startedAt: session.startedAt,
        };
      }

      if (status === 'BLOCKED') {
        return {
          source: 'gtst_backend_authoritative',
          isConnected: true,
          status: 'BLOCKED',
          message: payload.message || 'This examination session was blocked.',
          registrationId: cleanRegId,
          candidate: candidateObj,
          registration: candidateObj,
          hasLiveSession: true,
          sessionStatus: 'BLOCKED',
          examTitle: exam.examName || 'GTST + MOCK EXAM 1',
        };
      }

      // PUBLISHED Result: authoritative database records
      return {
        source: 'gtst_backend_authoritative',
        isConnected: true,
        status: 'PUBLISHED',
        message: payload.message || 'Examination result retrieved successfully.',
        registrationId: cleanRegId,
        candidate: candidateObj,
        registration: candidateObj,
        hasLiveSession: true,
        sessionStatus: session.status || 'SUBMITTED',
        examTitle: exam.examName || 'GTST + MOCK EXAM 1',
        examCode: exam.examCode || 'GTST-2026',
        examDate: exam.examDate || '2026-10-11',
        startedAt: session.startedAt,
        submittedAt: session.submittedAt,
        startedAtRaw: session.startedAtRaw,
        submittedAtRaw: session.submittedAtRaw,
        
        // Exact authoritative scores from database
        marksScored: result.score != null ? result.score : 0,
        totalMarks: result.maxScore != null ? result.maxScore : 60,
        percentage: result.percentage != null ? result.percentage : 0,
        answeredQuestions: result.answeredCount != null ? result.answeredCount : 0,
        unansweredQuestions: result.unansweredCount != null ? result.unansweredCount : 0,
        correctQuestions: result.correctCount != null ? result.correctCount : 0,
        incorrectQuestions: result.incorrectCount != null ? result.incorrectCount : 0,
        
        // Ranks and percentile
        stateRank: result.stateRank != null ? result.stateRank : 1,
        districtRank: result.districtRank != null ? result.districtRank : 1,
        percentile: result.percentile != null ? result.percentile : 0,
        totalCandidates: result.totalCandidates != null ? result.totalCandidates : 0,
        grade: result.grade || 'B',
        scholarshipAward: result.scholarshipAward || 'Participation Merit Certificate',
        statusText: result.qualificationStatus || 'Completed',
        
        // Subject breakdown and individual questions
        sections: result.sections || [],
        questionResponses: result.questionResponses || [],
        topSubmissions: result.topSubmissions || [],
      };
    }

    return {
      source: 'gtst_backend_authoritative',
      isConnected: false,
      status: 'ERROR',
      message: res?.data?.message || 'Failed to retrieve exam results from server.',
      registrationId: cleanRegId,
    };
  } catch (err) {
    console.error('[GTST Exam Portal Service] Error querying authoritative results:', err);
    return {
      source: 'gtst_backend_authoritative',
      isConnected: false,
      status: 'ERROR',
      message: err.response?.data?.message || err.message || 'Unable to load examination results. Please try again.',
      registrationId: cleanRegId,
    };
  }
}
