import { EmployeeRequestListItem } from '../models/employee-request.model';
import { DayOfMonthEntry, DayOfWeekEntry, DayStatus } from '../models/timesheet.model';
import { addDays, toIsoDate } from './date.util';

export const HOLIDAY_STATUS_CODES = ['LH', 'SH'];
export const REST_DAY_STATUS_CODE = 'RD';

export interface CalendarCell {
  date: Date;
  dateString: string;
  inCurrentPeriod: boolean;
  isToday: boolean;
  isWeekend: boolean;
  isHoliday: boolean;
  isRestDay: boolean;
  totalRenderedHrs: number;
  statusList: DayStatus[];
  attendanceCount: number;
  requestCount: number;
  totalCount: number;
  hasData: boolean;
}

function startOfWeek(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() - result.getDay());
  return result;
}

function isSameDay(a: Date, b: Date): boolean {
  return toIsoDate(a) === toIsoDate(b);
}

function countRequestsOnDate(requests: EmployeeRequestListItem[], dateString: string): number {
  return requests.filter((request) => request.startDate <= dateString && dateString <= request.endDate)
    .length;
}

function buildCell(
  date: Date,
  inCurrentPeriod: boolean,
  dayEntries: (DayOfWeekEntry | DayOfMonthEntry)[],
  requests: EmployeeRequestListItem[],
): CalendarCell {
  const dateString = toIsoDate(date);
  const entry = dayEntries.find((day) => day.dateString === dateString);
  const statusList = entry?.statusList ?? [];
  const attendanceCount = entry && 'attendanceList' in entry ? entry.attendanceList.length : 0;
  const requestCount = countRequestsOnDate(requests, dateString);
  const totalRenderedHrs = entry?.totalRenderedHrs ?? 0;

  return {
    date,
    dateString,
    inCurrentPeriod,
    isToday: isSameDay(date, new Date()),
    isWeekend: date.getDay() === 0 || date.getDay() === 6,
    isHoliday: statusList.some((status) => HOLIDAY_STATUS_CODES.includes(status.statusType)),
    isRestDay: statusList.some((status) => status.statusType === REST_DAY_STATUS_CODE),
    totalRenderedHrs,
    statusList,
    attendanceCount,
    requestCount,
    totalCount: attendanceCount + requestCount,
    hasData: totalRenderedHrs > 0 || statusList.length > 0 || requestCount > 0,
  };
}

export function buildMonthGrid(
  anchor: Date,
  dayEntries: (DayOfWeekEntry | DayOfMonthEntry)[],
  requests: EmployeeRequestListItem[],
): CalendarCell[][] {
  const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const monthEnd = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = addDays(startOfWeek(monthEnd), 6);

  const weeks: CalendarCell[][] = [];
  let cursor = gridStart;
  while (cursor.getTime() <= gridEnd.getTime()) {
    const week: CalendarCell[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(buildCell(cursor, cursor.getMonth() === anchor.getMonth(), dayEntries, requests));
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
  }
  return weeks;
}

export function buildWeekGrid(
  anchor: Date,
  dayEntries: (DayOfWeekEntry | DayOfMonthEntry)[],
  requests: EmployeeRequestListItem[],
): CalendarCell[] {
  const start = startOfWeek(anchor);
  const week: CalendarCell[] = [];
  for (let i = 0; i < 7; i++) {
    week.push(buildCell(addDays(start, i), true, dayEntries, requests));
  }
  return week;
}

export function getMonthRange(anchor: Date): { startDate: string; endDate: string } {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  return { startDate: toIsoDate(start), endDate: toIsoDate(end) };
}

export function getWeekRange(anchor: Date): { startDate: string; endDate: string } {
  const start = startOfWeek(anchor);
  const end = addDays(start, 6);
  return { startDate: toIsoDate(start), endDate: toIsoDate(end) };
}

export const ATTENDANCE_REMARKS = 'Badge Entry/Exit';

export interface DayDetailRow {
  source: 'attendance' | 'request';
  entryTime: string | null;
  exitTime: string | null;
  totalTime: string;
  remarks: string;
}

function formatTime(timestamp: string | null | undefined): string | null {
  if (!timestamp) {
    return null;
  }
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function hoursBetween(start: string | null | undefined, end: string | null | undefined): number {
  if (!start || !end) {
    return 0;
  }
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return 0;
  }
  return Math.max(0, (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60));
}

export function buildDayDetailRows(
  dateString: string,
  dayEntries: (DayOfWeekEntry | DayOfMonthEntry)[],
  requests: EmployeeRequestListItem[],
  requestTypeNames: Record<string, string>,
): DayDetailRow[] {
  const rows: DayDetailRow[] = [];
  const entry = dayEntries.find((day) => day.dateString === dateString);

  if (entry && 'attendanceList' in entry && entry.attendanceList.length > 0) {
    for (const attendance of entry.attendanceList) {
      rows.push({
        source: 'attendance',
        entryTime: formatTime(attendance.entryTimestamp),
        exitTime: formatTime(attendance.exitTimestamp),
        totalTime: hoursBetween(attendance.entryTimestamp, attendance.exitTimestamp).toFixed(1),
        remarks: ATTENDANCE_REMARKS,
      });
    }
  } else if (entry && entry.totalRenderedHrs > 0) {
    rows.push({
      source: 'attendance',
      entryTime: null,
      exitTime: null,
      totalTime: entry.totalRenderedHrs.toFixed(1),
      remarks: ATTENDANCE_REMARKS,
    });
  }

  for (const request of requests) {
    if (request.startDate <= dateString && dateString <= request.endDate) {
      rows.push({
        source: 'request',
        entryTime: request.startTime ?? null,
        exitTime: request.endTime ?? null,
        totalTime: request.duration.toFixed(1),
        remarks: requestTypeNames[request.requestType] ?? request.requestType,
      });
    }
  }

  return rows;
}
