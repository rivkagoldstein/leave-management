import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

import { GENERIC_ERROR_MESSAGE, authErrorMessage, problemDetail } from '../shared/http/server-error-messages';

export const ALREADY_PROCESSED_MESSAGE = 'This request has already been processed';
export const NOT_FOUND_MESSAGE = 'Request not found';

/** Snackbar text for a failed approve/reject: the server's explanation when it gives one, else a fixed message. */
export function decisionErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return GENERIC_ERROR_MESSAGE;
  }
  switch (error.status) {
    case HttpStatusCode.Unauthorized:
    case HttpStatusCode.Forbidden:
      return authErrorMessage(error) ?? GENERIC_ERROR_MESSAGE;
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
