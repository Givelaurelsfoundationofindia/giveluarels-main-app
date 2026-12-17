export const EXAM_SCHEDULE = {
  registrationCloses: '10 December 2026',
  registrationClosesIso: '2026-12-10',
  mockExam1: '11 October 2026',
  mockExam1Iso: '2026-10-11',
  mockExam2: '15 November 2026',
  mockExam2Iso: '2026-11-15',
  finalExam: '20 December 2026',
  finalExamIso: '2026-12-20',
  mainExam: '20 December 2026',
  mainExamIso: '2026-12-20',
  examTime: '10:00 AM - 11:00 AM',
  finalExamTimetable: {
    date: 'Sunday, 20 December 2026',
    dateIso: '2026-12-20',
    morning: [
      { class: '6th Class', time: '10:00 AM – 11:00 AM', session: 'Morning Session', checkin: '09:50 AM IST' },
      { class: '7th Class', time: '12:00 PM – 01:00 PM', session: 'Morning Session', checkin: '11:50 AM IST' }
    ],
    afternoon: [
      { class: '8th Class', time: '02:00 PM – 03:00 PM', session: 'Afternoon Session', checkin: '01:50 PM IST' },
      { class: '9th Class', time: '04:00 PM – 05:00 PM', session: 'Afternoon Session', checkin: '03:50 PM IST' }
    ],
    instructions: [
      'GTST+ Final Exam will be conducted on SUNDAY, 20 DECEMBER 2026 for Classes 6th, 7th, 8th and 9th.',
      'Each class exam duration is 1 hour (60 minutes).',
      'Login at least 10 minutes before your scheduled exam time.',
      'Follow all exam guidelines and complete the test within the allotted time.'
    ]
  }
};

export const getStudentExamSlot = (studentClassStr) => {
  const normalized = String(studentClassStr || '').toLowerCase();
  if (normalized.includes('6')) {
    return { class: '6th Class', time: '10:00 AM – 11:00 AM', session: 'Morning Session', checkin: '09:50 AM IST', match: true };
  }
  if (normalized.includes('7')) {
    return { class: '7th Class', time: '12:00 PM – 01:00 PM', session: 'Morning Session', checkin: '11:50 AM IST', match: true };
  }
  if (normalized.includes('8')) {
    return { class: '8th Class', time: '02:00 PM – 03:00 PM', session: 'Afternoon Session', checkin: '01:50 PM IST', match: true };
  }
  if (normalized.includes('9')) {
    return { class: '9th Class', time: '04:00 PM – 05:00 PM', session: 'Afternoon Session', checkin: '03:50 PM IST', match: true };
  }
  return { class: studentClassStr ? `Class ${studentClassStr}` : 'All Classes', time: 'Class-wise (10 AM - 5 PM)', session: 'Morning & Afternoon Sessions', checkin: '10 mins early', match: false };
};


// The exam a hall ticket is for: the next one that hasn't passed yet,
// using the admin-set dates from Settings when present.
export const getHallTicketExam = (exam = {}) => {
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const exams = [
    { name: 'MOCK EXAM 1', date: exam.mockExam1Date || EXAM_SCHEDULE.mockExam1Iso },
    { name: 'FINAL EXAM', date: exam.date || EXAM_SCHEDULE.finalExamIso },
  ];
  return exams.find((e) => e.date >= todayIso) || exams[exams.length - 1];
};