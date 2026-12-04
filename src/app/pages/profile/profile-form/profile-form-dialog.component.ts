import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Profile, PROFILE_NAME_SUGGESTIONS } from '../../../model/profile';
import { ProfileStore } from '../../../store/profile.store';
import { EntityFormDialog } from '../../../shared/form-dialog/entity-form-dialog';
import { FormDialogShellComponent } from '../../../shared/form-dialog/form-dialog-shell.component';
import { emptyToNull, nullToEmpty } from '../../../shared/commons/text';

interface ProfileModel {
  profileName: string;
  description: string;
}

/** Create / edit dialog for a profile. */
@Component({
  selector: 'app-profile-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, MatFormFieldModule, MatInputModule, FormDialogShellComponent],
  templateUrl: './profile-form-dialog.component.html',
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
