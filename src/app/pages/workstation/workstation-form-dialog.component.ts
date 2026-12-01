import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Workstation } from '../../model/workstation';
import { WorkstationStore } from '../../store/workstation.store';
import { WorkAreaStore } from '../../store/work-area.store';
import { EntityFormDialog } from '../../shared/form-dialog/entity-form-dialog';
import { FormDialogShellComponent } from '../../shared/form-dialog/form-dialog-shell.component';
import { emptyToNull, nullToEmpty } from '../../shared/text';

interface WorkstationModel {
  code: string;
  name: string;
  description: string;
  workAreaId: string;
}

/** Create / edit dialog for a workstation. */
@Component({
  selector: 'app-workstation-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, MatFormFieldModule, MatInputModule, MatSelectModule, FormDialogShellComponent],
  template: `
    <app-form-dialog-shell
      [title]="isEdit ? 'Edit workstation' : 'New workstation'"
      icon="desk"
      [saveLabel]="isEdit ? 'Save changes' : 'Create workstation'"
      [saving]="saving()"
      (save)="save()">
      <div class="form-grid">
        <mat-form-field>
          <mat-label>Code</mat-label>
          <input matInput [formField]="form.code" placeholder="WS-TEC-03" />
          <mat-error>Code is required</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Name</mat-label>
          <input matInput [formField]="form.name" />
          <mat-error>Name is required</mat-error>
        </mat-form-field>
        <mat-form-field class="full">
          <mat-label>Work area</mat-label>
          <mat-select [formField]="form.workAreaId">
            @for (area of workAreas.$items(); track area.id) {
              <mat-option [value]="area.id">{{ area.code }} — {{ area.name }}</mat-option>
            }
          </mat-select>
          @if (!workAreas.$count()) {
            <mat-hint>No work areas yet. Create one first.</mat-hint>
          }
          <mat-error>Work area is required</mat-error>
        </mat-form-field>
        <mat-form-field class="full">
          <mat-label>Description</mat-label>
          <textarea matInput [formField]="form.description" rows="3"></textarea>
        </mat-form-field>
      </div>
    </app-form-dialog-shell>
  `,
})
export class WorkstationFormDialogComponent extends EntityFormDialog<Workstation, WorkstationModel> {
  private readonly store = inject(WorkstationStore);
  protected readonly workAreas = inject(WorkAreaStore);

  protected readonly model = signal<WorkstationModel>({
    code: this.item?.code ?? '',
    name: this.item?.name ?? '',
    description: nullToEmpty(this.item?.description),
    workAreaId: this.item?.workAreaId ?? '',
  });

  protected readonly form = form(this.model, (path) => {
    required(path.code);
    required(path.name);
    required(path.workAreaId);
  });

  protected persist() {
    const model = this.model();
    const body = {
      code: model.code.trim(),
      name: model.name.trim(),
      description: emptyToNull(model.description),
      workAreaId: model.workAreaId,
    };
    return this.item ? this.store.update(this.item.id, body) : this.store.create(body);
  }
}
