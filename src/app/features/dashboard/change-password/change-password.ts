import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { AccountService } from '../../../core/services/account.service';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const newPassword = group.get('newPassword')?.value;
  const confirmPassword = group.get('confirmPassword')?.value;
  return newPassword && confirmPassword && newPassword !== confirmPassword
    ? { passwordMismatch: true }
    : null;
}

function differentFromOldValidator(group: AbstractControl): ValidationErrors | null {
  const oldPassword = group.get('oldPassword')?.value;
  const newPassword = group.get('newPassword')?.value;
  return oldPassword && newPassword && oldPassword === newPassword ? { samePassword: true } : null;
}

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-password.html',
})
export class ChangePassword {
  private readonly fb = inject(FormBuilder);
  private readonly accountService = inject(AccountService);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group(
    {
      oldPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: [passwordsMatchValidator, differentFromOldValidator] },
  );

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const { oldPassword, newPassword } = this.form.getRawValue();

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.accountService.changePassword({ oldPassword, newPassword }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.successMessage.set('Password changed successfully.');
        this.form.reset();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.errorMsg ?? 'Failed to change password. Please try again.');
      },
    });
  }
}
