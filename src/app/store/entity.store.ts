import { Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { GenericService } from '../services/generic.service';

/**
 * What every entity store offers, whatever way it loads its list: the list state and create /
 * update / remove operations that reload the list on success.
 *
 * Extend `CrudStore` when the backend returns the whole list, or `PagedCrudStore` when it returns
 * one page at a time.
 */
export abstract class EntityStore<T extends { id: string }, TCreate, TUpdate = TCreate> {
  /** Loaded records (empty while loading for the first time and on error). */
  abstract readonly $items: Signal<T[]>;
  abstract readonly $loading: Signal<boolean>;
  /** User-facing error message, or undefined. */
  abstract readonly $error: Signal<string | undefined>;
  /** Number of records in the whole collection. */
  abstract readonly $count: Signal<number>;

  protected constructor(protected readonly service: GenericService<T, TCreate, TUpdate>) {}

  /** Re-fetches the list from the backend. */
  abstract reload(): void;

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
