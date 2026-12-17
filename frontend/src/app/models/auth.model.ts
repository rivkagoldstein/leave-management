export enum Role {
  Employee = 'Employee',
  Manager = 'Manager'
}

export interface AuthUser {
  employeeId: number;
  name: string;
  role: Role;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  /** ISO date-time after which the token is rejected by the server. */
  expiresAt: string;
  user: AuthUser;
}
