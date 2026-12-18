import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AgendaStore } from './agenda.store';
import { Agenda, AgendaRequest } from '../model/agenda';
import { environment } from '../../environments/environment';

describe('AgendaStore photo operations', () => {
  const url = `${environment.HOST}/api/v1/agendas`;
  const listUrl = `${url}?page=1&pageSize=10`;
  const emptyPage = { data: [], page: 1, pageSize: 10, totalRecords: 0, totalPages: 0 };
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

describe('AgendaStore search and filters', () => {
  const url = `${environment.HOST}/api/v1/agendas`;
  /** 30 entries: a1…a30. Every third one is a "Robles" (10 in total), and only a30 is disabled. */
  const entries = Array.from({ length: 30 }, (_, index) => ({
    id: `a${index + 1}`,
    fullName: (index + 1) % 3 === 0 ? `Robles ${index + 1}` : `Vidal ${index + 1}`,
    enabled: index + 1 !== 30,
    location: { id: index < 15 ? 'l1' : 'l2', code: 'LOC' },
  })) as Agenda[];
  let store: AgendaStore;
  let http: HttpTestingController;

  async function settle() {
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
  }

  /** Answers the pending request for each page, like the backend does. */
  async function flushPages(...pages: [page: number, pageSize: number][]) {
    TestBed.tick();
    pages.forEach(([page, pageSize]) => answer(page, pageSize));
    await settle();
  }

  const flushPage = (page: number, pageSize: number) => flushPages([page, pageSize]);

  function answer(page: number, pageSize: number) {
    http.expectOne(`${url}?page=${page}&pageSize=${pageSize}`).flush({
      data: entries.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      totalRecords: entries.length,
      totalPages: Math.ceil(entries.length / pageSize),
    });
  }

  const rows = () => store.$rows().map((entry) => entry.id);

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(AgendaStore);
    http = TestBed.inject(HttpTestingController);
    await flushPage(1, 10);
  });

  afterEach(() => http.verify());

  it('shows the page of the backend when there is no search or filter', () => {
    expect(rows()).toEqual(entries.slice(0, 10).map((entry) => entry.id));
    expect(store.$total()).toBe(30);
    expect(store.$currentPage()).toBe(1);
  });

  it('finds entries of other pages and loads the full list only once', async () => {
    store.$query.set('rob');
    TestBed.tick();
    expect(store.$listLoading()).toBe(true);
    await flushPage(1, 100);
    expect(store.$total()).toBe(10);
    expect(rows()).toContain('a30');

    store.$query.set('robles 27');
    TestBed.tick();
    http.expectNone(() => true);
    expect(rows()).toEqual(['a27']);
    // The side navigation still counts every entry.
    expect(store.$count()).toBe(30);
  });

  it('applies the quick filters to every entry', async () => {
    store.$chip.set('enabled');
    await flushPage(1, 100);
    expect(store.$total()).toBe(29);

    store.$chip.set('l2');
    expect(store.$total()).toBe(15);
    expect(rows()[0]).toBe('a16');
  });

  it('pages the matches without asking the backend', async () => {
    store.$chip.set('l2');
    await flushPage(1, 100);

    store.goTo(2);
    TestBed.tick();
    http.expectNone(() => true);
    expect(store.$currentPage()).toBe(2);
    expect(rows()).toEqual(['a26', 'a27', 'a28', 'a29', 'a30']);
  });

  it('returns to page 1 when the search changes', async () => {
    store.$chip.set('l2');
    await flushPage(1, 100);
    store.goTo(2);

    store.$query.set('vidal');
    expect(store.$currentPage()).toBe(1);
  });

  it('restores the previous page when the search is cleared', async () => {
    store.goTo(3);
    await flushPage(3, 10);
    store.$query.set('robles 3');
    await flushPage(1, 100);
    expect(store.$currentPage()).toBe(1);

    store.$query.set('');
    TestBed.tick();
    http.expectNone(() => true);
    expect(store.$currentPage()).toBe(3);
    expect(rows()[0]).toBe('a21');
  });

  it('shares a page size chosen while filtering with the full list', async () => {
    store.goTo(3);
    await flushPage(3, 10);
    store.$query.set('robles');
    await flushPage(1, 100);

    store.goTo(2, 5);
    await flushPage(1, 5);
    expect(rows()).toEqual(['a18', 'a21', 'a24', 'a27', 'a30']);

    store.$query.set('');
    await settle();
    expect(store.$currentPage()).toBe(1);
    expect(store.$pageSize()).toBe(5);
  });

  it('shows the last page of matches when the current one no longer exists', async () => {
    store.$query.set('robles');
    await flushPage(1, 100);
    store.goTo(2, 9);
    await flushPage(1, 9);
    expect(rows()).toEqual(['a30']);

    const removed = store.remove('a30');
    http.expectOne({ method: 'DELETE', url: `${url}/a30` }).flush(null);
    await removed;
    const last = entries.pop()!;
    await flushPages([1, 9], [1, 100]);
    entries.push(last);

    expect(store.$total()).toBe(9);
    expect(store.$currentPage()).toBe(1);
    expect(store.$rows()).toHaveLength(9);
  });

  it('reloads the page and the full list after an edit while filtering', async () => {
    store.$query.set('robles');
    await flushPage(1, 100);

    const updated = store.update('a3', {} as AgendaRequest);
    http.expectOne({ method: 'PUT', url: `${url}/a3` }).flush(entries[2]);
    await updated;
    await flushPages([1, 10], [1, 100]);
    expect(store.$total()).toBe(10);
  });

  it('reports an error of the full list and recovers on reload', async () => {
    store.$query.set('robles');
    TestBed.tick();
    http
      .expectOne(`${url}?page=1&pageSize=100`)
      .flush({ title: 'Database unavailable' }, { status: 500, statusText: 'Server Error' });
    await settle();
    expect(store.$listError()).toBe('Database unavailable');
    expect(store.$rows()).toEqual([]);

    store.reload();
    await flushPages([1, 10], [1, 100]);
    expect(store.$listError()).toBeUndefined();
    expect(store.$total()).toBe(10);
  });
});
