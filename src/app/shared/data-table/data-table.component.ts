import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule, Sort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PageSort } from '../../model/paged-response';
import { AvatarComponent } from '../avatar/avatar.component';

/** How a column renders its value. */
export type ColumnKind = 'text' | 'code' | 'mono' | 'status' | 'person';

/** Column definition for {@link DataTableComponent}. */
export interface TableColumn<T> {
  /** Unique name; also the `sortBy` of `sortChange`. */
  key: string;
  label: string;
  /** Display value; also used for sorting and filtering. */
  value: (row: T) => string;
  kind?: ColumnKind;
  /** Second line for `person` columns. */
  sub?: (row: T) => string;
  /** On/off state for `status` columns. */
  on?: (row: T) => boolean;
  /** Photo URL for `person` columns. */
  image?: (row: T) => string | null;
}

/**
 * Generic MatTable with sorting, pagination, text filtering, an actions column and loading /
 * error / empty states. Rows must have a string `id`. Set `serverPaged` when the caller pages,
 * filters and sorts them.
 */
@Component({
  selector: 'app-data-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    AvatarComponent,
  ],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.css',
})
export class DataTableComponent<T extends { id: string }> {
  readonly rows = input.required<T[]>();
  readonly columns = input.required<TableColumn<T>[]>();
  readonly filter = input('');
  readonly loading = input(false);
  readonly error = input<string | undefined>(undefined);
  /** Accessible name of the table, e.g. "Locations". */
  readonly label = input('Records');
  /** Minimum table width before it scrolls horizontally. */
  readonly minWidth = input(640);
  /** Names a row in the edit / delete button labels. */
  readonly rowLabel = input<(row: T) => string>((row) => row.id);
  /**
   * The rows are already one page, filtered and ordered by the caller. The table shows them as they
   * are: no paginator, `filter` is only used in the empty text, and the headers emit `sortChange`
   * instead of sorting.
   */
  readonly serverPaged = input(false);
  /** Order shown in the headers when `serverPaged` is set. */
  readonly sort = input<PageSort | undefined>(undefined);

  readonly edit = output<T>();
  readonly remove = output<T>();
  readonly retry = output<void>();
  /** Order chosen in the headers. Only emitted when `serverPaged` is set. */
  readonly sortChange = output<PageSort>();

  protected readonly dataSource = new MatTableDataSource<T>([]);
  protected readonly $paginator = viewChild(MatPaginator);
  protected readonly $sort = viewChild(MatSort);
  protected readonly $displayedColumns = computed(() => [
    ...this.columns().map((column) => column.key),
    'actions',
  ]);

  constructor() {
    this.dataSource.sortingDataAccessor = (row, key) =>
      (this.columns().find((column) => column.key === key)?.value(row) ?? '').toLowerCase();
    this.dataSource.filterPredicate = (row, filter) =>
      this.columns().some((column) => column.value(row).toLowerCase().includes(filter));

    effect(() => {
      this.dataSource.paginator = this.$paginator() ?? null;
      // Rows paged by the caller are already in order; sorting them again would mix two criteria.
      this.dataSource.sort = this.serverPaged() ? null : (this.$sort() ?? null);
    });
    effect(() => {
      this.dataSource.data = this.rows();
    });
    effect(() => {
      this.dataSource.filter = this.serverPaged() ? '' : this.filter().trim().toLowerCase();
      this.dataSource.paginator?.firstPage();
    });
  }

  protected onSortChange({ active, direction }: Sort) {
    if (this.serverPaged()) {
      this.sortChange.emit({ sortBy: active, descending: direction === 'desc' });
    }
  }
}
