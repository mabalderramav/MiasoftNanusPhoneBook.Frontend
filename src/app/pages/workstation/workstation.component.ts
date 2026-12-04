import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Workstation } from '../../model/workstation';
import { WorkstationStore } from '../../store/workstation.store';
import { WorkAreaStore } from '../../store/work-area.store';
import { CrudPage } from '../../shared/commons/crud-page';
import { DataTableComponent, TableColumn } from '../../shared/data-table/data-table.component';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { SearchFieldComponent } from '../../shared/search-field/search-field.component';
import { WorkstationFormDialogComponent } from './workstation-form/workstation-form-dialog.component';

/** Workstations catalog; each workstation belongs to a work area. */
@Component({
  selector: 'app-workstation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, SearchFieldComponent, DataTableComponent],
  templateUrl: './workstation.component.html',
  styleUrl: './workstation.component.css',
})
export class WorkstationComponent extends CrudPage<Workstation> {
  protected readonly store = inject(WorkstationStore);
  private readonly workAreas = inject(WorkAreaStore);
  protected readonly formDialog = WorkstationFormDialogComponent;
  protected readonly entityName = 'workstation';

  protected readonly columns: TableColumn<Workstation>[] = [
    { key: 'code', label: 'Code', kind: 'code', value: (row) => row.code },
    { key: 'name', label: 'Name', value: (row) => row.name },
    {
      key: 'workArea',
      label: 'Work area',
      kind: 'code',
      value: (row) => this.workAreas.byId(row.workAreaId)?.code ?? '—',
    },
    { key: 'description', label: 'Description', value: (row) => row.description ?? '' },
  ];

  protected describe(item: Workstation): string {
    return item.code;
  }
}
