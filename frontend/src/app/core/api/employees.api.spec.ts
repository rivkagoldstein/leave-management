import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { Employee, EmployeeBalance } from '../../models';
import { EmployeesApi } from './employees.api';

describe('EmployeesApi', () => {
  const baseUrl = `${environment.apiBaseUrl}/employees`;

  let api: EmployeesApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    api = TestBed.inject(EmployeesApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getAll() issues GET and returns the typed list', () => {
    const employees: Employee[] = [{ id: 7, name: 'Dana Levi', annualQuota: 20 }];
    let result: Employee[] | undefined;
    api.getAll().subscribe((list) => (result = list));

    const req = http.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush(employees);

    expect(result).toEqual(employees);
  });

  it('getBalance() issues GET with the year query parameter', () => {
    const balance: EmployeeBalance = {
      employeeId: 7,
      year: 2026,
      annualQuota: 20,
      reservedDays: 18,
      remainingDays: 2
    };
    let result: EmployeeBalance | undefined;
    api.getBalance(7, 2026).subscribe((b) => (result = b));

    const req = http.expectOne((r) => r.url === `${baseUrl}/7/balance`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('year')).toBe('2026');
    req.flush(balance);

    expect(result).toEqual(balance);
  });
});
