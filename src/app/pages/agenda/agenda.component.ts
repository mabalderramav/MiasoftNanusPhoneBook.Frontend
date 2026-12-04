import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Agenda } from '../../model/agenda';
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
const ALL = 'all';
const ENABLED = 'enabled';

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

/** Text searched by the agenda search box. */
export function agendaSearchText(entry: Agenda): string {
  return [
    entry.code,
    entry.fullName,
    entry.email,
    entry.directLine,
    entry.internal,
    entry.corporate,
    entry.directAccess,
    entry.workstation?.name,
    entry.workstation?.code,
    entry.location?.code,
    entry.userCreated?.userName,
  ]
    .filter((part) => !!part)
    .join(' ')
    .toLowerCase();
}

/**
 * Agenda (phone directory): cards or table on desktop, a compact call list on phones, with
 * search and quick filters by location and enabled state.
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
  protected readonly locations = inject(LocationStore);
  private readonly workAreas = inject(WorkAreaStore);
  protected readonly formDialog = AgendaFormDialogComponent;
  protected readonly entityName = 'contact';

  protected readonly $isPhone = inject(ViewportService).$isPhone;
  protected readonly $view = signal<AgendaView>(readStoredView());
  /** Quick filter: 'all', 'enabled' or a location id. */
  protected readonly $chip = signal<string>(ALL);
  protected readonly ALL = ALL;
  protected readonly ENABLED = ENABLED;
  protected readonly telHref = telHref;

  /** Entries that pass the quick filter (the table applies the search itself). */
  protected readonly $chipFiltered = computed(() => {
    const chip = this.$chip();
    const items = this.store.$items();
    if (chip === ALL) {
      return items;
    }
    if (chip === ENABLED) {
      return items.filter((entry) => entry.enabled);
    }
    return items.filter((entry) => entry.location?.id === chip);
  });

  /** Entries that pass the quick filter and the search (cards and phone list). */
  protected readonly $filtered = computed(() => {
    const query = this.query().trim().toLowerCase();
    const items = this.$chipFiltered();
    return query ? items.filter((entry) => agendaSearchText(entry).includes(query)) : items;
  });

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
    this.$chip.set(value || ALL);
  }

  protected photoUrl(entry: Agenda): string | null {
    return entry.imagePath ? this.store.photoUrl(entry.id) : null;
  }

  protected workAreaCode(entry: Agenda): string {
    return this.workAreas.byId(entry.workstation?.workAreaId)?.code ?? '';
  }

  /** Best number to call from the phone list. */
  protected callHref(entry: Agenda): string | null {
    return telHref(entry.directLine) ?? telHref(entry.corporate) ?? telHref(entry.internal);
  }
}
