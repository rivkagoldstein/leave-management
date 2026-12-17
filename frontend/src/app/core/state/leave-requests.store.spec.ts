import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import { CreateLeaveRequest, LeaveRequest, LeaveStatus, LeaveType } from '../../models';
import { LeaveRequestsApi } from '../api/leave-requests.api';
import { AuthService } from '../auth/auth.service';
import { LeaveRequestsStore } from './leave-requests.store';

describe('LeaveRequestsStore', () => {
  const pending: LeaveRequest = {
    id: 1,
    employeeId: 7,
    employeeName: 'Dana Levi',
    type: LeaveType.Vacation,
    startDate: '2026-03-01',
    endDate: '2026-03-03',
    days: 3,
    status: LeaveStatus.Pending
  };
  const other: LeaveRequest = { ...pending, id: 2, employeeId: 8, employeeName: 'Yossi Cohen' };

  let api: jasmine.SpyObj<LeaveRequestsApi>;
  let store: LeaveRequestsStore;
  let loggedOut: Subject<void>;

  beforeEach(() => {
    api = jasmine.createSpyObj<LeaveRequestsApi>('LeaveRequestsApi', ['getAll', 'create', 'approve', 'reject']);
    loggedOut = new Subject<void>();
    TestBed.configureTestingModule({
      providers: [
        { provide: LeaveRequestsApi, useValue: api },
        { provide: AuthService, useValue: { loggedOut$: loggedOut.asObservable() } }
      ]
    });
    store = TestBed.inject(LeaveRequestsStore);
  });

  function seed(requests: LeaveRequest[]): void {
    api.getAll.and.returnValue(of(requests));
    store.load();
  }

  describe('load()', () => {
    it('exposes loading while the request is in flight, then the requests', () => {
      const response = new Subject<LeaveRequest[]>();
      api.getAll.and.returnValue(response);

      store.load();
      expect(store.loading()).toBeTrue();

      response.next([pending]);
      response.complete();
      expect(store.loading()).toBeFalse();
      expect(store.requests()).toEqual([pending]);
      expect(store.error()).toBeNull();
    });

    it('exposes an error message when loading fails', () => {
      api.getAll.and.returnValue(throwError(() => new Error('offline')));

      store.load();

      expect(store.loading()).toBeFalse();
      expect(store.error()).toEqual(jasmine.any(String));
    });
  });

  describe('create()', () => {
    it('appends the created request without reloading', () => {
      seed([pending]);
      const payload: CreateLeaveRequest = {
        employeeId: 8,
        type: LeaveType.Sick,
        startDate: '2026-04-10',
        endDate: '2026-04-10'
      };
      const created: LeaveRequest = { ...other, ...payload, days: 1 };
      api.create.and.returnValue(of(created));

      store.create(payload).subscribe();

      expect(api.create).toHaveBeenCalledOnceWith(payload);
      expect(api.getAll).toHaveBeenCalledTimes(1);
      expect(store.requests()).toEqual([pending, created]);
    });
  });

  describe('approve()', () => {
    it('replaces only the affected row with the server response', () => {
      seed([pending, other]);
      const approved: LeaveRequest = { ...pending, status: LeaveStatus.Approved };
      api.approve.and.returnValue(of(approved));

      store.approve(pending.id).subscribe();

      expect(store.requests()).toEqual([approved, other]);
      expect(store.requests()[1]).toBe(other);
      expect(api.getAll).toHaveBeenCalledTimes(1);
    });

    it('marks only that request as pending while the call is in flight', () => {
      seed([pending, other]);
      const response = new Subject<LeaveRequest>();
      api.approve.and.returnValue(response);

      store.approve(pending.id).subscribe();
      expect(store.pendingIds().has(pending.id)).toBeTrue();
      expect(store.pendingIds().has(other.id)).toBeFalse();

      response.next({ ...pending, status: LeaveStatus.Approved });
      response.complete();
      expect(store.pendingIds().size).toBe(0);
    });

    it('keeps the row, clears pending and surfaces a 409 to the caller', () => {
      seed([pending]);
      const conflict = new HttpErrorResponse({ status: HttpStatusCode.Conflict });
      api.approve.and.returnValue(throwError(() => conflict));
      let error: unknown;

      store.approve(pending.id).subscribe({ error: (e: unknown) => (error = e) });

      expect(error).toBe(conflict);
      expect(store.requests()).toEqual([pending]);
      expect(store.pendingIds().size).toBe(0);
    });
  });

  describe('reject()', () => {
    it('replaces the row with the rejected request and clears pending', () => {
      seed([pending, other]);
      const rejected: LeaveRequest = { ...pending, status: LeaveStatus.Rejected };
      api.reject.and.returnValue(of(rejected));

      store.reject(pending.id).subscribe();

      expect(api.reject).toHaveBeenCalledOnceWith(pending.id);
      expect(store.requests()).toEqual([rejected, other]);
      expect(store.pendingIds().size).toBe(0);
    });
  });

  describe('on logout', () => {
    it('clears the requests, errors and in-flight decisions', () => {
      seed([pending, other]);
      api.approve.and.returnValue(new Subject<LeaveRequest>());
      store.approve(pending.id).subscribe();

      loggedOut.next();

      expect(store.requests()).toEqual([]);
      expect(store.error()).toBeNull();
      expect(store.loading()).toBeFalse();
      expect(store.pendingIds().size).toBe(0);
    });

    it('ignores a load response that arrives after logout', () => {
      const response = new Subject<LeaveRequest[]>();
      api.getAll.and.returnValue(response);
      store.load();

      loggedOut.next();
      response.next([pending]);

      expect(store.requests()).toEqual([]);
      expect(store.loading()).toBeFalse();
    });
  });
});
