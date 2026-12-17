import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

import { ProblemDetails, ValidationProblemDetails } from '../../models';

export const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
export const SIGN_IN_AGAIN_MESSAGE = 'Please sign in again.';
export const FORBIDDEN_MESSAGE = "You don't have permission to do this.";

function isProblemDetails(body: unknown): body is ProblemDetails {
  return typeof body === 'object' && body !== null && 'status' in body;
}

function isValidationProblemDetails(body: unknown): body is ValidationProblemDetails {
  return isProblemDetails(body) && 'errors' in body && typeof body.errors === 'object' && body.errors !== null;
}

/** The non-empty `detail` of a ProblemDetails error body, if there is one. */
export function problemDetail(error: HttpErrorResponse): string | null {
  const body: unknown = error.error;
  if (typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string' && body.detail) {
    return body.detail;
  }
  return null;
}

/**
 * Message for a 401/403, or null for any other error.
 * A 401 body is never shown: the interceptor has already signed the user out.
 */
export function authErrorMessage(error: HttpErrorResponse): string | null {
  switch (error.status) {
    case HttpStatusCode.Unauthorized:
      return SIGN_IN_AGAIN_MESSAGE;
    case HttpStatusCode.Forbidden:
      return problemDetail(error) ?? FORBIDDEN_MESSAGE;
    default:
      return null;
  }
}

/** Turns an API error into user-facing messages: auth errors, validation errors, else `detail`, else a generic message. */
export function serverErrorMessages(error: unknown): string[] {
  if (!(error instanceof HttpErrorResponse)) {
    return [GENERIC_ERROR_MESSAGE];
  }

  const authMessage = authErrorMessage(error);
  if (authMessage !== null) {
    return [authMessage];
  }

  const body: unknown = error.error;
  if (isValidationProblemDetails(body)) {
    const messages = Object.values(body.errors).flat();
    if (messages.length > 0) {
      return messages;
    }
  }
  return [problemDetail(error) ?? GENERIC_ERROR_MESSAGE];
}
