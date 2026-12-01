/** Workstation returned by `GET /api/v1/workstations` (WorkstationDto). */
export interface Workstation {
  id: string;
  code: string;
  name: string;
  description: string | null;
  workAreaId: string;
}

/** Body for `POST` / `PUT /api/v1/workstations` (CreateUpdateWorkstationDto). */
export type WorkstationRequest = Omit<Workstation, 'id'>;
