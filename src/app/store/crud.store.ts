import { computed, Signal } from '@angular/core';
import { httpResource, HttpResourceRef } from '@angular/common/http';
import { GenericService } from '../services/generic.service';
import { httpErrorMessage, isNotFound } from '../shared/errors/http-error';
import { EntityStore } from './entity.store';

/**
 * Base store for an entity whose endpoint returns the whole list: loads it with `httpResource` and
 * reloads it after each create / update / remove.
 *
 * The backend answers `404` when a list is empty, so a 404 on the list is treated as `[]`
 * instead of an error.
 */
export abstract class CrudStore<
  T extends { id: string },
  TCreate,
  TUpdate = TCreate,
> extends EntityStore<T, TCreate, TUpdate> {
  readonly resource: HttpResourceRef<T[] | undefined>;

  /** Current list (empty while loading for the first time, on error, or on 404). */
  readonly $items: Signal<T[]>;
  readonly $loading: Signal<boolean>;
  readonly $error: Signal<string | undefined>;
  readonly $count: Signal<number>;

  protected constructor(service: GenericService<T, TCreate, TUpdate>) {
    super(service);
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

  reload() {
    this.resource.reload();
  }
}
