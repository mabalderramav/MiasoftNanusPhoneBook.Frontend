import { Service } from '@angular/core';
import { GenericService } from './generic.service';
import { WorkArea } from '../model/work-area';
import { environment } from '../../environments/environment';

/** CRUD operations for work areas (`/api/v1/work-areas`). */
@Service()
export class WorkAreaService extends GenericService<WorkArea> {
  protected override url = `${environment.HOST}/api/v1/work-areas`;
}
