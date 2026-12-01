import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { LocationService } from './location.service';
import { environment } from '../../environments/environment';

describe('GenericService (via LocationService)', () => {
  const url = `${environment.HOST}/api/v1/locations`;
  let service: LocationService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LocationService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('exposes the resource URL', () => {
    expect(service.resourceUrl).toBe(url);
  });

  it('GETs the list and one item by uuid', async () => {
    const list = firstValueFrom(service.findAll());
    http.expectOne({ method: 'GET', url }).flush([]);
    expect(await list).toEqual([]);

    const one = firstValueFrom(service.findById('abc-123'));
    http.expectOne({ method: 'GET', url: `${url}/abc-123` }).flush({ id: 'abc-123' });
    expect(await one).toEqual({ id: 'abc-123' });
  });

  it('POSTs, PUTs and DELETEs with the request body', async () => {
    const body = { code: 'B-N-206', description: 'Building N, floor 2' };

    const created = firstValueFrom(service.save(body));
    const post = http.expectOne({ method: 'POST', url });
    expect(post.request.body).toEqual(body);
    post.flush({ id: '1', ...body });
    await created;

    const updated = firstValueFrom(service.update('1', body));
    const put = http.expectOne({ method: 'PUT', url: `${url}/1` });
    expect(put.request.body).toEqual(body);
    put.flush({ id: '1', ...body });
    await updated;

    const deleted = firstValueFrom(service.delete('1'));
    http.expectOne({ method: 'DELETE', url: `${url}/1` }).flush(null, { status: 204, statusText: 'No Content' });
    await deleted;
  });
});
