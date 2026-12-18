import { Location } from './location';
import { PageFilters, PageSort } from './paged-response';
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

/** Largest photo the backend accepts (`PUT /api/v1/agendas/{id}/photo`): 2 MB. */
export const AGENDA_PHOTO_MAX_BYTES = 2 * 1024 * 1024;

/** File extensions the backend accepts for a photo. It checks the file name, not the MIME type. */
export const AGENDA_PHOTO_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

/** Value for the `accept` attribute of the photo file input. */
export const AGENDA_PHOTO_ACCEPT = [
  ...AGENDA_PHOTO_EXTENSIONS,
  'image/jpeg',
  'image/png',
  'image/webp',
].join(',');

/**
 * Checks a photo against the backend rules before uploading it.
 * Returns a user-facing error message, or null when the file can be uploaded.
 */
export function validateAgendaPhoto(file: { name: string; size: number }): string | null {
  const dot = file.name.lastIndexOf('.');
  const extension = dot >= 0 ? file.name.slice(dot).toLowerCase() : '';
  if (!(AGENDA_PHOTO_EXTENSIONS as readonly string[]).includes(extension)) {
    return 'Choose a JPG, PNG or WebP image.';
  }
  if (file.size <= 0) {
    return 'The file is empty.';
  }
  if (file.size > AGENDA_PHOTO_MAX_BYTES) {
    return 'The photo is larger than 2 MB.';
  }
  return null;
}

/** What to do with a contact's photo when the form is saved. */
export type PhotoChange = { kind: 'keep' } | { kind: 'upload'; file: File } | { kind: 'remove' };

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

/** Quick filter that shows every entry. */
export const AGENDA_FILTER_ALL = 'all';

/** Quick filter that shows only enabled entries. Any other value is a location id. */
export const AGENDA_FILTER_ENABLED = 'enabled';

/** Order of the agenda until the user chooses another one. */
export const AGENDA_DEFAULT_SORT: PageSort = { sortBy: 'fullName', descending: false };

/**
 * Backend parameters for the search text and the quick filter (`all`, `enabled` or a location id).
 * Parameters that are not used are left out.
 */
export function toAgendaFilters(search: string, chip: string): PageFilters {
  const filters: PageFilters = {};
  if (search) {
    filters['search'] = search;
  }
  if (chip === AGENDA_FILTER_ENABLED) {
    filters['enabled'] = true;
  } else if (chip !== AGENDA_FILTER_ALL) {
    filters['locationId'] = chip;
  }
  return filters;
}
