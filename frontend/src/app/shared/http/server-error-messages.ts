import { HttpErrorResponse } from '@angular/common/http';

import { ProblemDetails, ValidationProblemDetails } from '../../models';

export const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';

function isProblemDetails(body: unknown): body is ProblemDetails {
  return typeof body === 'object' && body !== null && 'status' in body;
}

function isValidationProblemDetails(body: unknown): body is ValidationProblemDetails {
  return isProblemDetails(body) && 'errors' in body && typeof body.errors === 'object' && body.errors !== null;
}

/** Turns an API error into user-facing messages: validation errors, else `detail`, else a generic message. */
export function serverErrorMessages(error: unknown): string[] {
  const body: unknown = error instanceof HttpErrorResponse ? error.error : null;

  if (isValidationProblemDetails(body)) {
    const messages = Object.values(body.errors).flat();
    if (messages.length > 0) {
      return messages;
    }
  }
  if (isProblemDetails(body) && body.detail) {
    return [body.detail];
  }
  return [GENERIC_ERROR_MESSAGE];
}
