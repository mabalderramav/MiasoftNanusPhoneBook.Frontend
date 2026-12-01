import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Profile } from '../../model/profile';
import { ProfileStore } from '../../store/profile.store';
import { CrudPage } from '../../shared/crud-page';
import { DataTableComponent, TableColumn } from '../../shared/data-table/data-table.component';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { SearchFieldComponent } from '../../shared/search-field/search-field.component';
import { ProfileFormDialogComponent } from './profile-form-dialog.component';

/** Profiles catalog (Admin, User…). */
@Component({
  selector: 'app-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, SearchFieldComponent, DataTableComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent extends CrudPage<Profile> {
  protected readonly store = inject(ProfileStore);
  protected readonly formDialog = ProfileFormDialogComponent;
  protected readonly entityName = 'profile';

  protected readonly columns: TableColumn<Profile>[] = [
    { key: 'profileName', label: 'Profile', kind: 'code', value: (row) => row.profileName },
    { key: 'description', label: 'Description', value: (row) => row.description ?? '' },
    { key: 'id', label: 'ID', kind: 'mono', value: (row) => row.id },
  ];

  protected describe(item: Profile): string {
    return item.profileName;
  }
}
