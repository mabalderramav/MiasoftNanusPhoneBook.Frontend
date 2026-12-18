import { computed, effect, linkedSignal, Signal, signal } from '@angular/core';
import { httpResource, HttpResourceRef } from '@angular/common/http';
import { DEFAULT_PAGE_SIZE, PagedResponse } from '../model/paged-response';
import { GenericService } from '../services/generic.service';
import { httpErrorMessage } from '../shared/errors/http-error';
import { EntityStore } from './entity.store';

/**
 * Base store for an entity whose endpoint returns one page at a time
 * (`?page={page}&pageSize={pageSize}`). Changing the page or the page size loads that page.
 *
 * It has no `byId()`: only the records of the current page are in memory.
 */
export abstract class PagedCrudStore<
  T extends { id: string },
  TCreate,
  TUpdate = TCreate,
> extends EntityStore<T, TCreate, TUpdate> {
  private readonly $requestedPage = signal(1);
  private readonly $requestedPageSize = signal(DEFAULT_PAGE_SIZE);

  /** Requested page, starting at 1. Change it with `goTo()`. */
  readonly $page = this.$requestedPage.asReadonly();
  /** Requested number of records per page. Change it with `goTo()`. */
  readonly $pageSize = this.$requestedPageSize.asReadonly();

  readonly resource: HttpResourceRef<PagedResponse<T> | undefined> = httpResource<PagedResponse<T>>(
    () => ({
      url: this.service.resourceUrl,
      params: { page: this.$page(), pageSize: this.$pageSize() },
    }),
  );

  /** Response for the requested page, or undefined until it arrives. */
  private readonly $response = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );

  /**
   * Last response received. The resource drops its value when the page changes; keeping it here
   * avoids an empty list and a total of 0 while the next page loads.
   */
  private readonly $lastResponse = linkedSignal<
    PagedResponse<T> | undefined,
    PagedResponse<T> | undefined
  >({
    source: this.$response,
    computation: (response, previous) => response ?? previous?.value,
  });

  /** Records of the page; the previous page while the next one loads, and empty on error. */
  readonly $items: Signal<T[]> = computed(() =>
    this.resource.error() ? [] : (this.$lastResponse()?.data ?? []),
  );
  readonly $loading: Signal<boolean> = this.resource.isLoading;
  readonly $error: Signal<string | undefined> = computed(() => {
    const error = this.resource.error();
    return error ? httpErrorMessage(error) : undefined;
  });
  readonly $count: Signal<number> = computed(() => this.$lastResponse()?.totalRecords ?? 0);

  protected constructor(service: GenericService<T, TCreate, TUpdate>) {
    super(service);
    // Linked signals are lazy: read each response so it is kept even if nothing shows the list.
    effect(() => void this.$lastResponse());
    // The page can end up past the last one, e.g. after deleting its only record. This reads the
    // current response: the last one may belong to another page size, with other page numbers.
    effect(() => {
      const response = this.$response();
      if (response && this.$page() > Math.max(response.totalPages, 1)) {
        this.$requestedPage.set(Math.max(response.totalPages, 1));
      }
    });
  }

  /** Loads a page (starting at 1), optionally with another page size. */
  goTo(page: number, pageSize = this.$pageSize()) {
    this.$requestedPageSize.set(pageSize);
    this.$requestedPage.set(page);
  }

  reload() {
    this.resource.reload();
  }
}
