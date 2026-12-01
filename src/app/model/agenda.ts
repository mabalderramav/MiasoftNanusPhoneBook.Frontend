import { Location } from './location';
import { UserSummary } from './user';
import { Workstation } from './workstation';

/** Agenda entry returned by `GET /api/v1/agendas` (AgendaDto). Relations are embedded. */
export interface Agenda {
  id: string;
  code: string;
  fullName: string;
  email: string;
  enabled: boolean;
  imagePath: string | null;
  directLine: string | null;
  internal: string | null;
  corporate: string | null;
  directAccess: string | null;
  workstation: Workstation;
  location: Location;
  userCreated: UserSummary;
}

/** Body for `POST` / `PUT /api/v1/agendas` (CreateUpdateAgendaDto). Relations are sent as ids. */
export interface AgendaRequest {
  code: string;
  fullName: string;
  email: string;
  enabled: boolean;
  imagePath: string | null;
  directLine: string | null;
  internal: string | null;
  corporate: string | null;
  directAccess: string | null;
  workstationId: string;
  locationId: string;
  userIdCreated: string;
}

/** Maps the read model to the write model (used when editing an existing entry). */
export function toAgendaRequest(agenda: Agenda): AgendaRequest {
  return {
    code: agenda.code,
    fullName: agenda.fullName,
    email: agenda.email,
    enabled: agenda.enabled,
    imagePath: agenda.imagePath,
    directLine: agenda.directLine,
    internal: agenda.internal,
    corporate: agenda.corporate,
    directAccess: agenda.directAccess,
    workstationId: agenda.workstation?.id ?? '',
    locationId: agenda.location?.id ?? '',
    userIdCreated: agenda.userCreated?.id ?? '',
  };
}
