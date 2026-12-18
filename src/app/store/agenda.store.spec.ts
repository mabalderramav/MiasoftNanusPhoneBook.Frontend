import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AgendaStore, SEARCH_DEBOUNCE_MS } from './agenda.store';
import { Agenda, AgendaRequest } from '../model/agenda';
import { environment } from '../../environments/environment';

describe('AgendaStore photo operations', () => {
  const url = `${environment.HOST}/api/v1/agendas`;
  const listUrl = `${url}?page=1&pageSize=5&sortBy=fullName&descending=false`;
  const emptyPage = { data: [], page: 1, pageSize: 5, totalRecords: 0, totalPages: 0 };
  let store: AgendaStore;
  let http: HttpTestingController;

  async function settle() {
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(AgendaStore);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
    http.expectOne(listUrl).flush(emptyPage);
    await settle();
  });

  afterEach(() => http.verify());

  /** The list is fetched again after a photo mutation. */
  function expectReload() {
    TestBed.tick();
    http.expectOne({ method: 'GET', url: listUrl }).flush(emptyPage);
  }

  it('gives a versioned photo URL only when the entry has a photo', () => {
    expect(store.photoUrl({ id: 'a1', imagePath: null } as Agenda)).toBeNull();
    expect(store.photoUrl({ id: 'a1', imagePath: 'agendas/x.png' } as Agenda)).toBe(
      `${url}/a1/photo?v=agendas%2Fx.png`,
    );
  });

  it('sends nothing for "keep"', async () => {
    await store.applyPhotoChange('a1', { kind: 'keep' });
    TestBed.tick();
    http.expectNone(() => true);
  });

  it('uploads for "upload" and reloads the list', async () => {
    const file = new File(['x'], 'ana.jpg', { type: 'image/jpeg' });
    const done = store.applyPhotoChange('a1', { kind: 'upload', file });
    http.expectOne({ method: 'PUT', url: `${url}/a1/photo` }).flush({ id: 'a1' });
    await done;
    expectReload();
  });

  it('deletes for "remove" and reloads the list', async () => {
    const done = store.applyPhotoChange('a1', { kind: 'remove' });
    http
      .expectOne({ method: 'DELETE', url: `${url}/a1/photo` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await done;
    expectReload();
  });

  it('rejects when the backend refuses the photo', async () => {
    const file = new File(['x'], 'ana.jpg', { type: 'image/jpeg' });
    const done = store.applyPhotoChange('a1', { kind: 'upload', file });
    http
      .expectOne({ method: 'PUT', url: `${url}/a1/photo` })
      .flush({ title: 'The photo is too large.' }, { status: 400, statusText: 'Bad Request' });
    await expect(done).rejects.toBeTruthy();
  });
});

describe('AgendaStore search, filters and order', () => {
  const url = `${environment.HOST}/api/v1/agendas`;
  const byName = 'sortBy=fullName&descending=false';
  const countRequest = 'page=1&pageSize=1';
  let store: AgendaStore;
  let http: HttpTestingController;

  async function settle() {
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
  }

  /** Types in the search field, without waiting. */
  function type(text: string) {
    store.$query.set(text);
    TestBed.tick();
  }

  /** Waits until a typed search is applied. */
  const debounce = () => new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 20));

  /**
   * Answers the pending requests and returns their query strings, sorted. There are 102 entries, and
   * 36 match any filter.
   */
  async function respond() {
    TestBed.tick();
    const requests = http
      .match((request) => request.method === 'GET')
      // A newer search cancels the one in progress.
      .filter((pending) => !pending.cancelled)
      .map((pending) => {
        const query = pending.request.params.toString();
        const filtered = /search|enabled|locationId/.test(query);
        const totalRecords = filtered ? 36 : 102;
        pending.flush({ data: [{ id: 'a1' }], page: 1, pageSize: 5, totalRecords, totalPages: 8 });
        return query;
      });
    await settle();
    return requests.sort();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(AgendaStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('starts with 5 entries ordered by full name, without filters', async () => {
    expect(await respond()).toEqual([`page=1&pageSize=5&${byName}`]);
  });

  it('sends one search when the user stops typing', async () => {
    await respond();
    type('r');
    type('ro');
    type(' rob');
    expect(await respond()).toEqual([]);
    expect(store.$search()).toBe('');

    await debounce();
    expect(await respond()).toEqual([countRequest, `page=1&pageSize=5&search=rob&${byName}`]);
    expect(store.$total()).toBe(36);
    // The side navigation still counts every entry.
    expect(store.$count()).toBe(102);

    type(' rob ');
    await debounce();
    expect(await respond()).toEqual([]);
  });

  it('clears the search without waiting', async () => {
    await respond();
    type('rob');
    await debounce();
    await respond();

    type('');
    expect(await respond()).toEqual([`page=1&pageSize=5&${byName}`]);
    expect(store.$total()).toBe(102);
  });

  it('ignores a search cleared before it was sent', async () => {
    await respond();
    type('rob');
    type('');
    await debounce();
    expect(await respond()).toEqual([]);
  });

  it('sends the quick filters at once', async () => {
    await respond();
    store.$chip.set('enabled');
    expect(await respond()).toEqual([countRequest, `page=1&pageSize=5&enabled=true&${byName}`]);

    store.$chip.set('l2');
    expect(await respond()).toEqual([`page=1&pageSize=5&locationId=l2&${byName}`]);
  });

  it('sends the search, the filter and the order together', async () => {
    await respond();
    type('rob');
    await debounce();
    store.$chip.set('l2');
    store.sort({ sortBy: 'code', descending: true });
    expect(await respond()).toEqual([
      countRequest,
      'page=1&pageSize=5&search=rob&locationId=l2&sortBy=code&descending=true',
    ]);
  });

  it('reloads the matches and the total after an edit while filtering', async () => {
    await respond();
    store.$chip.set('enabled');
    const filtered = await respond();

    const updated = store.update('a1', {} as AgendaRequest);
    http.expectOne({ method: 'PUT', url: `${url}/a1` }).flush({ id: 'a1' });
    await updated;
    expect(await respond()).toEqual(filtered);
  });

  it('reports an error of the search and recovers on reload', async () => {
    await respond();
    store.$chip.set('enabled');
    TestBed.tick();
    http
      .expectOne(`${url}?page=1&pageSize=5&enabled=true&${byName}`)
      .flush({ title: 'Database unavailable' }, { status: 500, statusText: 'Server Error' });
    await respond();
    expect(store.$error()).toBe('Database unavailable');
    expect(store.$items()).toEqual([]);

    store.reload();
    await respond();
    expect(store.$error()).toBeUndefined();
    expect(store.$items()).toHaveLength(1);
  });
});
