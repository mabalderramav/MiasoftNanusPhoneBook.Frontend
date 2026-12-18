import { ApplicationRef, inject, Service } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GenericService } from '../services/generic.service';
import { PagedCrudStore } from './paged-crud.store';

interface Item {
  id: string;
}

@Service()
class ItemService extends GenericService<Item> {
  protected override url = '/items';
}

@Service()
class ItemStore extends PagedCrudStore<Item, Omit<Item, 'id'>> {
  constructor() {
    super(inject(ItemService));
  }
}

describe('PagedCrudStore', () => {
  let store: ItemStore;
  let http: HttpTestingController;

  async function settle() {
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
  }

  /** Answers the pending request for a page, which must be the only one. */
  async function flushPage(page: number, pageSize: number, ids: string[], totalRecords: number) {
    answer(page, pageSize, ids, totalRecords);
    await settle();
  }

  function answer(page: number, pageSize: number, ids: string[], totalRecords: number) {
    TestBed.tick();
    http.expectOne(`/items?page=${page}&pageSize=${pageSize}`).flush({
      data: ids.map((id) => ({ id })),
      page,
      pageSize,
      totalRecords,
      totalPages: Math.ceil(totalRecords / pageSize),
    });
  }

  const ids = () => store.$items().map((item) => item.id);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(ItemStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the first page with 10 records by default and counts all of them', async () => {
    await flushPage(1, 10, ['1', '2'], 102);
    expect(ids()).toEqual(['1', '2']);
    expect(store.$count()).toBe(102);
    expect(store.$error()).toBeUndefined();
  });

  it('keeps the current page visible until the next one arrives', async () => {
    await flushPage(1, 10, ['1'], 102);

    store.goTo(2);
    TestBed.tick();
    expect(store.$loading()).toBe(true);
    expect(ids()).toEqual(['1']);
    expect(store.$count()).toBe(102);

    await flushPage(2, 10, ['11'], 102);
    expect(store.$page()).toBe(2);
    expect(ids()).toEqual(['11']);
  });

  it('changes page and page size with a single request', async () => {
    await flushPage(1, 10, ['1'], 102);
    store.goTo(2, 25);
    await flushPage(2, 25, ['26'], 102);
    expect(store.$pageSize()).toBe(25);
  });

  it('shows an empty collection without an error', async () => {
    await flushPage(1, 10, [], 0);
    expect(ids()).toEqual([]);
    expect(store.$count()).toBe(0);
    expect(store.$page()).toBe(1);
    expect(store.$error()).toBeUndefined();
  });

  it('shows the error of a page, keeps the total and recovers on reload', async () => {
    await flushPage(1, 10, ['1'], 102);

    store.goTo(2);
    TestBed.tick();
    http
      .expectOne('/items?page=2&pageSize=10')
      .flush({ title: 'Database unavailable' }, { status: 500, statusText: 'Server Error' });
    await settle();
    expect(store.$error()).toBe('Database unavailable');
    expect(ids()).toEqual([]);
    expect(store.$count()).toBe(102);

    store.reload();
    await flushPage(2, 10, ['11'], 102);
    expect(store.$error()).toBeUndefined();
    expect(ids()).toEqual(['11']);
  });

  it('goes to the last page after deleting the only record of the current one', async () => {
    await flushPage(1, 10, ['1'], 11);
    store.goTo(2);
    await flushPage(2, 10, ['11'], 11);

    const removed = store.remove('11');
    http.expectOne({ method: 'DELETE', url: '/items/11' }).flush(null);
    await removed;
    // Page 2 no longer exists. Its answer sends another request, so the app is not stable yet.
    answer(2, 10, [], 10);
    await new Promise((resolve) => setTimeout(resolve));
    await flushPage(1, 10, ['1'], 10);

    expect(store.$page()).toBe(1);
    expect(ids()).toEqual(['1']);
  });

  it('accepts a page that only exists with the new page size', async () => {
    await flushPage(1, 10, ['1'], 102);
    store.goTo(2, 100);
    await flushPage(2, 100, ['101'], 102);

    // 100 → 5: the last response still says there are 2 pages, but page 21 is valid.
    store.goTo(21, 5);
    await flushPage(21, 5, ['101'], 102);
    expect(store.$page()).toBe(21);
  });
});
