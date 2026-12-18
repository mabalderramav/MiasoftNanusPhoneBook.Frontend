import {
  Agenda,
  AGENDA_FILTER_ALL,
  AGENDA_FILTER_ENABLED,
  AGENDA_PHOTO_MAX_BYTES,
  toAgendaFilters,
  toAgendaRequest,
  validateAgendaPhoto,
} from './agenda';
import { telHref } from '../pages/agenda/agenda.component';

const entry: Agenda = {
  id: 'a1',
  code: 'AG-0001',
  fullName: 'Ana Gutiérrez',
  email: 'ana@example.com',
  enabled: true,
  imagePath: null,
  directLine: '+591 2 244 1206',
  internal: '1206',
  corporate: null,
  directAccess: '*1206',
  workstation: {
    id: 'w1',
    code: 'WS-RRHH-01',
    name: 'HR Manager',
    description: null,
    workAreaId: 'wa1',
  },
  location: { id: 'l1', code: 'B-N-206', description: 'Floor 2' },
  userCreated: { id: 'u1', userName: 'mquispe', firstName: 'María', lastName: 'Quispe' },
};

describe('Agenda mapping', () => {
  it('maps embedded relations to ids', () => {
    expect(toAgendaRequest(entry)).toEqual({
      code: 'AG-0001',
      fullName: 'Ana Gutiérrez',
      email: 'ana@example.com',
      enabled: true,
      imagePath: null,
      directLine: '+591 2 244 1206',
      internal: '1206',
      corporate: null,
      directAccess: '*1206',
      workstationId: 'w1',
      locationId: 'l1',
      userIdCreated: 'u1',
    });
  });

  it('builds dialable tel: links', () => {
    expect(telHref('+591 2 244 1206')).toBe('tel:+59122441206');
    expect(telHref('*1206')).toBe('tel:*1206');
    expect(telHref('')).toBeNull();
    expect(telHref(null)).toBeNull();
  });
});

describe('toAgendaFilters', () => {
  it('sends nothing without search or filter', () => {
    expect(toAgendaFilters('', AGENDA_FILTER_ALL)).toEqual({});
  });

  it('sends the search text', () => {
    expect(toAgendaFilters('rob', AGENDA_FILTER_ALL)).toEqual({ search: 'rob' });
  });

  it('sends the quick filter as enabled or as a location, never both', () => {
    expect(toAgendaFilters('', AGENDA_FILTER_ENABLED)).toEqual({ enabled: true });
    expect(toAgendaFilters('', 'l2')).toEqual({ locationId: 'l2' });
  });

  it('sends the search and the filter together', () => {
    expect(toAgendaFilters('rob', 'l2')).toEqual({ search: 'rob', locationId: 'l2' });
  });
});

describe('validateAgendaPhoto', () => {
  it('accepts JPG, PNG and WebP up to 2 MB, in any letter case', () => {
    for (const name of ['a.jpg', 'a.jpeg', 'a.png', 'a.webp', 'A.JPG', 'my.photo.WebP']) {
      expect(validateAgendaPhoto({ name, size: 1024 })).toBeNull();
    }
    expect(validateAgendaPhoto({ name: 'a.png', size: AGENDA_PHOTO_MAX_BYTES })).toBeNull();
  });

  it('rejects other formats and names without an extension', () => {
    expect(validateAgendaPhoto({ name: 'a.gif', size: 1024 })).toBe(
      'Choose a JPG, PNG or WebP image.',
    );
    expect(validateAgendaPhoto({ name: 'photo', size: 1024 })).toBe(
      'Choose a JPG, PNG or WebP image.',
    );
  });

  it('rejects empty files and files over 2 MB', () => {
    expect(validateAgendaPhoto({ name: 'a.png', size: 0 })).toBe('The file is empty.');
    expect(validateAgendaPhoto({ name: 'a.png', size: AGENDA_PHOTO_MAX_BYTES + 1 })).toBe(
      'The photo is larger than 2 MB.',
    );
  });
});
