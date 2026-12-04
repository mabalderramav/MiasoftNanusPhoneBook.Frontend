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

  /** Shows an error message extracted from an HTTP error (or any error). */
  error(error: unknown) {
    this.snackBar.open(httpErrorMessage(error), 'Close', {
      duration: 6000,
      politeness: 'assertive',
    });
  }
}
