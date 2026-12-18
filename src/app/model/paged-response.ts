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
  /** Number of records in the whole collection. */
  totalRecords: number;
  totalPages: number;
}

/** Page size used until the user chooses another one. */
export const DEFAULT_PAGE_SIZE = 10;

/** Largest page the backend returns; it reduces higher values to this one. */
export const MAX_PAGE_SIZE = 100;

/** Page sizes offered to the user. */
export const PAGE_SIZE_OPTIONS = [5, DEFAULT_PAGE_SIZE, 25, 50, MAX_PAGE_SIZE];
