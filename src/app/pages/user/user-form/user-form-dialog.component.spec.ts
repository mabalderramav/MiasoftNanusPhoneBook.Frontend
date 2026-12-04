import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserFormDialogComponent } from './user-form-dialog.component';
import { UserStore } from '../../../store/user.store';
import { ProfileStore } from '../../../store/profile.store';
import { User } from '../../../model/user';

const validModel = {
  firstName: 'Ana',
  lastName: 'Gutiérrez',
  email: 'ana@example.com',
  birthdate: '1990-05-17',
  profileId: 'p1',
  states: 1,
  password: 'secret-123',
  address: { country: '', state: '', province: '', district: '', street: '' },
};

const existingUser: User = {
  id: 'u1',
  firstName: 'Ana',
  lastName: 'Gutiérrez',
  userName: 'agutierrez',
  birthdate: '1990-05-17T00:00:00Z',
  email: 'ana@example.com',
  address: { country: 'Bolivia', state: 'La Paz', province: 'Murillo', district: 'Centro', street: 'Av. 6 de Agosto' },
  states: 1,
  dateOfLastChange: '2026-11-30T10:00:00',
  profileId: 'p1',
};

describe('UserFormDialogComponent', () => {
  let store: { create: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };

  function setup(item?: User) {
    store = { create: vi.fn().mockResolvedValue({}), update: vi.fn().mockResolvedValue({}) };
    const profiles = signal([{ id: 'p1', profileName: 'Admin', description: null }]);
    TestBed.configureTestingModule({
      imports: [UserFormDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { item } },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: UserStore, useValue: store },
        { provide: ProfileStore, useValue: { $items: profiles, $count: () => profiles().length } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(UserFormDialogComponent);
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

  const addressLabels = ['Country', 'State', 'Province', 'District', 'Street'];

  it('labels every field through aria-labelledby when creating', () => {
    expect(fieldLabels(setup().nativeElement)).toEqual([
      'First name',
      'Last name',
      'Email',
      'Birthdate',
      'Password',
      ...addressLabels,
    ]);
  });

  it('labels every field through aria-labelledby when editing', () => {
    expect(fieldLabels(setup(existingUser).nativeElement)).toEqual([
      'First name',
      'Last name',
      'Username',
      'Email',
      'Birthdate',
      ...addressLabels,
    ]);
  });

  it('requires a password of at least 8 characters when creating', async () => {
    const fixture = setup();
    fixture.componentInstance['model'].set({ ...validModel, password: 'short' });
    await fixture.componentInstance.save();
    expect(store.create).not.toHaveBeenCalled();
  });

  it('sends a null address and an ISO birthdate when creating', async () => {
    const fixture = setup();
    fixture.componentInstance['model'].set(validModel);
    await fixture.componentInstance.save();

    expect(store.create).toHaveBeenCalledWith({
      firstName: 'Ana',
      lastName: 'Gutiérrez',
      email: 'ana@example.com',
      birthdate: '1990-05-17T00:00:00Z',
      profileId: 'p1',
      states: 1,
      address: null,
      password: 'secret-123',
    });
  });

  it('requires every address field once one is filled', async () => {
    const fixture = setup();
    fixture.componentInstance['model'].set({
      ...validModel,
      address: { ...validModel.address, country: 'Bolivia' },
    });
    await fixture.componentInstance.save();
    expect(store.create).not.toHaveBeenCalled();
  });

  it('rejects an invalid email', async () => {
    const fixture = setup();
    fixture.componentInstance['model'].set({ ...validModel, email: 'not-an-email' });
    await fixture.componentInstance.save();
    expect(store.create).not.toHaveBeenCalled();
  });

  it('updates without a password when editing', async () => {
    const fixture = setup(existingUser);
    await fixture.componentInstance.save();

    expect(store.update).toHaveBeenCalledTimes(1);
    const [id, body] = store.update.mock.calls[0];
    expect(id).toBe('u1');
    expect(body).not.toHaveProperty('password');
    expect(body.address.country).toBe('Bolivia');
    expect(body.birthdate).toBe('1990-05-17T00:00:00Z');
  });
});
