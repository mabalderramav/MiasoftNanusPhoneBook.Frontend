import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AgendaService } from '../services/agenda.service';
import { Agenda, AgendaRequest, PhotoChange } from '../model/agenda';
import { CrudStore } from './crud.store';

/** Shared state for agenda entries, plus their photo operations. */
@Service()
export class AgendaStore extends CrudStore<Agenda, AgendaRequest> {
  private readonly agendaService = inject(AgendaService);

  constructor() {
    super(inject(AgendaService));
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
