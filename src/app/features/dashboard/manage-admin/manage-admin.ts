import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-manage-admin',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-xl bg-white p-6 shadow-sm">
      <h1 class="text-xl font-semibold text-slate-900">Manage Admin</h1>
      <p class="mt-2 text-sm text-slate-500">Admin management tools will appear here. Coming soon.</p>
    </div>
  `,
})
export class ManageAdmin {}
