import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

import { GENERIC_ERROR_MESSAGE } from '../shared/http/server-error-messages';

export const ALREADY_PROCESSED_MESSAGE = 'This request has already been processed';
export const NOT_FOUND_MESSAGE = 'Request not found';

function problemDetail(error: HttpErrorResponse): string | null {
  const body: unknown = error.error;
  if (typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string' && body.detail) {
    return body.detail;
  }
  return null;
}

/** Snackbar text for a failed approve/reject: the server's explanation when it gives one, else a fixed message. */
export function decisionErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return GENERIC_ERROR_MESSAGE;
  }
  switch (error.status) {
    case HttpStatusCode.NotFound:
      return NOT_FOUND_MESSAGE;
    case HttpStatusCode.Conflict:
      return problemDetail(error) ?? ALREADY_PROCESSED_MESSAGE;
    case HttpStatusCode.BadRequest:
      return problemDetail(error) ?? GENERIC_ERROR_MESSAGE;
    default:
      return GENERIC_ERROR_MESSAGE;
  }
}
