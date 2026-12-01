import { Service } from '@angular/core';
import { GenericService } from './generic.service';
import { Agenda, AgendaRequest } from '../model/agenda';
import { environment } from '../../environments/environment';

/** CRUD operations for agenda entries (`/api/v1/agendas`). */
@Service()
export class AgendaService extends GenericService<Agenda, AgendaRequest> {
  protected override url = `${environment.HOST}/api/v1/agendas`;

  /** URL of an entry's photo (`GET /api/v1/agendas/{id}/photo`). */
  photoUrl(id: string): string {
    return `${this.url}/${id}/photo`;
  }
}
