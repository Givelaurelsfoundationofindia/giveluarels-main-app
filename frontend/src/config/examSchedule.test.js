import { getHallTicketExam } from './examSchedule';

describe('getHallTicketExam', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps Mock Exam 1 as the next exam before its scheduled date', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-10-01T12:00:00+05:30'));

    expect(getHallTicketExam({
      mockExam1Date: '2026-10-11',
      mockExam2Date: '2026-11-15',
      date: '2026-12-20',
    })).toEqual({ name: 'MOCK EXAM 1', date: '2026-10-11' });
  });

  it('uses the existing December exam date as Final Exam, not the legacy mock date', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-11-01T12:00:00+05:30'));

    expect(getHallTicketExam({
      mockExam1Date: '2026-10-11',
      mockExam2Date: '2026-11-15',
      date: '2026-12-20',
    })).toEqual({ name: 'FINAL EXAM', date: '2026-12-20' });
  });
});
