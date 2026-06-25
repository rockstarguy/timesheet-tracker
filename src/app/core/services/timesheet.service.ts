import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TimesheetMode, TimesheetResponse } from '../models/timesheet.model';

@Injectable({ providedIn: 'root' })
export class TimesheetService {
  private readonly http = inject(HttpClient);

  getTimesheet(
    uid: string,
    startDate: string,
    endDate: string,
    mode: TimesheetMode,
  ): Observable<TimesheetResponse> {
    const params = new HttpParams()
      .set('startDate', startDate)
      .set('endDate', endDate)
      .set('UID', uid)
      .set('mode', mode);

    return this.http.get<TimesheetResponse>(`${environment.apiBaseUrl}/timesheets/getTimesheet`, {
      params,
    });
  }
}
