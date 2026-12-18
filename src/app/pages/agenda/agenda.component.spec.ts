import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpParams, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatButtonToggleHarness } from '@angular/material/button-toggle/testing';
import { MatChipOptionHarness } from '@angular/material/chips/testing';
import { MatPaginatorHarness } from '@angular/material/paginator/testing';
import { MatSortHarness } from '@angular/material/sort/testing';
import { AgendaComponent } from './agenda.component';
import { SEARCH_DEBOUNCE_MS } from '../../store/agenda.store';
import { ViewportService } from '../../shared/services/viewport.service';
import { environment } from '../../../environments/environment';

describe('AgendaComponent list', () => {
  const url = `${environment.HOST}/api/v1/agendas`;
  const byName = 'sortBy=fullName&descending=false';
  const $isPhone = signal(false);
  const locations = [
    { id: 'l1', code: 'LOC-1' },
    { id: 'l2', code: 'LOC-2' },
  ];
  const contacts = Array.from({ length: 102 }, (_, index) => ({
    id: `a${index + 1}`,
    code: `AG-${index + 1}`,
    fullName: `Contact ${index + 1}`,
    email: `c${index + 1}@example.com`,
    enabled: index % 2 === 0,
    imagePath: null,
    workstation: { id: 'w1', name: 'Analyst', code: 'WS-1' },
    location: index < 90 ? locations[0] : locations[1],
  }));
  let fixture: ComponentFixture<AgendaComponent>;
  let element: HTMLElement;
  let loader: HarnessLoader;
  let http: HttpTestingController;
  /** Query of each list request, in order. The one that only counts the contacts is left out. */
  let requests: string[];

  /** Answers the pending requests like the backend, until there are none left. */
  async function respond(source = contacts) {
    fixture.detectChanges();
    let pending = http.match(() => true);
    while (pending.length) {
      // An answer can send more requests, so drain them all before waiting for the app to be stable.
      while (pending.length) {
        pending.forEach((request) => answer(request, source));
        pending = http.match(() => true);
      }
      await fixture.whenStable();
      fixture.detectChanges();
      pending = http.match(() => true);
    }
  }

  function answer(pending: TestRequest, source: typeof contacts) {
    const { url: requestUrl, params } = pending.request;
    if (requestUrl !== url) {
      pending.flush(requestUrl.endsWith('/locations') ? locations : []);
      return;
    }
    const page = Number(params.get('page'));
    const pageSize = Number(params.get('pageSize'));
    if (pageSize > 1) {
      requests.push(
        params.toString().replace(`&${byName}`, '').replace('page=', '').replace('&pageSize=', '/'),
      );
    }
    const matches = search(source, params);
    pending.flush({
      data: matches.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      totalRecords: matches.length,
      totalPages: Math.ceil(matches.length / pageSize),
    });
  }

  /** Filters and sorts like the backend. Only knows the sort fields that the tests check. */
  function search(source: typeof contacts, params: HttpParams) {
    const text = params.get('search')?.toLowerCase() ?? '';
    const matches = source.filter(
      (contact) =>
        [contact.fullName, contact.email, contact.code].some((field) =>
          field.toLowerCase().includes(text),
        ) &&
        (!params.has('enabled') || `${contact.enabled}` === params.get('enabled')) &&
        (!params.has('locationId') || contact.location.id === params.get('locationId')),
    );
    // The contacts are already in the default order (by number, to keep the tests readable).
    return params.get('descending') === 'true' ? matches.reverse() : matches;
  }

  /**
   * Runs a harness action. Harnesses wait for the app to be stable, which needs the requests the
   * action sends to be answered meanwhile.
   */
  async function act(action: () => Promise<unknown>) {
    let done = false;
    const result = action().finally(() => (done = true));
    while (!done) {
      await new Promise((resolve) => setTimeout(resolve));
      await respond();
    }
    await result;
    await respond();
  }

  const paginator = () => loader.getHarness(MatPaginatorHarness);
  const cardNames = () =>
    Array.from(element.querySelectorAll('mat-card h2'), (title) => title.textContent);
  const tableRows = () => element.querySelectorAll('tr[data-row-id]').length;

  async function showView(text: string) {
    const toggle = await loader.getHarness(MatButtonToggleHarness.with({ text: new RegExp(text) }));
    await act(() => toggle.check());
  }

  const countText = () => element.querySelector('.pb-count')?.textContent;

  async function searchFor(text: string) {
    const input = element.querySelector('app-search-field input') as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 20));
    await respond();
  }

  async function chooseChip(text: string) {
    const chip = await loader.getHarness(MatChipOptionHarness.with({ text }));
    await act(() => chip.select());
  }

  beforeEach(() => {
    localStorage.clear();
    $isPhone.set(false);
    requests = [];
    TestBed.configureTestingModule({
      imports: [AgendaComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ViewportService, useValue: { $isPhone } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AgendaComponent);
    element = fixture.nativeElement;
    loader = TestbedHarnessEnvironment.loader(fixture);
  });

  afterEach(() => localStorage.clear());

  it('shows the first 5 contacts as cards', async () => {
    await respond();
    expect(requests).toEqual(['1/5']);
    expect(cardNames()).toEqual(contacts.slice(0, 5).map((contact) => contact.fullName));
    expect(countText()).toBe('102 of 102 records');
    expect(await (await paginator()).getRangeLabel()).toBe('1 – 5 of 102');
  });

  it('loads the next page', async () => {
    await respond();
    const pager = await paginator();
    await act(() => pager.goToNextPage());
    expect(requests).toEqual(['1/5', '2/5']);
    expect(cardNames()[0]).toBe('Contact 6');
    expect(await pager.getRangeLabel()).toBe('6 – 10 of 102');
  });

  it('changes the page size in the cards', async () => {
    await respond();
    const pager = await paginator();
    await act(() => pager.setPageSize(25));
    expect(requests).toEqual(['1/5', '1/25']);
    expect(cardNames()).toHaveLength(25);
  });

  it('changes the page size in the table', async () => {
    await respond();
    await showView('Table');
    expect(tableRows()).toBe(5);

    const pager = await paginator();
    await act(() => pager.setPageSize(25));
    expect(requests).toEqual(['1/5', '1/25']);
    expect(tableRows()).toBe(25);
  });

  it('keeps the page and the size when the view changes, without new requests', async () => {
    await respond();
    const pager = await paginator();
    await act(() => pager.setPageSize(25));
    await act(() => pager.goToNextPage());

    await showView('Table');
    expect(requests).toEqual(['1/5', '1/25', '2/25']);
    expect(tableRows()).toBe(25);
    expect(await (await paginator()).getRangeLabel()).toBe('26 – 50 of 102');
  });

  it('finds contacts of other pages', async () => {
    await respond();
    await searchFor('c77@example.com');

    expect(requests).toEqual(['1/5', '1/5&search=c77@example.com']);
    expect(cardNames()).toEqual(['Contact 77']);
    expect(countText()).toBe('1 of 102 records');

    // The email is not a column, so the table must not filter the matches again.
    await showView('Table');
    expect(tableRows()).toBe(1);
  });

  it('combines the search with a quick filter', async () => {
    await respond();
    await chooseChip('LOC-2');
    expect(countText()).toBe('12 of 102 records');

    await searchFor('contact 10');
    expect(requests).toEqual(['1/5', '1/5&locationId=l2', '1/5&search=contact%2010&locationId=l2']);
    expect(cardNames()).toEqual(['Contact 100', 'Contact 101', 'Contact 102']);

    await searchFor('');
    await chooseChip('Enabled');
    expect(requests.at(-1)).toBe('1/5&enabled=true');
    expect(countText()).toBe('51 of 102 records');
  });

  it('says when nothing matches', async () => {
    await respond();
    await searchFor('nobody');
    expect(element.textContent).toContain('No contacts match the current filters.');
    expect(countText()).toBe('0 of 102 records');
    expect(element.querySelector('mat-paginator')).toBeNull();

    await showView('Table');
    expect(element.textContent).toContain('No records match "nobody".');
  });

  it('sorts by every column of the table with the names of the backend', async () => {
    await respond();
    await showView('Table');
    const sort = await loader.getHarness(MatSortHarness);
    const [active] = await sort.getSortHeaders({ sortDirection: 'asc' });
    expect(await active.getLabel()).toBe('Contact');

    requests = [];
    const headers = await sort.getSortHeaders();
    // The first header is already active, so it goes last to be sorted in ascending order again.
    for (const header of [...headers.slice(1), headers[0]]) {
      await act(() => header.click());
    }
    expect(requests).toEqual([
      ...[
        'code',
        'directLine',
        'internal',
        'corporate',
        'directAccess',
        'workstation',
        'location',
        'enabled',
        'userCreated',
      ].map((key) => `1/5&sortBy=${key}&descending=false`),
      '1/5',
    ]);
  });

  it('sorts all the pages in descending order and keeps the order in the cards', async () => {
    await respond();
    await showView('Table');
    const pager = await paginator();
    await act(() => pager.goToNextPage());
    const sort = await loader.getHarness(MatSortHarness);
    const [contact] = await sort.getSortHeaders({ label: 'Contact' });
    await act(() => contact.click());

    expect(requests).toEqual(['1/5', '2/5', '1/5&sortBy=fullName&descending=true']);
    expect(element.querySelector('tr[data-row-id]')?.textContent).toContain('Contact 102');

    await showView('Cards');
    expect(requests).toHaveLength(3);
    expect(cardNames()[0]).toBe('Contact 102');
  });

  it('pages the phone list too', async () => {
    $isPhone.set(true);
    await respond();
    expect(element.querySelectorAll('.phone-list li')).toHaveLength(5);
    expect(await (await paginator()).getPageSize()).toBe(5);
  });

  it('hides the paginator when there are no contacts', async () => {
    await respond([]);
    expect(element.textContent).toContain('No contacts yet.');
    expect(element.querySelector('mat-paginator')).toBeNull();
  });
});
