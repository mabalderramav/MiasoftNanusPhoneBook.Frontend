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
  templateUrl: './form-dialog-shell.component.html',
  styleUrl: './form-dialog-shell.component.css',
})
export class FormDialogShellComponent {
  readonly title = input.required<string>();
  readonly icon = input('edit');
  readonly saveLabel = input('Save');
  readonly saving = input(false);
  readonly save = output<void>();
}
