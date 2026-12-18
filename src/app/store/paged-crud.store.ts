import { computed, effect, linkedSignal, Signal, signal } from '@angular/core';
import { httpResource, HttpResourceRef } from '@angular/common/http';
import { DEFAULT_PAGE_SIZE, PagedResponse, PageFilters, PageSort } from '../model/paged-response';
import { GenericService } from '../services/generic.service';
import { httpErrorMessage } from '../shared/errors/http-error';
import { EntityStore } from './entity.store';

/**
 * Base store for an entity whose endpoint returns one page at a time
 * (`?page={page}&pageSize={pageSize}`), optionally with filters and an order. Changing any of them
 * loads the list again.
 *
 * It has no `byId()`: only the records of the current page are in memory.
 */
export abstract class PagedCrudStore<
  T extends { id: string },
  TCreate,
  TUpdate = TCreate,
> extends EntityStore<T, TCreate, TUpdate> {
  private readonly $requestedPageSize = signal(DEFAULT_PAGE_SIZE);
  private readonly $requestedSort = signal<PageSort | undefined>(undefined);

  /** Requested number of records per page. Change it with `goTo()`. */
  readonly $pageSize = this.$requestedPageSize.asReadonly();
  /** Requested order, or undefined for the backend's default. Change it with `sort()`. */
  readonly $sort = this.$requestedSort.asReadonly();

  /** True while the list is searched or filtered. */
  readonly $filtering = computed(() => Object.keys(this.filters()).length > 0);

  // Both pages depend on the criteria through `linkedSignal`, not an effect: the new criteria and
  // page 1 then travel in the same request.
  /** Page of the unfiltered list. Kept while filtering, so clearing the filters returns to it. */
  private readonly $browsePage = linkedSignal({ source: () => this.$sort(), computation: () => 1 });
  /** Page of the matches; back to 1 when the filters or the order change. */
  private readonly $matchesPage = linkedSignal({
    source: () => ({ filters: this.filters(), sort: this.$sort() }),
    computation: () => 1,
  });

  /** Requested page, starting at 1. Change it with `goTo()`. */
  readonly $page: Signal<number> = computed(() =>
    this.$filtering() ? this.$matchesPage() : this.$browsePage(),
  );

  readonly resource: HttpResourceRef<PagedResponse<T> | undefined> = httpResource<PagedResponse<T>>(
    () => ({
      url: this.service.resourceUrl,
      params: {
        page: this.$page(),
        pageSize: this.$pageSize(),
        ...this.filters(),
        ...this.$sort(),
      },
    }),
  );

  /**
   * Smallest page without filters, only to know the size of the whole collection. Requested only
   * while filtering: otherwise the list response already has it.
   */
  private readonly collection = httpResource<PagedResponse<T>>(() =>
    this.$filtering()
      ? { url: this.service.resourceUrl, params: { page: 1, pageSize: 1 } }
      : undefined,
  );

  /** Response for the requested page, or undefined until it arrives. */
  private readonly $response = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );

  /**
   * Last response received. The resource drops its value when the request changes; keeping it here
   * avoids an empty list and a total of 0 while the next page loads.
   */
  private readonly $lastResponse = linkedSignal<
    PagedResponse<T> | undefined,
    PagedResponse<T> | undefined
  >({
    source: this.$response,
    computation: (response, previous) => response ?? previous?.value,
  });

  /** Records of the page; the previous ones while the next page loads, and empty on error. */
  readonly $items: Signal<T[]> = computed(() =>
    this.resource.error() ? [] : (this.$lastResponse()?.data ?? []),
  );
  readonly $loading: Signal<boolean> = this.resource.isLoading;
  readonly $error: Signal<string | undefined> = computed(() => {
    const error = this.resource.error();
    return error ? httpErrorMessage(error) : undefined;
  });

  /** Number of records to page through: the matches while filtering, otherwise all of them. */
  readonly $total: Signal<number> = computed(() => this.$lastResponse()?.totalRecords ?? 0);

  /** Size of the whole collection, filtered or not. Keeps the last known one while loading. */
  readonly $count: Signal<number> = linkedSignal<number | undefined, number>({
    source: () => {
      if (!this.$filtering()) {
        return this.$response()?.totalRecords;
      }
      return this.collection.hasValue() ? this.collection.value().totalRecords : undefined;
    },
    computation: (total, previous) => total ?? previous?.value ?? 0,
  });

  protected constructor(service: GenericService<T, TCreate, TUpdate>) {
    super(service);
    // Linked signals are lazy: read each response so it is kept even if nothing shows the list.
    effect(() => {
      this.$lastResponse();
      this.$count();
    });
    // The page can end up past the last one, e.g. after deleting its only record. This reads the
    // current response: the last one may belong to another page size, with other page numbers.
    effect(() => {
      const response = this.$response();
      if (response && this.$page() > Math.max(response.totalPages, 1)) {
        this.goTo(Math.max(response.totalPages, 1));
      }
    });
  }

  /**
   * Search and filters to send; an empty object means none. Override it to filter the list.
   *
   * It is a method because the fields above are created before the ones of the subclass.
   */
  protected filters(): PageFilters {
    return {};
  }

  /** Loads a page (starting at 1) of the list or its matches, optionally with another page size. */
  goTo(page: number, pageSize = this.$pageSize()) {
    if (this.$filtering()) {
      if (pageSize !== this.$pageSize()) {
        // The page numbers of the unfiltered list are different with the new size.
        this.$browsePage.set(1);
      }
      this.$matchesPage.set(page);
    } else {
      this.$browsePage.set(page);
    }
    this.$requestedPageSize.set(pageSize);
  }

  /** Orders the whole list and returns to page 1. */
  sort(sort: PageSort | undefined) {
    this.$requestedSort.set(sort);
  }

  /** Re-fetches the current page and, while filtering, the size of the collection. */
  reload() {
    this.resource.reload();
    this.collection.reload();
  }
}
