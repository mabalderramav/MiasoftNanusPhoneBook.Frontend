import {
  Agenda,
  AGENDA_FILTER_ALL,
  AGENDA_FILTER_ENABLED,
  AGENDA_PHOTO_MAX_BYTES,
  agendaSearchText,
  filterAgendas,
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
  workstation: { id: 'w1', code: 'WS-RRHH-01', name: 'HR Manager', description: null, workAreaId: 'wa1' },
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

  it('searches across name, extension, workstation and location', () => {
    const text = agendaSearchText(entry);
    expect(text).toContain('ana gutiérrez');
    expect(text).toContain('1206');
    expect(text).toContain('hr manager');
    expect(text).toContain('b-n-206');
  });
});

describe('filterAgendas', () => {
  const luis: Agenda = {
    ...entry,
    id: 'a2',
    fullName: 'Luis Robles',
    email: 'luis@example.com',
    enabled: false,
    internal: '3300',
    directLine: null,
    directAccess: null,
    location: { id: 'l2', code: 'B-S-101', description: 'Floor 1' },
  };
  const items = [entry, luis];
  const ids = (query: string, chip: string) =>
    filterAgendas(items, query, chip).map((item) => item.id);

  it('returns every entry, in order, without search or filter', () => {
    expect(ids('', AGENDA_FILTER_ALL)).toEqual(['a1', 'a2']);
    expect(ids('   ', AGENDA_FILTER_ALL)).toEqual(['a1', 'a2']);
  });

  it('searches by name, email and extension, ignoring case and outer spaces', () => {
    expect(ids(' ROBLES ', AGENDA_FILTER_ALL)).toEqual(['a2']);
    expect(ids('ana@example', AGENDA_FILTER_ALL)).toEqual(['a1']);
    expect(ids('3300', AGENDA_FILTER_ALL)).toEqual(['a2']);
  });

  it('filters by enabled state and by location', () => {
    expect(ids('', AGENDA_FILTER_ENABLED)).toEqual(['a1']);
    expect(ids('', 'l2')).toEqual(['a2']);
    expect(ids('', 'unknown')).toEqual([]);
  });

  it('applies the search and the filter together', () => {
    expect(ids('robles', 'l2')).toEqual(['a2']);
    expect(ids('robles', AGENDA_FILTER_ENABLED)).toEqual([]);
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
