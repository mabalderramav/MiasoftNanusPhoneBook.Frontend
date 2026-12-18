import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { AgendaFormDialogComponent } from './agenda-form-dialog.component';
import { AgendaStore } from '../../../store/agenda.store';
import { LocationStore } from '../../../store/location.store';
import { UserStore } from '../../../store/user.store';
import { WorkstationStore } from '../../../store/workstation.store';
import { Agenda, PhotoChange } from '../../../model/agenda';

const entry: Agenda = {
  id: 'a1',
  code: 'AG-0001',
  fullName: 'Ana Gutiérrez',
  email: 'ana@example.com',
  enabled: true,
  imagePath: 'agendas/old.png',
  directLine: null,
  internal: '1206',
  corporate: null,
  directAccess: null,
  workstation: { id: 'w1', code: 'WS-1', name: 'HR Manager', description: null, workAreaId: 'wa1' },
  location: { id: 'l1', code: 'B-N-206', description: 'Floor 2' },
  userCreated: { id: 'u1', userName: 'mquispe', firstName: 'María', lastName: 'Quispe' },
};

describe('AgendaFormDialogComponent', () => {
  let calls: string[];
  let store: {
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    applyPhotoChange: ReturnType<typeof vi.fn>;
    photoUrl: ReturnType<typeof vi.fn>;
  };
  let dialogRef: { close: ReturnType<typeof vi.fn> };
  let snackBar: { open: ReturnType<typeof vi.fn> };

  function setup(item?: Agenda) {
    calls = [];
    store = {
      create: vi.fn(async () => (calls.push('create'), { ...entry, id: 'new-id' })),
      update: vi.fn(async () => (calls.push('update'), entry)),
      applyPhotoChange: vi.fn(async () => void calls.push('photo')),
      photoUrl: vi.fn((agenda: Agenda) => (agenda.imagePath ? 'http://x/photo' : null)),
    };
    dialogRef = { close: vi.fn() };
    snackBar = { open: vi.fn() };
    const catalog = { $items: () => [], $count: () => 0 };
    TestBed.configureTestingModule({
      imports: [AgendaFormDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { item } },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: AgendaStore, useValue: store },
        { provide: WorkstationStore, useValue: catalog },
        { provide: LocationStore, useValue: catalog },
        { provide: UserStore, useValue: catalog },
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
    const fixture = TestBed.createComponent(AgendaFormDialogComponent);
    fixture.detectChanges();
    return fixture;
  }

  function fillValidModel(fixture: ReturnType<typeof setup>) {
    fixture.componentInstance['model'].set({
      code: 'AG-0002',
      fullName: 'Luis Mamani',
      email: 'luis@example.com',
      enabled: true,
      directLine: '',
      internal: '',
      corporate: '',
      directAccess: '',
      workstationId: 'w1',
      locationId: 'l1',
      userIdCreated: 'u1',
    });
  }

  function choosePhoto(fixture: ReturnType<typeof setup>, change: PhotoChange) {
    fixture.componentInstance['$photoChange'].set(change);
  }

  it('has no free-text image path field any more', () => {
    const element: HTMLElement = setup().nativeElement;
    expect(element.textContent).not.toContain('Image path');
    expect(element.querySelector('app-agenda-photo-field')).not.toBeNull();
  });

  it('shows the current photo of the contact being edited', () => {
    const element: HTMLElement = setup(entry).nativeElement;
    expect(element.querySelector('app-agenda-photo-field img')?.getAttribute('src')).toBe(
      'http://x/photo',
    );
  });

  it('creates the contact first, then uploads the photo with the new id', async () => {
    const fixture = setup();
    fillValidModel(fixture);
    const file = new File(['x'], 'luis.png');
    choosePhoto(fixture, { kind: 'upload', file });
    await fixture.componentInstance.save();

    expect(calls).toEqual(['create', 'photo']);
    expect(store.create.mock.calls[0][0].imagePath).toBeNull();
    expect(store.applyPhotoChange).toHaveBeenCalledWith('new-id', { kind: 'upload', file });
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  it('keeps the current imagePath on update, then removes the photo', async () => {
    const fixture = setup(entry);
    choosePhoto(fixture, { kind: 'remove' });
    await fixture.componentInstance.save();

    expect(calls).toEqual(['update', 'photo']);
    expect(store.update.mock.calls[0][1].imagePath).toBe('agendas/old.png');
    expect(store.applyPhotoChange).toHaveBeenCalledWith('a1', { kind: 'remove' });
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  it('closes without success and explains when only the photo fails', async () => {
    const fixture = setup(entry);
    store.applyPhotoChange.mockRejectedValue(
      new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' }),
    );
    choosePhoto(fixture, { kind: 'remove' });
    await fixture.componentInstance.save();

    expect(dialogRef.close).toHaveBeenCalledWith(false);
    expect(dialogRef.close).not.toHaveBeenCalledWith(true);
    expect(snackBar.open.mock.calls[0][0]).toBe(
      'Contact saved, but the photo could not be updated: You are not authorized to do this.',
    );
  });

  it('stays open when the contact itself cannot be saved', async () => {
    const fixture = setup(entry);
    store.update.mockRejectedValue(
      new HttpErrorResponse({ status: 400, statusText: 'Bad Request' }),
    );
    choosePhoto(fixture, { kind: 'remove' });
    await fixture.componentInstance.save();

    expect(store.applyPhotoChange).not.toHaveBeenCalled();
    expect(dialogRef.close).not.toHaveBeenCalled();
  });
});
