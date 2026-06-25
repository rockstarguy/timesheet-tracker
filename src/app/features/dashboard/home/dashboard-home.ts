import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { EmployeeRequestListItem } from '../../../core/models/employee-request.model';
import { LeaveBalance, LeaveType, WFH_REQUEST_TYPE } from '../../../core/models/leave.model';
import { DayOfMonthEntry, DayOfWeekEntry, TimesheetMode } from '../../../core/models/timesheet.model';
import { EmployeeRequestService } from '../../../core/services/employee-request.service';
import { LeaveService } from '../../../core/services/leave.service';
import { TimesheetService } from '../../../core/services/timesheet.service';
import { CalendarRangeEvent, CalendarTable } from './calendar-table/calendar-table';
import { RequestModal } from './request-modal/request-modal';

interface StatAccent {
  bar: string;
  iconBg: string;
  iconText: string;
}

const STAT_ACCENTS: StatAccent[] = [
  { bar: 'bg-brand-500', iconBg: 'bg-brand-100', iconText: 'text-brand-700' },
  { bar: 'bg-emerald-500', iconBg: 'bg-emerald-100', iconText: 'text-emerald-700' },
  { bar: 'bg-amber-500', iconBg: 'bg-amber-100', iconText: 'text-amber-700' },
  { bar: 'bg-violet-500', iconBg: 'bg-violet-100', iconText: 'text-violet-700' },
  { bar: 'bg-rose-500', iconBg: 'bg-rose-100', iconText: 'text-rose-700' },
];

type LeaveIcon = 'beach' | 'medical' | 'heart' | 'baby' | 'home' | 'calendar';

const LEAVE_ICON_MAP: Record<string, LeaveIcon> = {
  VL: 'beach',
  VL2: 'beach',
  SL: 'medical',
  SL2: 'medical',
  BL: 'heart',
  PL: 'baby',
  PL2: 'baby',
  WFH: 'home',
};

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [CalendarTable, RequestModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-home.html',
})
export class DashboardHome {
  private readonly authService = inject(AuthService);
  private readonly timesheetService = inject(TimesheetService);
  private readonly leaveService = inject(LeaveService);
  private readonly requestService = inject(EmployeeRequestService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly user = this.authService.user;
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isModalOpen = signal(false);
  protected readonly statAccents = STAT_ACCENTS;

  protected readonly leaveTypes = signal<LeaveType[]>([]);
  protected readonly leaveBalances = signal<LeaveBalance[]>([]);

  protected readonly dayEntries = signal<(DayOfWeekEntry | DayOfMonthEntry)[]>([]);
  protected readonly myRequests = signal<EmployeeRequestListItem[]>([]);
  private currentRange: { startDate: string; endDate: string; mode: TimesheetMode } | null = null;

  protected readonly modalLeaveTypes = computed(() => [WFH_REQUEST_TYPE, ...this.leaveTypes()]);

  protected readonly remarksCodeMap = computed<Record<string, string>>(() =>
    [WFH_REQUEST_TYPE, ...this.leaveTypes()].reduce<Record<string, string>>((map, type) => {
      map[type.name.toLowerCase()] = type.code;
      return map;
    }, {}),
  );

  protected accentFor(index: number): StatAccent {
    return this.statAccents[index % this.statAccents.length];
  }

  protected leaveIcon(code: string): LeaveIcon {
    return LEAVE_ICON_MAP[code] ?? 'calendar';
  }

  constructor() {
    this.leaveService
      .getLeaveTypes(this.user()?.gender ?? '', this.user()?.bond ?? '')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (types) => this.leaveTypes.set(types) });

    this.leaveService
      .getLeaveBalance()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (balances) => this.leaveBalances.set(balances) });
  }

  onRangeChange(range: CalendarRangeEvent): void {
    this.loadCalendarData(range.startDate, range.endDate, range.mode);
  }

  private loadCalendarData(startDate: string, endDate: string, mode: TimesheetMode): void {
    const uid = this.user()?.uid;
    if (!uid) {
      return;
    }

    this.currentRange = { startDate, endDate, mode };
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      timesheet: this.timesheetService.getTimesheet(uid, startDate, endDate, mode),
      requests: this.requestService.getMyRequests(uid, startDate, endDate),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ timesheet, requests }) => {
          this.loading.set(false);
          const entries =
            timesheet.timesheetWeeklyDTO?.dayOfWeekDTOList ??
            timesheet.timesheetMonthlyDTO?.dayOfMonthDTOList ??
            [];
          this.dayEntries.set(entries);
          this.myRequests.set(requests);
        },
        error: () => {
          this.loading.set(false);
          this.errorMessage.set('Unable to load timesheet data.');
        },
      });
  }

  openRequestModal(): void {
    this.isModalOpen.set(true);
  }

  closeRequestModal(): void {
    this.isModalOpen.set(false);
  }

  onRequestSubmitted(): void {
    this.isModalOpen.set(false);
    this.leaveService
      .getLeaveBalance()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (balances) => this.leaveBalances.set(balances) });

    if (this.currentRange) {
      const { startDate, endDate, mode } = this.currentRange;
      this.loadCalendarData(startDate, endDate, mode);
    }
  }
}
