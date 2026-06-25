export type ApprovalStatus =
  | 'WAITING_FOR_APPROVAL'
  | 'WAITING_FOR_APPROVAL_HR'
  | 'APPROVED'
  | 'DECLINED'
  | 'CLOSED'
  | 'CANCELLED';

export interface EmployeeRequest {
  employeeRequestId?: number;
  uid: string;
  requestType: string;
  startDate: string;
  endDate: string;
  startTime?: string | null;
  endTime?: string | null;
  duration: number;
  remarks: string;
  schedule?: string | null;
  shiftDuration: number;
  fileNames?: string | null;
  deliveryDate?: string | null;
}

export interface EmployeeRequestListItem extends EmployeeRequest {
  name?: string;
  requestDate?: string;
  approvalDate?: string | null;
  approvalStatus?: ApprovalStatus;
  filterType?: string;
  fileAttachment?: boolean;
}
