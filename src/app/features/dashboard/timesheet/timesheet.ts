import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-timesheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-xl bg-white p-6 shadow-sm">
      <h1 class="text-xl font-semibold text-slate-900">Request Timesheet</h1>
      <p class="mt-2 text-sm text-slate-500">Timesheet requests will appear here.</p>
    </div>
  `,
})
export class Timesheet {}
