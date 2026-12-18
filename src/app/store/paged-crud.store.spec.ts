import { ApplicationRef, inject, Service, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PageFilters } from '../model/paged-response';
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

  it('loads the first page with 5 records by default, without filters or order', async () => {
    await flushPage(1, 5, ['1', '2'], 102);
    expect(ids()).toEqual(['1', '2']);
    expect(store.$count()).toBe(102);
    expect(store.$total()).toBe(102);
    expect(store.$filtering()).toBe(false);
    expect(store.$error()).toBeUndefined();
  });

  it('keeps the current page visible until the next one arrives', async () => {
    await flushPage(1, 5, ['1'], 102);

    store.goTo(2);
    TestBed.tick();
    expect(store.$loading()).toBe(true);
    expect(ids()).toEqual(['1']);
    expect(store.$count()).toBe(102);

    await flushPage(2, 5, ['11'], 102);
    expect(store.$page()).toBe(2);
    expect(ids()).toEqual(['11']);
  });

  it('changes page and page size with a single request', async () => {
    await flushPage(1, 5, ['1'], 102);
    store.goTo(2, 25);
    await flushPage(2, 25, ['26'], 102);
    expect(store.$pageSize()).toBe(25);
  });

  it('shows an empty collection without an error', async () => {
    await flushPage(1, 5, [], 0);
    expect(ids()).toEqual([]);
    expect(store.$count()).toBe(0);
    expect(store.$page()).toBe(1);
    expect(store.$error()).toBeUndefined();
  });

  it('shows the error of a page, keeps the total and recovers on reload', async () => {
    await flushPage(1, 5, ['1'], 102);

    store.goTo(2);
    TestBed.tick();
    http
      .expectOne('/items?page=2&pageSize=5')
      .flush({ title: 'Database unavailable' }, { status: 500, statusText: 'Server Error' });
    await settle();
    expect(store.$error()).toBe('Database unavailable');
    expect(ids()).toEqual([]);
    expect(store.$count()).toBe(102);

    store.reload();
    await flushPage(2, 5, ['11'], 102);
    expect(store.$error()).toBeUndefined();
    expect(ids()).toEqual(['11']);
  });

  it('goes to the last page after deleting the only record of the current one', async () => {
    await flushPage(1, 5, ['1'], 6);
    store.goTo(2);
    await flushPage(2, 5, ['6'], 6);

    const removed = store.remove('6');
    http.expectOne({ method: 'DELETE', url: '/items/6' }).flush(null);
    await removed;
    // Page 2 no longer exists. Its answer sends another request, so the app is not stable yet.
    answer(2, 5, [], 5);
    await new Promise((resolve) => setTimeout(resolve));
    await flushPage(1, 5, ['1'], 5);

    expect(store.$page()).toBe(1);
    expect(ids()).toEqual(['1']);
  });

  it('accepts a page that only exists with the new page size', async () => {
    await flushPage(1, 5, ['1'], 102);
    store.goTo(2, 100);
    await flushPage(2, 100, ['101'], 102);

    // 100 → 5: the last response still says there are 2 pages, but page 21 is valid.
    store.goTo(21, 5);
    await flushPage(21, 5, ['101'], 102);
    expect(store.$page()).toBe(21);
  });
});

@Service()
class FilteredStore extends ItemStore {
  readonly $filters = signal<PageFilters>({});

  protected override filters() {
    return this.$filters();
  }
}

