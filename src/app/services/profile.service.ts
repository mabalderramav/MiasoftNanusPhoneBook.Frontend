import { Service } from '@angular/core';
import { GenericService } from './generic.service';
import { Profile } from '../model/profile';
import { environment } from '../../environments/environment';

/** CRUD operations for profiles (`/api/v1/profiles`). */
@Service()
export class ProfileService extends GenericService<Profile> {
  protected override url = `${environment.HOST}/api/v1/profiles`;
}
