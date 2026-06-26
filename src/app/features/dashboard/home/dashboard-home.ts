import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { EmployeeRequestListItem } from '../../../core/models/employee-request.model';
import { LeaveType, WFH_REQUEST_TYPE } from '../../../core/models/leave.model';
import { DayOfMonthEntry, DayOfWeekEntry, TimesheetMode } from '../../../core/models/timesheet.model';
import { EmployeeRequestService } from '../../../core/services/employee-request.service';
import { LeaveService } from '../../../core/services/leave.service';
import { TimesheetService } from '../../../core/services/timesheet.service';
import { CalendarRangeEvent, CalendarTable } from './calendar-table/calendar-table';
import { RequestModal } from './request-modal/request-modal';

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

  protected readonly leaveTypes = signal<LeaveType[]>([]);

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

  constructor() {
    this.leaveService
      .getLeaveTypes(this.user()?.gender ?? '', this.user()?.bond ?? '')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (types) => this.leaveTypes.set(types) });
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

    if (this.currentRange) {
      const { startDate, endDate, mode } = this.currentRange;
      this.loadCalendarData(startDate, endDate, mode);
    }
  }
}
