import { LeaveStatus } from './leave-status';
import { LeaveType } from './leave-type';

export interface LeaveRequest {
  id: number;
  employeeId: number;
  employeeName: string;
  type: LeaveType;
  /** ISO date string. */
  startDate: string;
  /** ISO date string. */
  endDate: string;
  days: number;
  status: LeaveStatus;
}

export interface CreateLeaveRequest {
  employeeId: number;
  type: LeaveType;
  /** Formatted as yyyy-MM-dd. */
  startDate: string;
  /** Formatted as yyyy-MM-dd. */
  endDate: string;
}
