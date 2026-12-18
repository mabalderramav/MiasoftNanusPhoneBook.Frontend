import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatButtonToggleHarness } from '@angular/material/button-toggle/testing';
import { MatPaginatorHarness } from '@angular/material/paginator/testing';
import { AgendaComponent } from './agenda.component';
import { ViewportService } from '../../shared/services/viewport.service';
import { environment } from '../../../environments/environment';

describe('AgendaComponent pagination', () => {
  const url = `${environment.HOST}/api/v1/agendas`;
  const $isPhone = signal(false);
  const contacts = Array.from({ length: 102 }, (_, index) => ({
    id: `a${index + 1}`,
    code: `AG-${index + 1}`,
    fullName: `Contact ${index + 1}`,
    email: `c${index + 1}@example.com`,
    enabled: true,
    imagePath: null,
    workstation: { id: 'w1', name: 'Analyst', code: 'WS-1' },
    location: { id: 'l1', code: 'LOC-1' },
  }));
  let fixture: ComponentFixture<AgendaComponent>;
  let element: HTMLElement;
  let loader: HarnessLoader;
  let http: HttpTestingController;
  /** `page/pageSize` of each agendas request, in order. */
  let requests: string[];

  /** Answers the pending requests like the backend, until there are none left. */
  async function respond(source: unknown[] = contacts) {
    fixture.detectChanges();
    let pending = http.match(() => true);
    while (pending.length) {
      // An answer can send more requests (the rest of the full list), so drain them all before
      // waiting for the app to be stable.
      while (pending.length) {
        pending.forEach((request) => answer(request, source));
        pending = http.match(() => true);
      }
      await fixture.whenStable();
      fixture.detectChanges();
      pending = http.match(() => true);
    }
  }

  function answer(pending: TestRequest, source: unknown[]) {
    const { url: requestUrl, params } = pending.request;
    if (requestUrl !== url) {
      pending.flush([]);
      return;
    }
    const page = Number(params.get('page'));
    const pageSize = Number(params.get('pageSize'));
    requests.push(`${page}/${pageSize}`);
    pending.flush({
      data: source.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      totalRecords: source.length,
      totalPages: Math.ceil(source.length / pageSize),
    });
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

  it('shows the first 10 contacts as cards', async () => {
    await respond();
    expect(requests).toEqual(['1/10']);
    expect(cardNames()).toEqual(contacts.slice(0, 10).map((contact) => contact.fullName));
    expect(element.querySelector('.pb-count')?.textContent).toBe('102 of 102 records');
    expect(await (await paginator()).getRangeLabel()).toBe('1 – 10 of 102');
  });

  it('loads the next page', async () => {
    await respond();
    const pager = await paginator();
    await act(() => pager.goToNextPage());
    expect(requests).toEqual(['1/10', '2/10']);
    expect(cardNames()[0]).toBe('Contact 11');
    expect(await pager.getRangeLabel()).toBe('11 – 20 of 102');
  });

  it('changes the page size in the cards', async () => {
    await respond();
    const pager = await paginator();
    await act(() => pager.setPageSize(25));
    expect(requests).toEqual(['1/10', '1/25']);
    expect(cardNames()).toHaveLength(25);
  });

  it('changes the page size in the table', async () => {
    await respond();
    await showView('Table');
    expect(tableRows()).toBe(10);

    const pager = await paginator();
    await act(() => pager.setPageSize(25));
    expect(requests).toEqual(['1/10', '1/25']);
    expect(tableRows()).toBe(25);
  });

  it('keeps the page and the size when the view changes, without new requests', async () => {
    await respond();
    const pager = await paginator();
    await act(() => pager.setPageSize(25));
    await act(() => pager.goToNextPage());

    await showView('Table');
    expect(requests).toEqual(['1/10', '1/25', '2/25']);
    expect(tableRows()).toBe(25);
    expect(await (await paginator()).getRangeLabel()).toBe('26 – 50 of 102');
  });

  it('finds contacts of other pages', async () => {
    await respond();
    const input = element.querySelector('app-search-field input') as HTMLInputElement;
    input.value = 'c77@example.com';
    input.dispatchEvent(new Event('input'));
    await respond();

    expect(requests).toEqual(['1/10', '1/100', '2/100']);
    expect(cardNames()).toEqual(['Contact 77']);
    expect(element.querySelector('.pb-count')?.textContent).toBe('1 of 102 records');

    // The email is not a column, so the table must not filter the matches again.
    await showView('Table');
    expect(tableRows()).toBe(1);
  });

  it('pages the phone list too', async () => {
    $isPhone.set(true);
    await respond();
    expect(element.querySelectorAll('.phone-list li')).toHaveLength(10);
    expect(await (await paginator()).getPageSize()).toBe(10);
  });

  it('hides the paginator when there are no contacts', async () => {
    await respond([]);
    expect(element.textContent).toContain('No contacts yet.');
    expect(element.querySelector('mat-paginator')).toBeNull();
  });
});
