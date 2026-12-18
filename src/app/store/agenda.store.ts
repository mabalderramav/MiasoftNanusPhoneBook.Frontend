import { computed, debounced, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AgendaService } from '../services/agenda.service';
import {
  Agenda,
  AGENDA_DEFAULT_SORT,
  AGENDA_FILTER_ALL,
  AgendaRequest,
  PhotoChange,
  toAgendaFilters,
} from '../model/agenda';
import { PageFilters } from '../model/paged-response';
import { PagedCrudStore } from './paged-crud.store';

/** Time without typing before the search is sent. */
export const SEARCH_DEBOUNCE_MS = 300;

/**
 * Shared state for agenda entries: the current page, search, quick filter and order, which the
 * backend applies, plus the photo operations.
 */
@Service()
export class AgendaStore extends PagedCrudStore<Agenda, AgendaRequest> {
  private readonly agendaService = inject(AgendaService);

  /** Text typed in the search field. */
  readonly $query = signal('');
  /** Quick filter: `all`, `enabled` or a location id. */
  readonly $chip = signal<string>(AGENDA_FILTER_ALL);

  /** `$query` once the user stops typing. Clearing it does not wait. */
  private readonly typed = debounced(this.$query, (query) =>
    query.trim()
      ? new Promise<void>((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS))
      : undefined,
  );

  /** Text being searched, without outer spaces. */
  readonly $search = computed(() => this.typed.value().trim());

  private readonly $filters = computed(() => toAgendaFilters(this.$search(), this.$chip()));

  constructor() {
    super(inject(AgendaService));
    this.sort(AGENDA_DEFAULT_SORT);
  }

  protected override filters(): PageFilters {
    return this.$filters();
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
