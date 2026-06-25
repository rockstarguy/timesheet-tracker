import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { EmployeeRequest } from '../../../../core/models/employee-request.model';
import {
  BEREAVEMENT_LEAVE_CODE,
  HALF_DAY_LEAVE_CODES,
  LeaveType,
  PATERNITY_LEAVE_CODES,
  SICK_LEAVE_CODE,
  WFH_REQUEST_CODE,
} from '../../../../core/models/leave.model';
import { EmployeeRequestService } from '../../../../core/services/employee-request.service';
import { LeaveService } from '../../../../core/services/leave.service';

@Component({
  selector: 'app-request-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './request-modal.html',
})
export class RequestModal {
  readonly open = input(false);
  readonly leaveTypes = input<LeaveType[]>([]);

  readonly closed = output<void>();
  readonly submitted = output<void>();

  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly leaveService = inject(LeaveService);
  private readonly requestService = inject(EmployeeRequestService);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly selectedFiles = signal<File[]>([]);
  protected readonly requestType = signal('');
  private readonly startDateValue = signal('');
  private readonly endDateValue = signal('');

  protected readonly form = this.fb.nonNullable.group({
    requestType: ['', Validators.required],
    startDate: ['', Validators.required],
    endDate: ['', Validators.required],
    startTime: [''],
    endTime: [''],
    deliveryDate: [''],
    remarks: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(510)]],
    shiftDuration: [9, [Validators.required, Validators.min(0.5)]],
  });

  protected readonly isHalfDay = computed(() => HALF_DAY_LEAVE_CODES.includes(this.requestType()));
  protected readonly isWfh = computed(() => this.requestType() === WFH_REQUEST_CODE);
  protected readonly showTimeFields = computed(() => this.isHalfDay() || this.isWfh());
  protected readonly isPaternity = computed(() =>
    PATERNITY_LEAVE_CODES.includes(this.requestType()),
  );

  private readonly numberOfDays = computed(() => {
    const startDate = this.startDateValue();
    const endDate = this.endDateValue();
    if (!startDate || !endDate) {
      return 0;
    }
    const diff = Math.round(
      (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24),
    );
    return diff + 1;
  });

  protected readonly requiresAttachment = computed(() => {
    const code = this.requestType();
    if (code === BEREAVEMENT_LEAVE_CODE) {
      return true;
    }
    if (code === SICK_LEAVE_CODE) {
      return this.numberOfDays() >= 3;
    }
    return false;
  });

  constructor() {
    this.form.controls.requestType.valueChanges.subscribe((value) => this.requestType.set(value));
    this.form.controls.startDate.valueChanges.subscribe((value) => {
      this.startDateValue.set(value);
      if ((this.isHalfDay() || this.isWfh()) && value) {
        this.form.controls.endDate.setValue(value, { emitEvent: false });
        this.endDateValue.set(value);
      }
    });
    this.form.controls.endDate.valueChanges.subscribe((value) => this.endDateValue.set(value));
  }

  onFilesSelected(event: Event): void {
    const fileInput = event.target as HTMLInputElement;
    this.selectedFiles.set(fileInput.files ? Array.from(fileInput.files) : []);
  }

  onClose(): void {
    this.resetForm();
    this.closed.emit();
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const uid = this.authService.user()?.uid;
    if (!uid) {
      return;
    }

    const { requestType, startDate, endDate, startTime, endTime, deliveryDate, remarks, shiftDuration } =
      this.form.getRawValue();

    let duration: number;
    if (this.isHalfDay()) {
      duration = 0.5;
    } else if (this.isWfh()) {
      duration = this.hoursBetween(startTime, endTime) || shiftDuration;
    } else {
      duration = this.numberOfDays() * shiftDuration;
    }

    const payload: EmployeeRequest = {
      uid,
      requestType,
      startDate,
      endDate,
      startTime: this.showTimeFields() ? startTime || null : null,
      endTime: this.showTimeFields() ? endTime || null : null,
      duration,
      remarks,
      schedule: null,
      shiftDuration,
      fileNames: null,
      deliveryDate: this.isPaternity() ? deliveryDate || null : null,
    };

    this.submitting.set(true);
    this.errorMessage.set(null);

    if (this.requiresAttachment() && this.selectedFiles().length > 0) {
      this.leaveService.uploadFiles(this.selectedFiles()).subscribe({
        next: (fileNames) => {
          payload.fileNames = fileNames.join(',');
          this.submitRequest(payload);
        },
        error: () => {
          this.submitting.set(false);
          this.errorMessage.set('Failed to upload supporting documents.');
        },
      });
    } else {
      this.submitRequest(payload);
    }
  }

  private submitRequest(payload: EmployeeRequest): void {
    this.requestService.submitRequest(payload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.resetForm();
        this.submitted.emit();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.errorMsg ?? 'Failed to submit request.');
      },
    });
  }

  private resetForm(): void {
    this.form.reset({ shiftDuration: 9 });
    this.requestType.set('');
    this.selectedFiles.set([]);
    this.errorMessage.set(null);
  }

  private hoursBetween(start: string, end: string): number {
    if (!start || !end) {
      return 0;
    }
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    return (endH * 60 + endM - (startH * 60 + startM)) / 60;
  }
}
