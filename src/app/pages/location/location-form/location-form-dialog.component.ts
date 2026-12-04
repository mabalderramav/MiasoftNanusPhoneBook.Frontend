import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Location, LocationRequest } from '../../../model/location';
import { LocationStore } from '../../../store/location.store';
import { EntityFormDialog } from '../../../shared/form-dialog/entity-form-dialog';
import { FormDialogShellComponent } from '../../../shared/form-dialog/form-dialog-shell.component';

/** Create / edit dialog for a location. */
@Component({
  selector: 'app-location-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, MatFormFieldModule, MatInputModule, FormDialogShellComponent],
  templateUrl: './location-form-dialog.component.html',
})
export class LocationFormDialogComponent extends EntityFormDialog<Location, LocationRequest> {
  private readonly store = inject(LocationStore);

  protected readonly $model = signal<LocationRequest>({
    code: this.item?.code ?? '',
    description: this.item?.description ?? '',
  });

  protected readonly form = form(this.$model, (path) => {
    required(path.code);
    required(path.description);
  });

  protected persist() {
    const body: LocationRequest = {
      code: this.$model().code.trim(),
      description: this.$model().description.trim(),
    };
    return this.item ? this.store.update(this.item.id, body) : this.store.create(body);
  }
}
