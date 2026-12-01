import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WorkArea } from '../../model/work-area';
import { WorkAreaStore } from '../../store/work-area.store';
import { CrudPage } from '../../shared/crud-page';
import { DataTableComponent, TableColumn } from '../../shared/data-table/data-table.component';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { SearchFieldComponent } from '../../shared/search-field/search-field.component';
import { WorkareaFormDialogComponent } from './workarea-form-dialog.component';

/** Work areas catalog (RRHH, FINANZAS, TECNOLOGIA…). */
@Component({
  selector: 'app-workarea',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, SearchFieldComponent, DataTableComponent],
  templateUrl: './workarea.component.html',
  styleUrl: './workarea.component.css',
})
export class WorkareaComponent extends CrudPage<WorkArea> {
  protected readonly store = inject(WorkAreaStore);
  protected readonly formDialog = WorkareaFormDialogComponent;
  protected readonly entityName = 'work area';

  protected readonly columns: TableColumn<WorkArea>[] = [
    { key: 'code', label: 'Code', kind: 'code', value: (row) => row.code },
    { key: 'name', label: 'Name', value: (row) => row.name },
    { key: 'description', label: 'Description', value: (row) => row.description ?? '' },
    { key: 'id', label: 'ID', kind: 'mono', value: (row) => row.id },
  ];

  protected describe(item: WorkArea): string {
    return item.code;
  }
}
