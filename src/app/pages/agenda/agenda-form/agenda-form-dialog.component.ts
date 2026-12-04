import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { email, form, FormField, required } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Agenda, AgendaRequest, toAgendaRequest } from '../../../model/agenda';
import { AgendaStore } from '../../../store/agenda.store';
import { LocationStore } from '../../../store/location.store';
import { UserStore } from '../../../store/user.store';
import { WorkstationStore } from '../../../store/workstation.store';
import { EntityFormDialog } from '../../../shared/form-dialog/entity-form-dialog';
import { FormDialogShellComponent } from '../../../shared/form-dialog/form-dialog-shell.component';
import { emptyToNull, nullToEmpty } from '../../../shared/commons/text';

/** Form model: same shape as AgendaRequest but without nulls. */
interface AgendaModel {
  code: string;
  fullName: string;
  email: string;
  enabled: boolean;
  imagePath: string;
  directLine: string;
  internal: string;
  corporate: string;
  directAccess: string;
  workstationId: string;
  locationId: string;
  userIdCreated: string;
}

function toModel(request: AgendaRequest | undefined): AgendaModel {
  return {
    code: request?.code ?? '',
    fullName: request?.fullName ?? '',
    email: request?.email ?? '',
    enabled: request?.enabled ?? true,
    imagePath: nullToEmpty(request?.imagePath),
    directLine: nullToEmpty(request?.directLine),
    internal: nullToEmpty(request?.internal),
    corporate: nullToEmpty(request?.corporate),
    directAccess: nullToEmpty(request?.directAccess),
    workstationId: request?.workstationId ?? '',
    locationId: request?.locationId ?? '',
    userIdCreated: request?.userIdCreated ?? '',
  };
}

/**
 * Create / edit dialog for an agenda entry. The backend returns relations as embedded objects but
 * expects their ids on save, so the item is mapped with `toAgendaRequest` first.
 */
@Component({
  selector: 'app-agenda-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    FormDialogShellComponent,
  ],
  templateUrl: './agenda-form-dialog.component.html',
})
export class AgendaFormDialogComponent extends EntityFormDialog<Agenda, AgendaModel> {
  private readonly store = inject(AgendaStore);
  protected readonly workstations = inject(WorkstationStore);
  protected readonly locations = inject(LocationStore);
  protected readonly users = inject(UserStore);

  protected readonly model = signal<AgendaModel>(
    toModel(this.item ? toAgendaRequest(this.item) : undefined),
  );

  protected readonly form = form(this.model, (path) => {
    required(path.code, { message: 'Code is required' });
    required(path.fullName, { message: 'Full name is required' });
    required(path.email, { message: 'Email is required' });
    email(path.email, { message: 'Enter a valid email' });
    required(path.workstationId, { message: 'Workstation is required' });
    required(path.locationId, { message: 'Location is required' });
    required(path.userIdCreated, { message: 'Choose who registers this contact' });
  });

  protected persist() {
    const model = this.model();
    const body: AgendaRequest = {
      code: model.code.trim(),
      fullName: model.fullName.trim(),
      email: model.email.trim(),
      enabled: model.enabled,
      imagePath: emptyToNull(model.imagePath),
      directLine: emptyToNull(model.directLine),
      internal: emptyToNull(model.internal),
      corporate: emptyToNull(model.corporate),
      directAccess: emptyToNull(model.directAccess),
      workstationId: model.workstationId,
      locationId: model.locationId,
      userIdCreated: model.userIdCreated,
    };
    return this.item ? this.store.update(this.item.id, body) : this.store.create(body);
  }
}
