import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import { CreateLeaveRequest, LeaveRequest, LeaveStatus, LeaveType } from '../../models';
import { LeaveRequestsApi } from '../api/leave-requests.api';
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

  beforeEach(() => {
    api = jasmine.createSpyObj<LeaveRequestsApi>('LeaveRequestsApi', ['getAll', 'create', 'approve']);
    TestBed.configureTestingModule({
      providers: [{ provide: LeaveRequestsApi, useValue: api }]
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
  });
});
