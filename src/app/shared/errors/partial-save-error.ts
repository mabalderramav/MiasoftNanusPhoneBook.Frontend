/**
 * Thrown by a form dialog's `persist()` when the entity was saved but a follow-up step failed
 * (e.g. the contact was saved but its photo upload was rejected). The dialog closes, since the entity
 * exists now and saving again would duplicate it, and the error is shown instead of the success
 * message.
 */
export class PartialSaveError extends Error {
  /**
   * @param message What was saved and what failed, shown before the reason.
   * @param reason The error of the step that failed (usually an HttpErrorResponse).
   */
  constructor(
    message: string,
    readonly reason: unknown,
  ) {
    super(message);
    this.name = 'PartialSaveError';
  }
}
