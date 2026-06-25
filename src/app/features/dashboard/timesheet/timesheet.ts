import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';
import { ApprovalStatus, EmployeeRequestListItem } from '../../../core/models/employee-request.model';
import { LeaveType, WFH_REQUEST_TYPE } from '../../../core/models/leave.model';
import { EmployeeRequestService } from '../../../core/services/employee-request.service';
import { LeaveService } from '../../../core/services/leave.service';
import { addDays, toIsoDate } from '../../../core/utils/date.util';

const PAGE_SIZE = 10;
const DEFAULT_RANGE_DAYS = 15;

const STATUS_CLASSES: Record<string, string> = {
  WAITING_FOR_APPROVAL: 'bg-amber-100 text-amber-700',
  WAITING_FOR_APPROVAL_HR: 'bg-amber-100 text-amber-700',
  APPROVED: 'bg-emerald-100 text-emerald-700',
  DECLINED: 'bg-rose-100 text-rose-700',
  CLOSED: 'bg-slate-100 text-slate-600',
  CANCELLED: 'bg-slate-100 text-slate-500',
};

@Component({
  selector: 'app-timesheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './timesheet.html',
})
export class Timesheet {
  private readonly authService = inject(AuthService);
  private readonly requestService = inject(EmployeeRequestService);
  private readonly leaveService = inject(LeaveService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly requests = signal<EmployeeRequestListItem[]>([]);
  protected readonly leaveTypes = signal<LeaveType[]>([]);
  protected readonly page = signal(1);

  protected readonly startDate = signal(toIsoDate(addDays(new Date(), -(DEFAULT_RANGE_DAYS - 1))));
  protected readonly endDate = signal(toIsoDate(new Date()));

  protected readonly requestTypeNames = computed(() =>
    [WFH_REQUEST_TYPE, ...this.leaveTypes()].reduce<Record<string, string>>((names, type) => {
      names[type.code] = type.name;
      return names;
    }, {}),
  );

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.requests().length / PAGE_SIZE)),
  );

  protected readonly pagedRequests = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.requests().slice(start, start + PAGE_SIZE);
  });

  constructor() {
    this.leaveService
      .getLeaveTypes(this.authService.user()?.gender ?? '', this.authService.user()?.bond ?? '')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (types) => this.leaveTypes.set(types) });

    this.loadRequests();
  }

  onStartDateChange(event: Event): void {
    this.startDate.set((event.target as HTMLInputElement).value);
  }

  onEndDateChange(event: Event): void {
    this.endDate.set((event.target as HTMLInputElement).value);
  }

  applyFilter(): void {
    this.page.set(1);
    this.loadRequests();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }
    this.page.set(page);
  }

  requestTypeLabel(code: string): string {
    return this.requestTypeNames()[code] ?? code;
  }

  statusClass(status: ApprovalStatus | undefined): string {
    return STATUS_CLASSES[status ?? ''] ?? 'bg-slate-100 text-slate-500';
  }

  private loadRequests(): void {
    const uid = this.authService.user()?.uid;
    if (!uid) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.requestService
      .getMyRequests(uid, this.startDate(), this.endDate())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (requests) => {
          this.loading.set(false);
          this.requests.set(requests);
        },
        error: () => {
          this.loading.set(false);
          this.errorMessage.set('Unable to load timesheet requests.');
        },
      });
  }
}
