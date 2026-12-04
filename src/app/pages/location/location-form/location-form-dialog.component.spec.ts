import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LocationFormDialogComponent } from './location-form-dialog.component';
import { LocationStore } from '../../../store/location.store';
import { Location } from '../../../model/location';

describe('LocationFormDialogComponent', () => {
  let store: { create: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  function setup(item?: Location) {
    store = { create: vi.fn().mockResolvedValue({}), update: vi.fn().mockResolvedValue({}) };
    dialogRef = { close: vi.fn() };
    TestBed.configureTestingModule({
      imports: [LocationFormDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { item } },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: LocationStore, useValue: store },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(LocationFormDialogComponent);
    fixture.detectChanges();
    return fixture;
  }

  /** Label text of every input / textarea, read through its `aria-labelledby` (MN-53). */
  function fieldLabels(element: HTMLElement): (string | null)[] {
    return Array.from(element.querySelectorAll('input, textarea'), (field) => {
      const labelId = field.getAttribute('aria-labelledby');
      return labelId ? (element.querySelector(`mat-label#${labelId}`)?.textContent?.trim() ?? null) : null;
    });
  }

  it('labels every field through aria-labelledby', () => {
    expect(fieldLabels(setup().nativeElement)).toEqual(['Code', 'Description']);
  });

  it('does not save while required fields are empty', async () => {
    const fixture = setup();
    await fixture.componentInstance.save();

    expect(store.create).not.toHaveBeenCalled();
    expect(dialogRef.close).not.toHaveBeenCalled();
  });

  it('creates a trimmed location and closes with true', async () => {
    const fixture = setup();
    fixture.componentInstance['$model'].set({ code: ' B-N-206 ', description: ' Floor 2 ' });
    await fixture.componentInstance.save();

    expect(store.create).toHaveBeenCalledWith({ code: 'B-N-206', description: 'Floor 2' });
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  it('updates an existing location by id', async () => {
    const fixture = setup({ id: 'l1', code: 'B-N-206', description: 'Floor 2' });
    fixture.componentInstance['$model'].update((model) => ({ ...model, description: 'Second floor' }));
    await fixture.componentInstance.save();

    expect(store.update).toHaveBeenCalledWith('l1', { code: 'B-N-206', description: 'Second floor' });
  });
});
