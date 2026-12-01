import { inject, Service } from '@angular/core';
import { WorkstationService } from '../services/workstation.service';
import { Workstation, WorkstationRequest } from '../model/workstation';
import { CrudStore } from './crud.store';

/** Shared state for workstations. */
@Service()
export class WorkstationStore extends CrudStore<Workstation, WorkstationRequest> {
  constructor() {
    super(inject(WorkstationService));
  }
}
