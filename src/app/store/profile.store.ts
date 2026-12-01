import { inject, Service } from '@angular/core';
import { ProfileService } from '../services/profile.service';
import { Profile, ProfileRequest } from '../model/profile';
import { CrudStore } from './crud.store';

/** Shared state for profiles. */
@Service()
export class ProfileStore extends CrudStore<Profile, ProfileRequest> {
  constructor() {
    super(inject(ProfileService));
  }
}
