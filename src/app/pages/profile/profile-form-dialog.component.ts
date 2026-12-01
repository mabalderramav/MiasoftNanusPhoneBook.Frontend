import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Profile, PROFILE_NAME_SUGGESTIONS } from '../../model/profile';
import { ProfileStore } from '../../store/profile.store';
import { EntityFormDialog } from '../../shared/form-dialog/entity-form-dialog';
import { FormDialogShellComponent } from '../../shared/form-dialog/form-dialog-shell.component';
import { emptyToNull, nullToEmpty } from '../../shared/text';

interface ProfileModel {
  profileName: string;
  description: string;
}

/** Create / edit dialog for a profile. */
@Component({
  selector: 'app-profile-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, MatFormFieldModule, MatInputModule, FormDialogShellComponent],
  template: `
    <app-form-dialog-shell
      [title]="isEdit ? 'Edit profile' : 'New profile'"
      icon="badge"
      [saveLabel]="isEdit ? 'Save changes' : 'Create profile'"
      [saving]="saving()"
      (save)="save()">
      <div class="form-grid">
        <mat-form-field>
          <mat-label>Profile name</mat-label>
          <input matInput [formField]="form.profileName" list="profile-name-options" placeholder="Admin" />
          <datalist id="profile-name-options">
            @for (name of suggestions; track name) {
              <option [value]="name"></option>
            }
          </datalist>
          <mat-hint>Suggested: {{ suggestions.join(', ') }}</mat-hint>
          <mat-error>Profile name is required</mat-error>
        </mat-form-field>
        <mat-form-field class="full">
          <mat-label>Description</mat-label>
          <textarea matInput [formField]="form.description" rows="3"></textarea>
        </mat-form-field>
      </div>
    </app-form-dialog-shell>
  `,
})
export class ProfileFormDialogComponent extends EntityFormDialog<Profile, ProfileModel> {
  private readonly store = inject(ProfileStore);
  protected readonly suggestions = PROFILE_NAME_SUGGESTIONS;

  protected readonly model = signal<ProfileModel>({
    profileName: this.item?.profileName ?? '',
    description: nullToEmpty(this.item?.description),
  });

  protected readonly form = form(this.model, (path) => {
    required(path.profileName);
  });

  protected persist() {
    const body = {
      profileName: this.model().profileName.trim(),
      description: emptyToNull(this.model().description),
    };
    return this.item ? this.store.update(this.item.id, body) : this.store.create(body);
  }
}
