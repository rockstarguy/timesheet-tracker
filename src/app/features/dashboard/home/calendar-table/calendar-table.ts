import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { EmployeeRequestListItem } from '../../../../core/models/employee-request.model';
import { DayOfMonthEntry, DayOfWeekEntry, TimesheetMode } from '../../../../core/models/timesheet.model';
import {
  CalendarCell,
  DayDetailRow,
  buildDayDetailRows,
  buildMonthGrid,
  buildWeekGrid,
  getMonthRange,
  getWeekRange,
  sumDayDetailHours,
} from '../../../../core/utils/calendar.util';
import { addDays } from '../../../../core/utils/date.util';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const POPOVER_WIDTH = 340;

export interface CalendarRangeEvent {
  startDate: string;
  endDate: string;
  mode: TimesheetMode;
}

function formatLabel(dateString: string): string {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function yearOf(dateString: string): number {
  return Number(dateString.split('-')[0]);
}

@Component({
  selector: 'app-calendar-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calendar-table.html',
  styleUrl: './calendar-table.css',
})
export class CalendarTable {
  readonly dayEntries = input<(DayOfWeekEntry | DayOfMonthEntry)[]>([]);
  readonly requests = input<EmployeeRequestListItem[]>([]);
  readonly shiftStart = input<string | null | undefined>(null);
  readonly shiftEnd = input<string | null | undefined>(null);
  readonly remarksCodeMap = input<Record<string, string>>({});
  readonly loading = input(false);

  readonly rangeChange = output<CalendarRangeEvent>();

  protected readonly weekdayLabels = WEEKDAY_LABELS;
  protected readonly mode = signal<TimesheetMode>('MONTHLY');
  protected readonly anchorDate = signal(new Date());

  protected readonly calendarBody = viewChild<ElementRef<HTMLElement>>('calendarBody');

  protected readonly activeCell = signal<CalendarCell | null>(null);
  protected readonly popoverStyle = signal<Record<string, string>>({});

  protected readonly periodLabel = computed(() => {
    const anchor = this.anchorDate();
    if (this.mode() === 'WEEKLY') {
      const { startDate, endDate } = getWeekRange(anchor);
      return `${formatLabel(startDate)} – ${formatLabel(endDate)}, ${yearOf(endDate)}`;
    }
    return anchor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  });

  protected readonly weeks = computed<CalendarCell[][]>(() => {
    const anchor = this.anchorDate();
    const entries = this.dayEntries();
    const requests = this.requests();
    return this.mode() === 'WEEKLY'
      ? [buildWeekGrid(anchor, entries, requests)]
      : buildMonthGrid(anchor, entries, requests);
  });

  protected readonly activeCellRows = computed<DayDetailRow[]>(() => {
    const cell = this.activeCell();
    if (!cell) {
      return [];
    }
    return buildDayDetailRows(
      cell.dateString,
      this.dayEntries(),
      this.shiftStart(),
      this.shiftEnd(),
      this.remarksCodeMap(),
    );
  });

  protected readonly activeCellTotal = computed(() => sumDayDetailHours(this.activeCellRows()));

  constructor() {
    effect(() => {
      const anchor = this.anchorDate();
      const mode = this.mode();
      const { startDate, endDate } = mode === 'WEEKLY' ? getWeekRange(anchor) : getMonthRange(anchor);
      this.rangeChange.emit({ startDate, endDate, mode });
    });
  }

  setMode(mode: TimesheetMode): void {
    this.mode.set(mode);
    this.closePopover();
  }

  goToday(): void {
    this.anchorDate.set(new Date());
    this.closePopover();
  }

  goPrevious(): void {
    this.anchorDate.set(this.shiftAnchor(-1));
    this.closePopover();
  }

  goNext(): void {
    this.anchorDate.set(this.shiftAnchor(1));
    this.closePopover();
  }

  onCellDoubleClick(cell: CalendarCell, event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const container = this.calendarBody()?.nativeElement;
    if (!container) {
      return;
    }

    const targetRect = target.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const top = targetRect.bottom - containerRect.top + 8;
    const maxLeft = Math.max(containerRect.width - POPOVER_WIDTH - 8, 0);
    const left = Math.min(Math.max(targetRect.left - containerRect.left, 0), maxLeft);

    this.popoverStyle.set({ top: `${top}px`, left: `${left}px`, width: `${POPOVER_WIDTH}px` });
    this.activeCell.set(cell);
  }

  closePopover(): void {
    this.activeCell.set(null);
  }

  protected cellClasses(cell: CalendarCell): string {
    const classes: string[] = [];

    if (cell.isHoliday) {
      classes.push('bg-rose-200');
    } else if (cell.isRestDay) {
      classes.push('bg-slate-300');
    } else {
      if (cell.hasData) {
        classes.push('bg-brand-50/70', 'ring-1', 'ring-inset', 'ring-brand-200');
      }
      classes.push('hover:bg-brand-50/40');
    }

    if (cell.isToday) {
      classes.push('ring-2', 'ring-inset', 'ring-brand-500', 'bg-brand-50');
    }

    if (!cell.inCurrentPeriod) {
      classes.push('opacity-40');
    }

    return classes.join(' ');
  }

  private shiftAnchor(direction: 1 | -1): Date {
    const current = this.anchorDate();
    if (this.mode() === 'WEEKLY') {
      return addDays(current, direction * 7);
    }
    return new Date(current.getFullYear(), current.getMonth() + direction, 1);
  }
}
