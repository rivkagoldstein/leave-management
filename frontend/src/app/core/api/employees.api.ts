import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Employee, EmployeeBalance } from '../../models';

@Injectable({ providedIn: 'root' })
export class EmployeesApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/employees`;

  getAll(): Observable<Employee[]> {
    return this.http.get<Employee[]>(this.baseUrl);
  }

  getBalance(employeeId: number, year: number): Observable<EmployeeBalance> {
    const params = new HttpParams().set('year', year);
    return this.http.get<EmployeeBalance>(`${this.baseUrl}/${employeeId}/balance`, { params });
  }
}
