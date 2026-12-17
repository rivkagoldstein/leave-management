import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

import { ProblemDetails } from '../models';
import { FORBIDDEN_MESSAGE, GENERIC_ERROR_MESSAGE, SIGN_IN_AGAIN_MESSAGE } from '../shared/http/server-error-messages';
import { ALREADY_PROCESSED_MESSAGE, NOT_FOUND_MESSAGE, decisionErrorMessage } from './decision-error-message';

describe('decisionErrorMessage', () => {
  function httpError(status: number, error: unknown = null): HttpErrorResponse {
    return new HttpErrorResponse({ status, error });
  }

  function problem(status: HttpStatusCode, detail: string): ProblemDetails {
    return { title: 'Error', status, detail };
  }

  it('shows the server detail for a 409', () => {
    const body = problem(HttpStatusCode.Conflict, 'Leave request 3 was already approved.');
    expect(decisionErrorMessage(httpError(HttpStatusCode.Conflict, body))).toBe('Leave request 3 was already approved.');
  });

  it('falls back to the fixed message for a 409 without detail', () => {
    expect(decisionErrorMessage(httpError(HttpStatusCode.Conflict))).toBe(ALREADY_PROCESSED_MESSAGE);
  });

  it('shows the server detail for a 400 (balance no longer fits)', () => {
    const body = problem(HttpStatusCode.BadRequest, 'Not enough vacation balance.');
    expect(decisionErrorMessage(httpError(HttpStatusCode.BadRequest, body))).toBe('Not enough vacation balance.');
  });

  it('maps a 404 to the not-found message', () => {
    expect(decisionErrorMessage(httpError(HttpStatusCode.NotFound))).toBe(NOT_FOUND_MESSAGE);
  });

  it('asks the user to sign in again on a 401', () => {
    expect(decisionErrorMessage(httpError(HttpStatusCode.Unauthorized))).toBe(SIGN_IN_AGAIN_MESSAGE);
  });

  it('shows the server detail for a 403 (own request)', () => {
    const body = problem(HttpStatusCode.Forbidden, "You can't decide on your own leave request.");
    expect(decisionErrorMessage(httpError(HttpStatusCode.Forbidden, body))).toBe(
      "You can't decide on your own leave request."
    );
  });

  it('falls back to the permission message for a 403 without detail', () => {
    expect(decisionErrorMessage(httpError(HttpStatusCode.Forbidden))).toBe(FORBIDDEN_MESSAGE);
  });

  it('uses the generic message for anything else', () => {
    expect(decisionErrorMessage(httpError(HttpStatusCode.InternalServerError))).toBe(GENERIC_ERROR_MESSAGE);
    expect(decisionErrorMessage(httpError(0, new ProgressEvent('error')))).toBe(GENERIC_ERROR_MESSAGE);
    expect(decisionErrorMessage(new Error('boom'))).toBe(GENERIC_ERROR_MESSAGE);
  });
});
