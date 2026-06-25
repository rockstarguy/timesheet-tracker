export type TimesheetMode = 'WEEKLY' | 'MONTHLY';

export interface DayStatus {
  statusType: string;
  statusDesc: string;
}

export interface AttendanceEntry {
  entryTimestamp?: string | null;
  exitTimestamp?: string | null;
  timeWorked: number;
  remarks: string;
}

export interface DayOfWeekEntry {
  dateString: string;
  totalRenderedHrs: number;
  basicHrs: number;
  statusList: DayStatus[];
  minimumWorkTime: number;
  attendanceList: AttendanceEntry[];
}

export interface DayOfMonthEntry {
  dateString: string;
  totalRenderedHrs: number;
  basicHrs: number;
  statusList: DayStatus[];
  minimumWorkTime: number;
}

export interface TimesheetWeeklyDto {
  dayOfWeekDTOList: DayOfWeekEntry[];
}

export interface TimesheetMonthlyDto {
  dayOfMonthDTOList: DayOfMonthEntry[];
}

export interface TimesheetResponse {
  startDate: string;
  endDate: string;
  timesheetMonthlyDTO: TimesheetMonthlyDto | null;
  timesheetWeeklyDTO: TimesheetWeeklyDto | null;
  hasTimesheetException: boolean;
  leaveTimesheetDTOList: unknown[];
  timesheetExceptionMessage: string | null;
  uid: string;
}
