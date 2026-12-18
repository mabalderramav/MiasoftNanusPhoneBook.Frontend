import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Agenda, AGENDA_FILTER_ALL, AGENDA_FILTER_ENABLED } from '../../model/agenda';
import { PAGE_SIZE_OPTIONS } from '../../model/paged-response';
import { AgendaStore } from '../../store/agenda.store';
import { LocationStore } from '../../store/location.store';
import { WorkAreaStore } from '../../store/work-area.store';
import { CrudPage } from '../../shared/commons/crud-page';
import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { DataTableComponent, TableColumn } from '../../shared/data-table/data-table.component';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { SearchFieldComponent } from '../../shared/search-field/search-field.component';
import { ViewportService } from '../../shared/services/viewport.service';
import { AgendaFormDialogComponent } from './agenda-form/agenda-form-dialog.component';

export type AgendaView = 'cards' | 'table';

const VIEW_STORAGE_KEY = 'pb.agenda.view';

function readStoredView(): AgendaView {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === 'table' ? 'table' : 'cards';
  } catch {
    return 'cards';
  }
}

/** Keeps digits, +, * and # so the number can be dialed. */
export function telHref(number: string | null | undefined): string | null {
  const dialable = (number ?? '').replace(/[^\d+*#]/g, '');
  return dialable ? `tel:${dialable}` : null;
}

/**
 * Agenda (phone directory): cards or table on desktop, a compact call list on phones, with
 * search and quick filters by location and enabled state. The three layouts share one paginator and
 * one order, chosen in the table headers. The backend pages, searches, filters and sorts.
 */
@Component({
  selector: 'app-agenda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressBarModule,
    AvatarComponent,
    DataTableComponent,
    PageHeaderComponent,
    SearchFieldComponent,
  ],
  templateUrl: './agenda.component.html',
  styleUrl: './agenda.component.css',
})
export class AgendaComponent extends CrudPage<Agenda> {
  protected readonly store = inject(AgendaStore);
  protected override query = this.store.$query;
  protected readonly locations = inject(LocationStore);
  private readonly workAreas = inject(WorkAreaStore);
  protected readonly formDialog = AgendaFormDialogComponent;
  protected readonly entityName = 'contact';

  protected readonly $isPhone = inject(ViewportService).$isPhone;
  protected readonly $view = signal<AgendaView>(readStoredView());
  protected readonly ALL = AGENDA_FILTER_ALL;
  protected readonly ENABLED = AGENDA_FILTER_ENABLED;
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly telHref = telHref;

  /** Each key is also a `sortBy` value of the backend, which answers 400 to an unknown one. */
  protected readonly columns: TableColumn<Agenda>[] = [
    {
      key: 'fullName',
      label: 'Contact',
      kind: 'person',
      value: (row) => row.fullName,
      sub: (row) => row.email,
      image: (row) => this.photoUrl(row),
    },
    { key: 'code', label: 'Code', kind: 'code', value: (row) => row.code },
    { key: 'directLine', label: 'Direct line', kind: 'mono', value: (row) => row.directLine ?? '' },
    { key: 'internal', label: 'Internal', kind: 'mono', value: (row) => row.internal ?? '' },
    { key: 'corporate', label: 'Corporate', kind: 'mono', value: (row) => row.corporate ?? '' },
    { key: 'directAccess', label: 'Direct access', kind: 'mono', value: (row) => row.directAccess ?? '' },
    { key: 'workstation', label: 'Workstation', value: (row) => row.workstation?.name ?? '' },
    { key: 'location', label: 'Location', kind: 'code', value: (row) => row.location?.code ?? '' },
    {
      key: 'enabled',
      label: 'Status',
      kind: 'status',
      value: (row) => (row.enabled ? 'Enabled' : 'Disabled'),
      on: (row) => row.enabled,
    },
    { key: 'userCreated', label: 'Created by', value: (row) => row.userCreated?.userName ?? '' },
  ];

  protected describe(item: Agenda): string {
    return item.fullName;
  }

  protected setView(view: AgendaView) {
    this.$view.set(view);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, view);
    } catch {
      // Storage unavailable (private mode…): keep the choice for this session only.
    }
  }

  protected setChip(value: string | undefined) {
    this.store.$chip.set(value || AGENDA_FILTER_ALL);
  }

  protected photoUrl(entry: Agenda): string | null {
    return this.store.photoUrl(entry);
  }

  protected workAreaCode(entry: Agenda): string {
    return this.workAreas.byId(entry.workstation?.workAreaId)?.code ?? '';
  }

  /** Best number to call from the phone list. */
  protected callHref(entry: Agenda): string | null {
    return telHref(entry.directLine) ?? telHref(entry.corporate) ?? telHref(entry.internal);
  }
}
