import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Shift } from '../models/shift.model';

@Injectable({ providedIn: 'root' })
export class ShiftService {
  private readonly http = inject(HttpClient);

  getAllShifts(): Observable<Shift[]> {
    return this.http.get<Shift[]>(`${environment.apiBaseUrl}/shift/getAllShifts`);
  }
}
