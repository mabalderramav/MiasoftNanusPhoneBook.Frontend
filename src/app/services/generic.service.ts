import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';

/**
 * GenericService is an abstract class that provides basic CRUD operations for a specific entity
 * type T.
 * It uses Angular's HttpClient to perform HTTP requests to a specified URL for the entity.
 * Backend ids are UUID strings.
 *
 * @template T - The entity returned by the backend (response DTO).
 * @template TCreate - The body sent when creating an entity (defaults to T without its id).
 * @template TUpdate - The body sent when updating an entity (defaults to TCreate).
 */
@Service({ autoProvided: false })
export abstract class GenericService<T, TCreate = Omit<T, 'id'>, TUpdate = TCreate> {
  protected httpClient = inject(HttpClient);
  protected abstract url: string;

  /**
   * Gets the resource URL for the entity type T.
   */
  get resourceUrl(): string {
    return this.url;
  }

  /**
   * Finds all entities of type T.
   */
  findAll() {
    return this.httpClient.get<T[]>(this.url);
  }

  /**
   * Finds an entity of type T by its ID.
   */
  findById(id: string) {
    return this.httpClient.get<T>(`${this.url}/${id}`);
  }

  /**
   * Saves a new entity of type T.
   */
  save(entity: TCreate) {
    return this.httpClient.post<T>(this.url, entity);
  }

  /**
   * Updates an existing entity of type T by its ID.
   */
  update(id: string, entity: TUpdate) {
    return this.httpClient.put<T>(`${this.url}/${id}`, entity);
  }

  /**
   * Deletes an entity of type T by its ID.
   */
  delete(id: string) {
    return this.httpClient.delete<void>(`${this.url}/${id}`);
  }
}
