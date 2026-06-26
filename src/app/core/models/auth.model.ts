export type Role = 'USER' | 'MANAGER' | 'ADMIN' | 'HR';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  uid: string;
  active: boolean;
  role: string;
  token: string;
  fullname: string;
  managerName: string;
  account: string;
  startShift: string;
  endShift: string;
  shift: string;
  bond: string;
  gender: string;
  prefTimeZone: string;
  errorMsg: string | null;
}

export type AuthenticatedUser = Omit<LoginResponse, 'token' | 'errorMsg'>;

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  errorMsg: string | null;
}
