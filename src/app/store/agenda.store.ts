import { inject, Service } from '@angular/core';
import { AgendaService } from '../services/agenda.service';
import { Agenda, AgendaRequest } from '../model/agenda';
import { CrudStore } from './crud.store';

/** Shared state for agenda entries. */
@Service()
export class AgendaStore extends CrudStore<Agenda, AgendaRequest> {
  private readonly agendaService = inject(AgendaService);

  constructor() {
    super(inject(AgendaService));
  }

  /** URL of an entry's photo. */
  photoUrl(id: string): string {
    return this.agendaService.photoUrl(id);
  }
}
