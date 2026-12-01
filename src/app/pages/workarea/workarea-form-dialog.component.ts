import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { WORK_AREA_SUGGESTIONS, WorkArea } from '../../model/work-area';
import { WorkAreaStore } from '../../store/work-area.store';
import { EntityFormDialog } from '../../shared/form-dialog/entity-form-dialog';
import { FormDialogShellComponent } from '../../shared/form-dialog/form-dialog-shell.component';
import { emptyToNull, nullToEmpty } from '../../shared/text';

interface WorkAreaModel {
  code: string;
  name: string;
  description: string;
}

/** Create / edit dialog for a work area. Picking a suggested code fills an empty name. */
@Component({
  selector: 'app-workarea-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, MatFormFieldModule, MatInputModule, FormDialogShellComponent],
  template: `
    <app-form-dialog-shell
      [title]="isEdit ? 'Edit work area' : 'New work area'"
      icon="domain"
      [saveLabel]="isEdit ? 'Save changes' : 'Create work area'"
      [saving]="saving()"
      (save)="save()">
      <div class="form-grid">
        <mat-form-field>
          <mat-label>Code</mat-label>
          <input matInput [formField]="form.code" list="work-area-code-options" placeholder="RRHH" (change)="suggestName()" />
          <datalist id="work-area-code-options">
            @for (option of suggestions; track option.code) {
              <option [value]="option.code">{{ option.name }}</option>
            }
          </datalist>
          <mat-error>Code is required</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Name</mat-label>
          <input matInput [formField]="form.name" placeholder="Recursos Humanos" />
          <mat-error>Name is required</mat-error>
        </mat-form-field>
        <mat-form-field class="full">
          <mat-label>Description</mat-label>
          <textarea matInput [formField]="form.description" rows="3"></textarea>
        </mat-form-field>
      </div>
    </app-form-dialog-shell>
  `,
})
export class WorkareaFormDialogComponent extends EntityFormDialog<WorkArea, WorkAreaModel> {
  private readonly store = inject(WorkAreaStore);
  protected readonly suggestions = WORK_AREA_SUGGESTIONS;

  protected readonly model = signal<WorkAreaModel>({
    code: this.item?.code ?? '',
    name: this.item?.name ?? '',
    description: nullToEmpty(this.item?.description),
  });

  protected readonly form = form(this.model, (path) => {
    required(path.code);
    required(path.name);
  });

  /** Fills the name from the suggestion list when the code matches and the name is empty. */
  protected suggestName() {
    const { code, name } = this.model();
    const match = this.suggestions.find((option) => option.code === code.trim().toUpperCase());
    if (match && !name.trim()) {
      this.model.update((model) => ({ ...model, name: match.name }));
    }
  }

  protected persist() {
    const body = {
      code: this.model().code.trim(),
      name: this.model().name.trim(),
      description: emptyToNull(this.model().description),
    };
    return this.item ? this.store.update(this.item.id, body) : this.store.create(body);
  }
}
