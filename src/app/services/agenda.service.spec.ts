import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { AgendaService } from './agenda.service';
import { environment } from '../../environments/environment';

describe('AgendaService photo endpoints', () => {
  const photoUrl = `${environment.HOST}/api/v1/agendas/a1/photo`;
  let service: AgendaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AgendaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('builds the photo URL, versioned by imagePath', () => {
    expect(service.photoUrl('a1')).toBe(photoUrl);
    expect(service.photoUrl('a1', null)).toBe(photoUrl);
    expect(service.photoUrl('a1', 'agendas/a b.png')).toBe(`${photoUrl}?v=agendas%2Fa%20b.png`);
  });

  it('GETs the photo as a blob', async () => {
    const photo = firstValueFrom(service.getPhoto('a1'));
    const req = http.expectOne({ method: 'GET', url: photoUrl });
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['x'], { type: 'image/png' }));
    expect(await photo).toBeInstanceOf(Blob);
  });

  it('PUTs the file as multipart field "photo" without a manual Content-Type', async () => {
    const file = new File(['x'], 'ana.png', { type: 'image/png' });
    const updated = firstValueFrom(service.uploadPhoto('a1', file));
    const req = http.expectOne({ method: 'PUT', url: photoUrl });

    const body = req.request.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect((body.get('photo') as File).name).toBe('ana.png');
    expect(req.request.headers.has('Content-Type')).toBe(false);

    req.flush({ id: 'a1', imagePath: 'agendas/new.png' });
    expect((await updated).imagePath).toBe('agendas/new.png');
  });

  it('DELETEs the photo with the admin API key', async () => {
    const deleted = firstValueFrom(service.deletePhoto('a1'));
    const req = http.expectOne({ method: 'DELETE', url: photoUrl });
    expect(req.request.headers.get('X-Api-Key')).toBe(environment.ADMIN_API_KEY);
    req.flush(null, { status: 204, statusText: 'No Content' });
    await deleted;
  });
});

describe('AgendaService list endpoints', () => {
  const url = `${environment.HOST}/api/v1/agendas`;
  let service: AgendaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AgendaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Answers the request for one page of 100. */
  function flushPage(page: number, ids: string[], totalPages: number) {
    http
      .expectOne(`${url}?page=${page}&pageSize=100`)
      .flush({ data: ids.map((id) => ({ id })), page, pageSize: 100, totalRecords: 0, totalPages });
  }

  it('GETs one page with the page and pageSize parameters', async () => {
    const response = {
      data: [{ id: 'a1' }],
      page: 3,
      pageSize: 25,
      totalRecords: 51,
      totalPages: 3,
    };
    const page = firstValueFrom(service.findPage(3, 25));
    http.expectOne({ method: 'GET', url: `${url}?page=3&pageSize=25` }).flush(response);
    expect(await page).toEqual(response);
  });

  it('findAll sends one request when everything fits in one page', async () => {
    const all = firstValueFrom(service.findAll());
    flushPage(1, ['a1', 'a2'], 1);
    expect((await all).map((entry) => entry.id)).toEqual(['a1', 'a2']);
  });

  it('findAll joins every page in order, whatever order they arrive in', async () => {
    const all = firstValueFrom(service.findAll());
    flushPage(1, ['a1'], 3);
    flushPage(3, ['a3'], 3);
    flushPage(2, ['a2'], 3);
    expect((await all).map((entry) => entry.id)).toEqual(['a1', 'a2', 'a3']);
  });

  it('findAll emits an empty list when there are no entries', async () => {
    const all = firstValueFrom(service.findAll());
    flushPage(1, [], 0);
    expect(await all).toEqual([]);
  });
});
