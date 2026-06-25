import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LeaveBalance, LeaveType } from '../models/leave.model';

@Injectable({ providedIn: 'root' })
export class LeaveService {
  private readonly http = inject(HttpClient);

  getLeaveTypes(gender: string, bond: string): Observable<LeaveType[]> {
    const params = new HttpParams().set('gender', gender).set('bond', bond);
    return this.http.get<LeaveType[]>(`${environment.apiBaseUrl}/leave/leaveTypes`, { params });
  }

  getLeaveBalance(): Observable<LeaveBalance[]> {
    return this.http.get<LeaveBalance[]>(`${environment.apiBaseUrl}/leave/getLeaveBalance`);
  }

  uploadFiles(files: File[]): Observable<string[]> {
    const formData = new FormData();
    files.forEach((file) => formData.append('file', file));
    return this.http.post<string[]>(`${environment.apiBaseUrl}/leave/uploadMultiple`, formData);
  }
}
