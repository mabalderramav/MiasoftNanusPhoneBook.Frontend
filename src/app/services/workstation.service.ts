import { Service } from '@angular/core';
import { GenericService } from './generic.service';
import { Workstation } from '../model/workstation';
import { environment } from '../../environments/environment';

/** CRUD operations for workstations (`/api/v1/workstations`). */
@Service()
export class WorkstationService extends GenericService<Workstation> {
  protected override url = `${environment.HOST}/api/v1/workstations`;
}
