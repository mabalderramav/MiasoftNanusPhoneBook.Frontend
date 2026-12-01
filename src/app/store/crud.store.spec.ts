import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LocationStore } from './location.store';
import { environment } from '../../environments/environment';

describe('CrudStore (via LocationStore)', () => {
  const url = `${environment.HOST}/api/v1/locations`;
  let store: LocationStore;
  let http: HttpTestingController;

  async function settle() {
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(LocationStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the list', async () => {
    TestBed.tick();
    http.expectOne(url).flush([{ id: '1', code: 'B-N-206', description: 'Floor 2' }]);
    await settle();

    expect(store.$items()).toEqual([{ id: '1', code: 'B-N-206', description: 'Floor 2' }]);
    expect(store.$count()).toBe(1);
    expect(store.$error()).toBeUndefined();
  });

  it('treats a 404 on the list as an empty list, not an error', async () => {
    TestBed.tick();
    http.expectOne(url).flush(null, { status: 404, statusText: 'Not Found' });
    await settle();

    expect(store.$items()).toEqual([]);
    expect(store.$error()).toBeUndefined();
  });

  it('exposes other errors as a message', async () => {
    TestBed.tick();
    http
      .expectOne(url)
      .flush({ title: 'Database unavailable' }, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(store.$items()).toEqual([]);
    expect(store.$error()).toBe('Database unavailable');
  });

  it('reloads the list after creating', async () => {
    TestBed.tick();
    http.expectOne(url).flush([]);
    await settle();

    const created = store.create({ code: 'B-N-506', description: 'Floor 5' });
    http.expectOne({ method: 'POST', url }).flush({ id: '2', code: 'B-N-506', description: 'Floor 5' });
    await created;
    TestBed.tick();

    http.expectOne({ method: 'GET', url }).flush([{ id: '2', code: 'B-N-506', description: 'Floor 5' }]);
    await settle();
    expect(store.$count()).toBe(1);
    expect(store.byId('2')?.code).toBe('B-N-506');
  });
});
