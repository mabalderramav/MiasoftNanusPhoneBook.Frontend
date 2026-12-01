import { HttpErrorResponse } from '@angular/common/http';

/** RFC 9457 problem details returned by the backend on errors. */
interface ProblemDetails {
  title?: string | null;
  detail?: string | null;
  status?: number | null;
  errors?: Record<string, string[]>;
}

/** True when the error is an HTTP 404 response. */
export function isNotFound(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 404;
}

/**
 * Turns any error (usually an HttpErrorResponse carrying ProblemDetails) into a message that can
 * be shown to the user.
 */
export function httpErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error.message : 'Unexpected error';
  }
  if (error.status === 0) {
    return 'Cannot reach the server. Check that the backend is running.';
  }
  const body = error.error as ProblemDetails | string | null;
  if (typeof body === 'string' && body.trim()) {
    return body;
  }
  if (body && typeof body === 'object') {
    const validation = body.errors ? Object.values(body.errors).flat() : [];
    if (validation.length) {
      return validation.join(' ');
    }
    if (body.detail) {
      return body.detail;
    }
    if (body.title) {
      return body.title;
    }
  }
  switch (error.status) {
    case 400:
      return 'The request is not valid.';
    case 401:
      return 'You are not authorized to do this.';
    case 404:
      return 'The record was not found.';
    case 409:
      return 'The record is in use or conflicts with another one.';
    default:
      return `Server error (${error.status}).`;
  }
}
