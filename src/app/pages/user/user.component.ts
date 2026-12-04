import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { formatDate } from '@angular/common';
import { formatAddress, User, USER_STATES } from '../../model/user';
import { UserStore } from '../../store/user.store';
import { ProfileStore } from '../../store/profile.store';
import { CrudPage } from '../../shared/commons/crud-page';
import { DataTableComponent, TableColumn } from '../../shared/data-table/data-table.component';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { SearchFieldComponent } from '../../shared/search-field/search-field.component';
import { UserFormDialogComponent } from './user-form/user-form-dialog.component';

/** Users catalog. */
@Component({
  selector: 'app-user',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, SearchFieldComponent, DataTableComponent],
  templateUrl: './user.component.html',
  styleUrl: './user.component.css',
})
export class UserComponent extends CrudPage<User> {
  protected readonly store = inject(UserStore);
  private readonly profiles = inject(ProfileStore);
  protected readonly formDialog = UserFormDialogComponent;
  protected readonly entityName = 'user';

  protected readonly columns: TableColumn<User>[] = [
    {
      key: 'name',
      label: 'User',
      kind: 'person',
      value: (row) => `${row.firstName} ${row.lastName}`,
      sub: (row) => row.email,
    },
    { key: 'userName', label: 'Username', kind: 'mono', value: (row) => row.userName },
    {
      key: 'profile',
      label: 'Profile',
      kind: 'code',
      value: (row) => this.profiles.byId(row.profileId)?.profileName ?? '—',
    },
    {
      key: 'birthdate',
      label: 'Birthdate',
      value: (row) => (row.birthdate ? formatDate(row.birthdate, 'yyyy-MM-dd', 'en-US') : ''),
    },
    {
      key: 'states',
      label: 'State',
      kind: 'status',
      value: (row) =>
        USER_STATES.find((state) => state.value === row.states)?.label ?? String(row.states),
      on: (row) => row.states === USER_STATES[0].value,
    },
    { key: 'address', label: 'Address', value: (row) => formatAddress(row.address) },
  ];

  protected describe(item: User): string {
    return item.userName || `${item.firstName} ${item.lastName}`;
  }
}
