import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Location } from '../../model/location';
import { LocationStore } from '../../store/location.store';
import { CrudPage } from '../../shared/crud-page';
import { DataTableComponent, TableColumn } from '../../shared/data-table/data-table.component';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { SearchFieldComponent } from '../../shared/search-field/search-field.component';
import { LocationFormDialogComponent } from './location-form-dialog.component';

/**
 * Locations catalog: searchable, sortable, paginated table with create, edit and delete.
 */
@Component({
  selector: 'app-location',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, SearchFieldComponent, DataTableComponent],
  templateUrl: './location.component.html',
  styleUrl: './location.component.css',
})
export class LocationComponent extends CrudPage<Location> {
  protected readonly store = inject(LocationStore);
  protected readonly formDialog = LocationFormDialogComponent;
  protected readonly entityName = 'location';

  protected readonly columns: TableColumn<Location>[] = [
    { key: 'code', label: 'Code', kind: 'code', value: (row) => row.code },
    { key: 'description', label: 'Description', value: (row) => row.description },
    { key: 'id', label: 'ID', kind: 'mono', value: (row) => row.id },
  ];

  protected describe(item: Location): string {
    return item.code;
  }
}
