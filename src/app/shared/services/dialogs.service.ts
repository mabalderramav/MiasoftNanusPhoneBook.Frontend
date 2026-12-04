import { inject, Service, Type } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialogComponent, ConfirmDialogData } from '../confirm-dialog/confirm-dialog.component';
import { ViewportService } from './viewport.service';

/** Data passed to every entity form dialog. `item` is undefined when creating. */
export interface FormDialogData<T> {
  item?: T;
}

/** Opens entity form dialogs (full screen on phones) and delete confirmations. */
@Service()
export class DialogsService {
  private readonly dialog = inject(MatDialog);
  private readonly viewport = inject(ViewportService);

  /** Opens a form dialog. Resolves `true` when the dialog saved successfully. */
  async openForm<T>(component: Type<unknown>, data: FormDialogData<T>): Promise<boolean> {
    const phone = this.viewport.$isPhone();
    const ref = this.dialog.open(component, {
      data,
      autoFocus: 'first-tabbable',
      width: phone ? '100vw' : 'min(720px, calc(100vw - 32px))',
      maxWidth: phone ? '100vw' : '720px',
      height: phone ? '100%' : undefined,
      panelClass: phone ? 'pb-dialog-fullscreen' : undefined,
    });
    return (await firstValueFrom(ref.afterClosed())) === true;
  }

  /** Asks the user to confirm a delete. Resolves `true` when confirmed. */
  async confirmDelete(entityName: string, description: string): Promise<boolean> {
    const ref = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        data: {
          title: `Delete ${entityName}?`,
          message: `"${description}" will be deleted permanently.`,
        },
        width: 'min(420px, calc(100vw - 32px))',
      },
    );
    return (await firstValueFrom(ref.afterClosed())) === true;
  }
}
