import { inject, Service } from '@angular/core';
import { WorkAreaService } from '../services/work-area.service';
import { WorkArea, WorkAreaRequest } from '../model/work-area';
import { CrudStore } from './crud.store';

/** Shared state for work areas. */
@Service()
export class WorkAreaStore extends CrudStore<WorkArea, WorkAreaRequest> {
  constructor() {
    super(inject(WorkAreaService));
  }
}
