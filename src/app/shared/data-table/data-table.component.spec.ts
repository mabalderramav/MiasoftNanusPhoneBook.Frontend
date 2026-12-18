import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DataTableComponent } from './data-table.component';

interface Row {
  id: string;
  name: string;
}

describe('DataTableComponent', () => {
  const rows: Row[] = ['Delta', 'Alfa', 'Charlie', 'Bravo', 'Foxtrot', 'Echo', 'Golf'].map(
    (name, index) => ({ id: `${index}`, name }),
  );
  let fixture: ComponentFixture<DataTableComponent<Row>>;

  async function render(inputs: Record<string, unknown> = {}) {
    fixture = TestBed.createComponent(DataTableComponent<Row>);
    fixture.componentRef.setInput('rows', rows);
    fixture.componentRef.setInput('columns', [
      { key: 'name', label: 'Name', value: (row: Row) => row.name },
    ]);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const names = () =>
    Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('tr[data-row-id] td:first-child'),
      (cell) => cell.textContent?.trim(),
    );

  async function clickHeader() {
    const header = (fixture.nativeElement as HTMLElement).querySelector(
      'th .mat-sort-header-container',
    );
    (header as HTMLElement).click();
    await fixture.whenStable();
  }

  it('pages, sorts and filters the rows by default', async () => {
    const element = await render();
    expect(element.querySelector('mat-paginator')).not.toBeNull();
    expect(names()).toEqual(['Delta', 'Alfa', 'Charlie', 'Bravo', 'Foxtrot']);

    await clickHeader();
    expect(names()).toEqual(['Alfa', 'Bravo', 'Charlie', 'Delta', 'Echo']);

    fixture.componentRef.setInput('filter', 'golf');
    await fixture.whenStable();
    expect(names()).toEqual(['Golf']);
  });

  it('shows the rows as they are when the caller pages them', async () => {
    const element = await render({ serverPaged: true, filter: 'not a column value' });
    expect(element.querySelector('mat-paginator')).toBeNull();
    expect(names()).toEqual(rows.map((row) => row.name));

    await clickHeader();
    expect(names()).toEqual(rows.map((row) => row.name));
  });

  it('names the search in the empty text when the caller pages the rows', async () => {
    const element = await render({ serverPaged: true, rows: [], filter: 'zulu' });
    expect(element.textContent).toContain('No records match "zulu".');
  });
});
