import { computed, Directive, inject, signal, Type } from '@angular/core';
import { EntityStore } from '../../store/entity.store';
import { DialogsService } from '../services/dialogs.service';
import { NotifyService } from '../services/notify.service';
import { capitalize } from './text';

/**
 * Shared behavior for entity list pages: search query, create / edit through a form dialog and
 * delete with confirmation, with snackbar feedback.
 */
@Directive()
export abstract class CrudPage<T extends { id: string }> {
  protected readonly dialogs = inject(DialogsService);
  protected readonly notify = inject(NotifyService);

  /** Text typed in the search field. */
  protected query = signal('');

  protected abstract readonly store: EntityStore<T, unknown, unknown>;
  /** Form dialog component used to create and edit. */
  protected abstract readonly formDialog: Type<unknown>;
  /** Singular entity name in lower case, e.g. "work area". */
  protected abstract readonly entityName: string;
  /** Short text that identifies an item (code, name…). */
  protected abstract describe(item: T): string;

  protected readonly $countText = computed(() => {
    const count = this.store.$count();
    return `${count} ${count === 1 ? 'record' : 'records'}`;
  });

  /** Bound function for `[rowLabel]` on the data table. */
  protected readonly rowLabel = (item: T) => this.describe(item);

  async openNew() {
    if (await this.dialogs.openForm<T>(this.formDialog, {})) {
      this.notify.success(`${capitalize(this.entityName)} created`);
    }
  }

  async edit(item: T) {
    if (await this.dialogs.openForm<T>(this.formDialog, { item })) {
      this.notify.success(`${capitalize(this.entityName)} updated`);
    }
  }

  async remove(item: T) {
    if (!(await this.dialogs.confirmDelete(this.entityName, this.describe(item)))) {
      return;
    }
    try {
      await this.store.remove(item.id);
      this.notify.success(`${capitalize(this.entityName)} deleted`);
    } catch (error) {
      this.notify.error(error);
    }
  }
}
