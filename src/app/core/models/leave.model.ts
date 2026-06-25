export interface LeaveType {
  name: string;
  code: string;
  defaultValue: number;
}

export interface LeaveBalanceId {
  uid: string;
  leaveType: string;
}

export interface LeaveBalance {
  leaveBalanceId: LeaveBalanceId;
  balance: number;
  pendingApprvl: number;
  projectedBalance: number;
  yearEndBalance: number;
}

export const HALF_DAY_LEAVE_CODES = ['VL2', 'SL2'];
export const SICK_LEAVE_CODE = 'SL';
export const BEREAVEMENT_LEAVE_CODE = 'BL';
export const PATERNITY_LEAVE_CODES = ['PL', 'PL2'];
export const WFH_REQUEST_CODE = 'WFH';

export const WFH_REQUEST_TYPE: LeaveType = {
  name: 'Work From Home',
  code: WFH_REQUEST_CODE,
  defaultValue: 0,
};
