export enum LeaveType {
  Vacation = 0,
  Sick = 1,
  Unpaid = 2
}

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  [LeaveType.Vacation]: 'Vacation',
  [LeaveType.Sick]: 'Sick',
  [LeaveType.Unpaid]: 'Unpaid'
};
