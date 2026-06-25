import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-change-password',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-xl bg-white p-6 shadow-sm">
      <h1 class="text-xl font-semibold text-slate-900">Change Password</h1>
      <p class="mt-2 text-sm text-slate-500">The change password form will appear here.</p>
    </div>
  `,
})
export class ChangePassword {}
