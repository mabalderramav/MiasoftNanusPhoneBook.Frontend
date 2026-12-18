import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AgendaStore } from './agenda.store';
import { Agenda } from '../model/agenda';
import { environment } from '../../environments/environment';

describe('AgendaStore photo operations', () => {
  const url = `${environment.HOST}/api/v1/agendas`;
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
    http.expectOne(url).flush([]);
    await settle();
  });

  afterEach(() => http.verify());

  /** The list is fetched again after a photo mutation. */
  function expectReload() {
    TestBed.tick();
    http.expectOne({ method: 'GET', url }).flush([]);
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
