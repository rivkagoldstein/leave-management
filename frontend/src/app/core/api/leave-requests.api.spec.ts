import { HttpStatusCode, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { CreateLeaveRequest, LeaveRequest, LeaveStatus, LeaveType, ProblemDetails } from '../../models';
import { LeaveRequestsApi } from './leave-requests.api';

describe('LeaveRequestsApi', () => {
  const baseUrl = `${environment.apiBaseUrl}/leave-requests`;
  const pendingRequest: LeaveRequest = {
    id: 1,
    employeeId: 7,
    employeeName: 'Dana Levi',
    type: LeaveType.Vacation,
    startDate: '2026-03-01',
    endDate: '2026-03-03',
    days: 3,
    status: LeaveStatus.Pending
  };

  let api: LeaveRequestsApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    api = TestBed.inject(LeaveRequestsApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getAll() issues GET and returns the typed list', () => {
    let result: LeaveRequest[] | undefined;
    api.getAll().subscribe((requests) => (result = requests));

    const req = http.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([pendingRequest]);

    expect(result).toEqual([pendingRequest]);
  });

  it('create() POSTs the payload and returns the created request', () => {
    const payload: CreateLeaveRequest = {
      employeeId: 7,
      type: LeaveType.Sick,
      startDate: '2026-04-10',
      endDate: '2026-04-10'
    };
    const created: LeaveRequest = { ...pendingRequest, ...payload, id: 2, days: 1 };
    let result: LeaveRequest | undefined;
    api.create(payload).subscribe((request) => (result = request));

    const req = http.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(created, { status: HttpStatusCode.Created, statusText: 'Created' });

    expect(result).toEqual(created);
  });

  it('approve() POSTs to the approve endpoint and returns the updated request', () => {
    const approved: LeaveRequest = { ...pendingRequest, status: LeaveStatus.Approved };
    let result: LeaveRequest | undefined;
    api.approve(pendingRequest.id).subscribe((request) => (result = request));

    const req = http.expectOne(`${baseUrl}/${pendingRequest.id}/approve`);
    expect(req.request.method).toBe('POST');
    req.flush(approved);

    expect(result).toEqual(approved);
  });

  it('approve() surfaces a 409 ProblemDetails as an error', () => {
    const problem: ProblemDetails = {
      title: 'Request already processed',
      status: HttpStatusCode.Conflict,
      detail: 'Leave request 1 is not pending.'
    };
    let error: ProblemDetails | undefined;
    api.approve(pendingRequest.id).subscribe({ error: (e) => (error = e.error) });

    http
      .expectOne(`${baseUrl}/${pendingRequest.id}/approve`)
      .flush(problem, { status: HttpStatusCode.Conflict, statusText: 'Conflict' });

    expect(error).toEqual(problem);
  });

  it('reject() POSTs to the reject endpoint and returns the updated request', () => {
    const rejected: LeaveRequest = { ...pendingRequest, status: LeaveStatus.Rejected };
    let result: LeaveRequest | undefined;
    api.reject(pendingRequest.id).subscribe((request) => (result = request));

    const req = http.expectOne(`${baseUrl}/${pendingRequest.id}/reject`);
    expect(req.request.method).toBe('POST');
    req.flush(rejected);

    expect(result).toEqual(rejected);
  });
});
