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

export const DEFAULT_ATTENDANCE_REMARKS = 'Badge - Entry and End Time';

export interface DayDetailRow {
  entryTime: string | null;
  exitTime: string | null;
  totalTime: string;
  remarks: string;
}

function formatTime(timestamp: string | null | undefined): string | null {
  if (!timestamp) {
    return null;
  }
  // Server timestamps carry a UTC offset but the digits already represent wall-clock
  // time, so the time is read directly from the string instead of converting through
  // the browser's local timezone (which would shift the displayed hour).
  const match = timestamp.match(/T(\d{2}):(\d{2})/);
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHour}:${minutes} ${period}`;
}

function formatShiftTime(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  if (value.includes('T')) {
    return formatTime(value);
  }
  const match = value.match(/^(\d{1,2}):(\d{2})/);
  if (!match) {
    return null;
  }
  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function formatHours(value: number): string {
  return Number(value.toFixed(2)).toString();
}

export function buildDayDetailRows(
  dateString: string,
  dayEntries: (DayOfWeekEntry | DayOfMonthEntry)[],
  shiftStart: string | null | undefined,
  shiftEnd: string | null | undefined,
  remarksCodeMap: Record<string, string> = {},
): DayDetailRow[] {
  const entry = dayEntries.find((day) => day.dateString === dateString);

  const resolveRemarks = (remarks: string): string => {
    const trimmed = remarks?.trim() ?? '';
    if (trimmed === '') {
      return DEFAULT_ATTENDANCE_REMARKS;
    }
    return remarksCodeMap[trimmed.toLowerCase()] ?? trimmed;
  };

  if (entry && 'attendanceList' in entry && entry.attendanceList.length > 0) {
    return entry.attendanceList.map((attendance) => {
      const hasPunchTimes = !!attendance.entryTimestamp || !!attendance.exitTimestamp;

      return {
        entryTime: hasPunchTimes ? formatTime(attendance.entryTimestamp) : formatShiftTime(shiftStart),
        exitTime: hasPunchTimes ? formatTime(attendance.exitTimestamp) : formatShiftTime(shiftEnd),
        totalTime: formatHours(attendance.timeWorked),
        remarks: resolveRemarks(attendance.remarks),
      };
    });
  }

  if (entry && entry.totalRenderedHrs > 0) {
    return [
      {
        entryTime: formatShiftTime(shiftStart),
        exitTime: formatShiftTime(shiftEnd),
        totalTime: formatHours(entry.totalRenderedHrs),
        remarks: DEFAULT_ATTENDANCE_REMARKS,
      },
    ];
  }

  return [];
}

export function sumDayDetailHours(rows: DayDetailRow[]): string {
  const total = rows.reduce((sum, row) => sum + Number.parseFloat(row.totalTime || '0'), 0);
  return formatHours(total);
}
