import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

import { ProblemDetails, ValidationProblemDetails } from '../../models';
import {
  FORBIDDEN_MESSAGE,
  GENERIC_ERROR_MESSAGE,
  SIGN_IN_AGAIN_MESSAGE,
  serverErrorMessages
} from './server-error-messages';

describe('serverErrorMessages', () => {
  function httpError(status: number, error: unknown): HttpErrorResponse {
    return new HttpErrorResponse({ status, error });
  }

  it('flattens the errors dictionary of a ValidationProblemDetails', () => {
    const body: ValidationProblemDetails = {
      title: 'One or more validation errors occurred.',
      status: HttpStatusCode.BadRequest,
      errors: { StartDate: ['Start date is required.'], Type: ['Invalid leave type.'] }
    };

    expect(serverErrorMessages(httpError(HttpStatusCode.BadRequest, body))).toEqual([
      'Start date is required.',
      'Invalid leave type.'
    ]);
  });

  it('returns the detail of a 400 ProblemDetails (insufficient balance)', () => {
    const body: ProblemDetails = {
      title: 'Insufficient balance',
      status: HttpStatusCode.BadRequest,
      detail: 'Only 2 vacation days remain.'
    };

    expect(serverErrorMessages(httpError(HttpStatusCode.BadRequest, body))).toEqual(['Only 2 vacation days remain.']);
  });

  it('returns the detail of a 409 ProblemDetails (overlapping request)', () => {
    const body: ProblemDetails = {
      title: 'Overlapping request',
      status: HttpStatusCode.Conflict,
      detail: 'The employee already has a request between 2026-03-01 and 2026-03-03.'
    };

    expect(serverErrorMessages(httpError(HttpStatusCode.Conflict, body))).toEqual([
      'The employee already has a request between 2026-03-01 and 2026-03-03.'
    ]);
  });

  it('asks the user to sign in again on a 401, whatever the body says', () => {
    const body: ProblemDetails = { title: 'Unauthorized', status: HttpStatusCode.Unauthorized, detail: 'Token expired.' };

    expect(serverErrorMessages(httpError(HttpStatusCode.Unauthorized, body))).toEqual([SIGN_IN_AGAIN_MESSAGE]);
  });

  it('returns the detail of a 403, else the permission message', () => {
    const body: ProblemDetails = {
      title: 'Forbidden',
      status: HttpStatusCode.Forbidden,
      detail: 'Employees can only create leave requests for themselves.'
    };

    expect(serverErrorMessages(httpError(HttpStatusCode.Forbidden, body))).toEqual([
      'Employees can only create leave requests for themselves.'
    ]);
    expect(serverErrorMessages(httpError(HttpStatusCode.Forbidden, null))).toEqual([FORBIDDEN_MESSAGE]);
  });

  it('falls back to a generic message when there is no usable body', () => {
    expect(serverErrorMessages(httpError(HttpStatusCode.InternalServerError, null))).toEqual([GENERIC_ERROR_MESSAGE]);
    expect(serverErrorMessages(httpError(0, new ProgressEvent('error')))).toEqual([GENERIC_ERROR_MESSAGE]);
    expect(serverErrorMessages(new Error('boom'))).toEqual([GENERIC_ERROR_MESSAGE]);
  });
});
