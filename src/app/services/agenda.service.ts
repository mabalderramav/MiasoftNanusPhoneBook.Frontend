import { Service } from '@angular/core';
import { HttpHeaders } from '@angular/common/http';
import { GenericService } from './generic.service';
import { Agenda, AgendaRequest } from '../model/agenda';
import { environment } from '../../environments/environment';

/**
 * CRUD operations for agenda entries (`/api/v1/agendas`) and their photo.
 *
 * `AgendaStore` loads the list. Don't call the inherited `findAll()`: this endpoint returns one page
 * in an object, not an array.
 */
@Service()
export class AgendaService extends GenericService<Agenda, AgendaRequest> {
  protected override url = `${environment.HOST}/api/v1/agendas`;

  /**
   * URL of an entry's photo (`GET /api/v1/agendas/{id}/photo`). Pass the entry's `imagePath` as
   * `version`: it changes on every upload, so a replaced photo is not served from the browser cache.
   */
  photoUrl(id: string, version?: string | null): string {
    const url = `${this.url}/${id}/photo`;
    return version ? `${url}?v=${encodeURIComponent(version)}` : url;
  }

  /** Downloads an entry's photo (`GET /api/v1/agendas/{id}/photo`). */
  getPhoto(id: string) {
    return this.httpClient.get(this.photoUrl(id), { responseType: 'blob' });
  }

  /**
   * Uploads or replaces an entry's photo (`PUT /api/v1/agendas/{id}/photo`, multipart field
   * `photo`). Resolves with the updated entry, whose `imagePath` points to the new file.
   */
  uploadPhoto(id: string, file: File) {
    const body = new FormData();
    body.append('photo', file, file.name);
    // No Content-Type header: the browser sets multipart/form-data with its boundary.
    return this.httpClient.put<Agenda>(this.photoUrl(id), body);
  }

  /** Deletes an entry's photo (`DELETE /api/v1/agendas/{id}/photo`). Needs the admin API key. */
  deletePhoto(id: string) {
    return this.httpClient.delete<void>(this.photoUrl(id), { headers: this.adminHeaders() });
  }

  /** `X-Api-Key` header the backend requires on admin-only calls. */
  private adminHeaders(): HttpHeaders {
    return new HttpHeaders({ 'X-Api-Key': environment.ADMIN_API_KEY });
  }
}
