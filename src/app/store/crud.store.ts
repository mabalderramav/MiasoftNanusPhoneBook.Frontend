import { computed, Signal } from '@angular/core';
import { httpResource, HttpResourceRef } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { GenericService } from '../services/generic.service';
import { httpErrorMessage, isNotFound } from '../shared/errors/http-error';

/**
 * Base store for one entity: loads the list with `httpResource` and exposes create / update /
 * remove operations that reload the list on success.
 *
 * The backend answers `404` when a list is empty, so a 404 on the list is treated as `[]`
 * instead of an error.
 */
export abstract class CrudStore<T extends { id: string }, TCreate, TUpdate = TCreate> {
  readonly resource: HttpResourceRef<T[] | undefined>;

  /** Current list (empty while loading for the first time, on error, or on 404). */
  readonly $items: Signal<T[]>;
  readonly $loading: Signal<boolean>;
  /** User-facing error message, or undefined. */
  readonly $error: Signal<string | undefined>;
  readonly $count: Signal<number>;

  protected constructor(protected readonly service: GenericService<T, TCreate, TUpdate>) {
    this.resource = httpResource<T[]>(() => service.resourceUrl);
    this.$items = computed(() => (this.resource.hasValue() ? (this.resource.value() ?? []) : []));
    this.$loading = this.resource.isLoading;
    this.$error = computed(() => {
      const error = this.resource.error();
      return error && !isNotFound(error) ? httpErrorMessage(error) : undefined;
    });
    this.$count = computed(() => this.$items().length);
  }

  /** Finds a loaded item by id. */
  byId(id: string | null | undefined): T | undefined {
    return id ? this.$items().find((item) => item.id === id) : undefined;
  }

  /** Re-fetches the list from the backend. */
  reload() {
    this.resource.reload();
  }

  /** Creates an entity and reloads the list. */
  async create(body: TCreate): Promise<T> {
    const created = await firstValueFrom(this.service.save(body));
    this.reload();
    return created;
  }

  /** Updates an entity and reloads the list. */
  async update(id: string, body: TUpdate): Promise<T> {
    const updated = await firstValueFrom(this.service.update(id, body));
    this.reload();
    return updated;
  }

  /** Deletes an entity and reloads the list. */
  async remove(id: string): Promise<void> {
    await firstValueFrom(this.service.delete(id));
    this.reload();
  }
}
