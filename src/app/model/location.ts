/** Location returned by `GET /api/v1/locations` (LocationDto). */
export interface Location {
  id: string;
  code: string;
  description: string;
}

/** Body for `POST` / `PUT /api/v1/locations` (CreateUpdateLocationDto). */
export type LocationRequest = Omit<Location, 'id'>;
