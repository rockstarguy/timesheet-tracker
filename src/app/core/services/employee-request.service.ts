import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EmployeeRequest, EmployeeRequestListItem } from '../models/employee-request.model';
import { AuthService } from '../auth/auth.service';

@Injectable({ providedIn: 'root' })
export class EmployeeRequestService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  submitRequest(request: EmployeeRequest): Observable<EmployeeRequest> {
    const params = new HttpParams().set('_csrf', this.authService.token() ?? '');
    return this.http.post<EmployeeRequest>(`${environment.apiBaseUrl}/request/submitRequest`, request, {
      params,
    });
  }

  getMyRequests(
    uid: string,
    startDate: string,
    endDate: string,
  ): Observable<EmployeeRequestListItem[]> {
    const params = new HttpParams()
      .set('uid', uid)
      .set('startDate', startDate)
      .set('endDate', endDate);

    return this.http.get<EmployeeRequestListItem[]>(
      `${environment.apiBaseUrl}/request/getAllRequestByUser`,
      { params },
    );
  }
}
