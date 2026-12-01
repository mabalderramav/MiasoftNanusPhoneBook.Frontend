import { inject, Service } from '@angular/core';
import { LocationService } from '../services/location.service';
import { Location, LocationRequest } from '../model/location';
import { CrudStore } from './crud.store';

/**
 * LocationStore manages the state of location data in the application.
 * It is provided in root so the list is shared by the Location page, the Agenda form selects and
 * the navigation counts.
 */
@Service()
export class LocationStore extends CrudStore<Location, LocationRequest> {
  constructor() {
    super(inject(LocationService));
  }
}
