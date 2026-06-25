import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ViewEncapsulation,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CalendarOptions, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { FullCalendarModule } from '@fullcalendar/angular';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { EmployeeRequestListItem } from '../../../core/models/employee-request.model';
import { LeaveBalance, LeaveType, WFH_REQUEST_TYPE } from '../../../core/models/leave.model';
import { DayOfMonthEntry, DayOfWeekEntry, TimesheetMode } from '../../../core/models/timesheet.model';
import { addDays, toIsoDate } from '../../../core/utils/date.util';
import { EmployeeRequestService } from '../../../core/services/employee-request.service';
import { LeaveService } from '../../../core/services/leave.service';
import { TimesheetService } from '../../../core/services/timesheet.service';
import { RequestModal } from './request-modal/request-modal';

const STATUS_COLORS: Record<string, string> = {
  RD: 'bg-slate-100 text-slate-600',
  LH: 'bg-violet-100 text-violet-700',
  SH: 'bg-violet-100 text-violet-700',
};

const APPROVAL_COLORS: Record<string, string> = {
  WAITING_FOR_APPROVAL: 'bg-amber-100 text-amber-700',
  WAITING_FOR_APPROVAL_HR: 'bg-amber-100 text-amber-700',
  APPROVED: 'bg-emerald-100 text-emerald-700',
  DECLINED: 'bg-rose-100 text-rose-700',
  CLOSED: 'bg-slate-100 text-slate-600',
  CANCELLED: 'bg-slate-100 text-slate-500',
};

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [FullCalendarModule, RequestModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './dashboard-home.html',
  styleUrl: './dashboard-home.css',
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
  protected readonly leaveBalances = signal<LeaveBalance[]>([]);

  private readonly dayEntries = signal<(DayOfWeekEntry | DayOfMonthEntry)[]>([]);
  private readonly myRequests = signal<EmployeeRequestListItem[]>([]);
  private currentRange: { startDate: string; endDate: string; mode: TimesheetMode } | null = null;

  protected readonly calendarOptions = computed<CalendarOptions>(() => ({
    plugins: [dayGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,dayGridWeek',
    },
    height: 'auto',
    firstDay: 1,
    events: this.calendarEvents(),
    eventContent: (arg) => ({ html: arg.event.title }),
    datesSet: (arg) => {
      const mode: TimesheetMode = arg.view.type === 'dayGridWeek' ? 'WEEKLY' : 'MONTHLY';
      const startDate = toIsoDate(arg.start);
      const endDate = toIsoDate(addDays(arg.end, -1));
      this.loadCalendarData(startDate, endDate, mode);
    },
  }));

  private readonly calendarEvents = computed<EventInput[]>(() => {
    const events: EventInput[] = [];

    for (const day of this.dayEntries()) {
      for (const status of day.statusList) {
        events.push({
          start: day.dateString,
          allDay: true,
          title: `<span class="inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[status.statusType] ?? 'bg-slate-100 text-slate-600'}">${status.statusDesc}</span>`,
        });
      }

      if (day.totalRenderedHrs > 0) {
        events.push({
          start: day.dateString,
          allDay: true,
          title: `<span class="inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">${day.totalRenderedHrs}h worked</span>`,
        });
      }
    }

    for (const request of this.myRequests()) {
      const colorClass =
        APPROVAL_COLORS[request.approvalStatus ?? ''] ?? 'bg-slate-100 text-slate-600';
      events.push({
        start: request.startDate,
        end: toIsoDate(addDays(new Date(request.endDate), 1)),
        allDay: true,
        title: `<span class="inline-block rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}">${request.requestType}</span>`,
      });
    }

    return events;
  });

  protected readonly modalLeaveTypes = computed(() => [WFH_REQUEST_TYPE, ...this.leaveTypes()]);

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
