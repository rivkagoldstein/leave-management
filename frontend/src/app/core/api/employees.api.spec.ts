import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { Employee } from '../../models';
import { EmployeesApi } from './employees.api';

describe('EmployeesApi', () => {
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

    const req = http.expectOne(`${environment.apiBaseUrl}/employees`);
    expect(req.request.method).toBe('GET');
    req.flush(employees);

    expect(result).toEqual(employees);
  });
});
