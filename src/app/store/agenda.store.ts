import { computed, inject, linkedSignal, Service, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { AgendaService } from '../services/agenda.service';
import {
  Agenda,
  AGENDA_FILTER_ALL,
  AgendaRequest,
  filterAgendas,
  PhotoChange,
} from '../model/agenda';
import { httpErrorMessage } from '../shared/errors/http-error';
import { PagedCrudStore } from './paged-crud.store';

/**
 * Shared state for agenda entries: the current page, search and quick filter, plus the photo
 * operations.
 *
 * The backend cannot search or filter, so while a search or filter is active the store loads every
 * entry and filters and pages them here. Otherwise it only loads the current page.
 */
@Service()
export class AgendaStore extends PagedCrudStore<Agenda, AgendaRequest> {
  private readonly agendaService = inject(AgendaService);

  /** Text typed in the search field. */
  readonly $query = signal('');
  /** Quick filter: `all`, `enabled` or a location id. */
  readonly $chip = signal<string>(AGENDA_FILTER_ALL);
  private readonly $filtering = computed(
    () => !!this.$query().trim() || this.$chip() !== AGENDA_FILTER_ALL,
  );

  /** Every entry. Requested only while filtering (undefined params send no request). */
  private readonly directory = rxResource({
    params: () => this.$filtering() || undefined,
    stream: () => this.agendaService.findAll(),
  });

  private readonly $matches = computed(() =>
    this.directory.hasValue()
      ? filterAgendas(this.directory.value(), this.$query(), this.$chip())
      : [],
  );

  /**
   * Page of the matches; back to 1 when the search or the filter changes. `$page` is kept apart, so
   * clearing the search returns to the page the user was on.
   */
  private readonly $matchesPage = linkedSignal({
    source: () => [this.$query(), this.$chip()],
    computation: () => 1,
  });

  /** Number of entries to page through: the matches while filtering, otherwise all of them. */
  readonly $total = computed(() => (this.$filtering() ? this.$matches().length : this.$count()));

  /** Page shown, starting at 1. */
  readonly $currentPage = computed(() =>
    this.$filtering()
      ? Math.min(this.$matchesPage(), Math.max(Math.ceil(this.$total() / this.$pageSize()), 1))
      : this.$page(),
  );

  /** Entries of the page shown. */
  readonly $rows = computed(() => {
    if (!this.$filtering()) {
      return this.$items();
    }
    const start = (this.$currentPage() - 1) * this.$pageSize();
    return this.$matches().slice(start, start + this.$pageSize());
  });

  /** True while the entries to show are loading. */
  readonly $listLoading = computed(() =>
    this.$filtering() ? this.directory.isLoading() : this.$loading(),
  );

  /** User-facing error of the entries to show, or undefined. */
  readonly $listError = computed(() => {
    if (!this.$filtering()) {
      return this.$error();
    }
    const error = this.directory.error();
    return error ? httpErrorMessage(error) : undefined;
  });

  constructor() {
    super(inject(AgendaService));
  }

  /** Shows a page (starting at 1) of the entries or, while filtering, of the matches. */
  override goTo(page: number, pageSize = this.$pageSize()) {
    if (!this.$filtering()) {
      super.goTo(page, pageSize);
      return;
    }
    if (pageSize !== this.$pageSize()) {
      // The page numbers of the unfiltered list are different with the new size.
      super.goTo(1, pageSize);
    }
    this.$matchesPage.set(page);
  }

  /** Re-fetches the current page and, while filtering, every entry. */
  override reload() {
    super.reload();
    this.directory.reload();
  }

  /** URL of an entry's photo (versioned by `imagePath`), or null when it has none. */
  photoUrl(entry: Agenda): string | null {
    return entry.imagePath ? this.agendaService.photoUrl(entry.id, entry.imagePath) : null;
  }

  /** Uploads or replaces an entry's photo and reloads the list. */
  async uploadPhoto(id: string, file: File): Promise<Agenda> {
    const updated = await firstValueFrom(this.agendaService.uploadPhoto(id, file));
    this.reload();
    return updated;
  }

  /** Deletes an entry's photo and reloads the list. */
  async removePhoto(id: string): Promise<void> {
    await firstValueFrom(this.agendaService.deletePhoto(id));
    this.reload();
  }

  /** Applies the photo change chosen in the form dialog. `keep` sends nothing. */
  async applyPhotoChange(id: string, change: PhotoChange): Promise<void> {
    switch (change.kind) {
      case 'upload':
        await this.uploadPhoto(id, change.file);
        break;
      case 'remove':
        await this.removePhoto(id);
        break;
      case 'keep':
        break;
    }
  }
}
