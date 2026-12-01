import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * Chrome shared by every entity form dialog: title, required-fields hint, projected fields and
 * Cancel / Save actions. Pressing Enter in a field submits.
 */
@Component({
  selector: 'app-form-dialog-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <form novalidate (submit)="$event.preventDefault(); save.emit()">
      <h2 mat-dialog-title>
        <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>
        {{ title() }}
      </h2>
      <mat-dialog-content>
        <p class="hint">Fields marked * are required.</p>
        <ng-content />
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Cancel</button>
        <button matButton="filled" type="submit" [disabled]="saving()">
          {{ saving() ? 'Saving…' : saveLabel() }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    :host,
    form {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    h2 {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    mat-dialog-content {
      flex: 1;
    }
    .hint {
      margin: 0 0 16px;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class FormDialogShellComponent {
  readonly title = input.required<string>();
  readonly icon = input('edit');
  readonly saveLabel = input('Save');
  readonly saving = input(false);
  readonly save = output<void>();
}
