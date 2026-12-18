import { Directive, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FieldTree, submit } from '@angular/forms/signals';
import { FormDialogData } from '../services/dialogs.service';
import { NotifyService } from '../services/notify.service';
import { PartialSaveError } from '../errors/partial-save-error';

/**
 * Base class for entity form dialogs. Subclasses define the Signal Forms `form` and `persist()`;
 * `save()` validates, persists, shows backend errors and closes the dialog with `true` on success.
 * When `persist()` throws a `PartialSaveError`, the dialog closes with `false` (no success message)
 * and shows that error.
 */
@Directive()
export abstract class EntityFormDialog<T, TModel> {
  protected readonly data = inject<FormDialogData<T>>(MAT_DIALOG_DATA);
  protected readonly dialogRef = inject<MatDialogRef<unknown, boolean>>(MatDialogRef);
  protected readonly notify = inject(NotifyService);

  /** The item being edited, or undefined when creating. */
  protected readonly item: T | undefined = this.data?.item;
  protected readonly isEdit = !!this.item;
  protected readonly saving = signal(false);

  protected abstract readonly form: FieldTree<TModel>;

  /** Sends the form value to the backend (create or update). */
  protected abstract persist(): Promise<unknown>;

  async save() {
    if (this.saving()) {
      return;
    }
    await submit(this.form, async () => {
      this.saving.set(true);
      try {
        await this.persist();
        this.dialogRef.close(true);
      } catch (error) {
        if (error instanceof PartialSaveError) {
          this.dialogRef.close(false);
          this.notify.error(error.reason, error.message);
        } else {
          this.notify.error(error);
        }
      } finally {
        this.saving.set(false);
      }
      return undefined;
    });
  }
}
