/**
 * One page of records plus the metadata to navigate the pages (PagedResponseDto).
 *
 * @template T - The record returned by the backend.
 */
export interface PagedResponse<T> {
  data: T[];
  /** 1-based page number. */
  page: number;
  pageSize: number;
  /** Number of records that match the search and filters, in all the pages. */
  totalRecords: number;
  totalPages: number;
}

/** Page size used until the user chooses another one. */
export const DEFAULT_PAGE_SIZE = 5;

/** Largest page the backend returns; it reduces higher values to this one. */
export const MAX_PAGE_SIZE = 100;

/** Page sizes offered to the user. */
export const PAGE_SIZE_OPTIONS = [DEFAULT_PAGE_SIZE, 10, 25, 50, MAX_PAGE_SIZE];

/** Order of a paged list, with the names of the backend parameters. */
export interface PageSort {
  /** Field that orders the list. */
  sortBy: string;
  descending: boolean;
}

/**
 * Search and filter parameters of a paged list. Leave out the ones that are not used: the backend
 * rejects empty values.
 */
export type PageFilters = Record<string, string | boolean>;
