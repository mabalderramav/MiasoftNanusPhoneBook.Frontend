import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AGENDA_PHOTO_ACCEPT, PhotoChange, validateAgendaPhoto } from '../../../../model/agenda';
import { AvatarComponent } from '../../../../shared/avatar/avatar.component';

/**
 * Photo picker for the agenda form: shows the current photo (or the initials), lets the user choose,
 * replace or remove it, and previews the chosen file. Nothing is sent here; the form dialog applies
 * the resulting `PhotoChange` after the contact is saved.
 */
@Component({
  selector: 'app-agenda-photo-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, AvatarComponent],
  templateUrl: './agenda-photo-field.component.html',
  styleUrl: './agenda-photo-field.component.css',
})
export class AgendaPhotoFieldComponent {
  /** Contact name, for the initials shown when there is no photo. */
  readonly name = input.required<string>();
  /** URL of the photo the contact has now, or null. */
  readonly currentUrl = input<string | null>(null);
  /** The change to apply on save (two-way bound). */
  readonly value = model<PhotoChange>({ kind: 'keep' });

  protected readonly accept = AGENDA_PHOTO_ACCEPT;
  /** Validation message for the last picked file. */
  protected readonly $error = signal<string | null>(null);
  /** Object URL previewing the chosen file. */
  private readonly $previewUrl = signal<string | null>(null);

  /** Image shown in the avatar: chosen file, current photo, or none after "Remove". */
  protected readonly $shownUrl = computed(() => {
    const change = this.value();
    if (change.kind === 'upload') {
      return this.$previewUrl();
    }
    return change.kind === 'remove' ? null : this.currentUrl();
  });

  /** "Undo" only makes sense when there is a current photo to go back to. */
  protected readonly $canUndo = computed(() => this.value().kind !== 'keep' && !!this.currentUrl());

  protected readonly $status = computed(() => {
    switch (this.value().kind) {
      case 'upload':
        return 'New photo selected. It is uploaded when you save.';
      case 'remove':
        return 'The photo is removed when you save.';
      default:
        return 'JPG, PNG or WebP, up to 2 MB.';
    }
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.setPreview(null));
  }

  /** Reads the file picked in the hidden input, validates it and keeps it as the new photo. */
  protected pick(fileInput: HTMLInputElement) {
    const file = fileInput.files?.[0];
    // Clear the input so picking the same file again still fires `change`.
    fileInput.value = '';
    if (!file) {
      return;
    }
    const error = validateAgendaPhoto(file);
    this.$error.set(error);
    if (error) {
      return;
    }
    this.setPreview(file);
    this.value.set({ kind: 'upload', file });
  }

  /** Drops the chosen file; marks the current photo for deletion when there is one. */
  protected remove() {
    this.$error.set(null);
    this.setPreview(null);
    this.value.set(this.currentUrl() ? { kind: 'remove' } : { kind: 'keep' });
  }

  /** Goes back to the current photo. */
  protected undo() {
    this.$error.set(null);
    this.setPreview(null);
    this.value.set({ kind: 'keep' });
  }

  /** Replaces the preview object URL, revoking the previous one. */
  private setPreview(file: File | null) {
    const previous = this.$previewUrl();
    if (previous) {
      URL.revokeObjectURL(previous);
    }
    this.$previewUrl.set(file ? URL.createObjectURL(file) : null);
  }
}