describe('PagedCrudStore filters and order', () => {
  const rob = { search: 'rob' };
  let store: FilteredStore;
  let http: HttpTestingController;
  /** Query string of each request, in order. */
  let requests: string[];
  /** Number of records in the fake backend: all of them, and the ones that match a filter. */
  let totals: { all: number; matches: number };

  /** Answers the pending requests like the backend, until there are none left. */
  async function respond() {
    TestBed.tick();
    let pending = http.match(() => true);
    while (pending.length) {
      for (const request of pending) {
        const { params } = request.request;
        requests.push(params.toString());
        const page = Number(params.get('page'));
        const pageSize = Number(params.get('pageSize'));
        const totalRecords = params.has('search') ? totals.matches : totals.all;
        const start = (page - 1) * pageSize;
        const length = Math.max(Math.min(pageSize, totalRecords - start), 0);
        request.flush({
          data: Array.from({ length }, (_, index) => ({ id: `${start + index + 1}` })),
          page,
          pageSize,
          totalRecords,
          totalPages: Math.ceil(totalRecords / pageSize),
        });
      }
      // Lets the answers arrive; one of them can send another request.
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.tick();
      pending = http.match(() => true);
    }
    await TestBed.inject(ApplicationRef).whenStable();
  }

  /** Runs a change and returns the requests it sends, sorted: their order does not matter. */
  async function requestsOf(change: () => void) {
    requests = [];
    change();
    await respond();
    return requests.sort();
  }

  beforeEach(async () => {
    requests = [];
    totals = { all: 102, matches: 12 };
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(FilteredStore);
    http = TestBed.inject(HttpTestingController);
    await respond();
  });

  afterEach(() => http.verify());

  it('asks for page 1 of the matches, and once for the size of the collection', async () => {
    await requestsOf(() => store.goTo(3));

    expect(await requestsOf(() => store.$filters.set(rob))).toEqual([
      'page=1&pageSize=1',
      'page=1&pageSize=5&search=rob',
    ]);
    expect(store.$page()).toBe(1);
    expect(store.$total()).toBe(12);
    expect(store.$count()).toBe(102);

    // Other filters do not change the size of the collection.
    expect(await requestsOf(() => store.$filters.set({ ...rob, enabled: true }))).toEqual([
      'page=1&pageSize=5&search=rob&enabled=true',
    ]);
  });

  it('keeps the rows and both totals until the matches arrive', async () => {
    store.$filters.set(rob);
    TestBed.tick();
    expect(store.$loading()).toBe(true);
    expect(store.$items()).toHaveLength(5);
    expect(store.$total()).toBe(102);
    expect(store.$count()).toBe(102);
    await respond();
  });

  it('keeps the size of the collection when its request fails', async () => {
    store.$filters.set(rob);
    TestBed.tick();
    http
      .expectOne('/items?page=1&pageSize=1')
      .flush(null, { status: 500, statusText: 'Server Error' });
    await respond();
    expect(store.$count()).toBe(102);
    expect(store.$error()).toBeUndefined();
  });

  it('returns to the previous page when the filters are cleared', async () => {
    await requestsOf(() => store.goTo(3));
    await requestsOf(() => store.$filters.set(rob));
    await requestsOf(() => store.goTo(2));

    expect(await requestsOf(() => store.$filters.set({}))).toEqual(['page=3&pageSize=5']);
    expect(store.$page()).toBe(3);
    expect(store.$total()).toBe(102);
  });

  it('returns to page 1 with a single request when the order changes', async () => {
    await requestsOf(() => store.goTo(3));
    expect(await requestsOf(() => store.sort({ sortBy: 'code', descending: true }))).toEqual([
      'page=1&pageSize=5&sortBy=code&descending=true',
    ]);

    // Also the page to return to: with another order it would show other records.
    await requestsOf(() => store.goTo(3));
    await requestsOf(() => store.$filters.set(rob));
    await requestsOf(() => store.sort(undefined));
    expect(await requestsOf(() => store.$filters.set({}))).toEqual(['page=1&pageSize=5']);
  });

  it('shares a page size chosen while filtering with the full list', async () => {
    await requestsOf(() => store.goTo(3));
    await requestsOf(() => store.$filters.set(rob));
    expect(await requestsOf(() => store.goTo(2, 10))).toEqual(['page=2&pageSize=10&search=rob']);
    expect(await requestsOf(() => store.$filters.set({}))).toEqual(['page=1&pageSize=10']);
  });

  it('updates both totals and leaves a page of matches that no longer exists', async () => {
    totals = { all: 102, matches: 11 };
    await requestsOf(() => store.$filters.set(rob));
    await requestsOf(() => store.goTo(3));
    expect(store.$items()).toHaveLength(1);

    const removed = store.remove('11');
    http.expectOne({ method: 'DELETE', url: '/items/11' }).flush(null);
    totals = { all: 101, matches: 10 };
    await removed;
    await respond();

    expect(store.$page()).toBe(2);
    expect(store.$items()).toHaveLength(5);
    expect(store.$total()).toBe(10);
    expect(store.$count()).toBe(101);
  });
});
