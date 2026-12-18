import { inject, Service } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { httpErrorMessage } from '../errors/http-error';

/** Thin wrapper over MatSnackBar for success and error feedback. */
@Service()
export class NotifyService {
  private readonly snackBar = inject(MatSnackBar);

  /** Shows a short confirmation message. */
  success(message: string) {
    this.snackBar.open(message, 'OK', { duration: 3000 });
  }

  /**
   * Shows an error message extracted from an HTTP error (or any error), optionally preceded by
   * `context` ("Contact saved, but the photo could not be updated: …").
   */
  error(error: unknown, context?: string) {
    const message = httpErrorMessage(error);
    this.snackBar.open(context ? `${context}: ${message}` : message, 'Close', {
      duration: 6000,
      politeness: 'assertive',
    });
  }
}
