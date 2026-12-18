import { TestBed } from '@angular/core/testing';
import { AgendaPhotoFieldComponent } from './agenda-photo-field.component';
import { PhotoChange } from '../../../../model/agenda';

describe('AgendaPhotoFieldComponent', () => {
  let createObjectURL: ReturnType<typeof vi.fn>;
  let revokeObjectURL: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // jsdom has no object URLs.
    createObjectURL = vi.fn(() => 'blob:preview');
    revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
  });

  function setup(currentUrl: string | null = null) {
    const fixture = TestBed.createComponent(AgendaPhotoFieldComponent);
    fixture.componentRef.setInput('name', 'Ana Gutiérrez');
    fixture.componentRef.setInput('currentUrl', currentUrl);
    fixture.detectChanges();
    return fixture;
  }

  function value(fixture: ReturnType<typeof setup>): PhotoChange {
    return fixture.componentInstance.value();
  }

  /** Simulates picking a file in the hidden input. */
  function pick(fixture: ReturnType<typeof setup>, file: File) {
    const input = fixture.nativeElement.querySelector('input[type=file]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  function buttons(fixture: ReturnType<typeof setup>): string[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
      (button) => button.textContent!.replace(/upload|delete|undo/, '').trim(),
    );
  }

  function click(fixture: ReturnType<typeof setup>, label: string) {
    const all = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    all.find((button) => button.textContent!.includes(label))!.click();
    fixture.detectChanges();
  }

  it('labels the file input for assistive technology and SonarQube', () => {
    const input = setup().nativeElement.querySelector('input[type=file]') as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toBe('Contact photo file');
    expect(input.getAttribute('accept')).toContain('.webp');
  });

  it('offers "Choose photo" without a photo and "Replace" / "Remove" with one', () => {
    expect(buttons(setup())).toEqual(['Choose photo']);
    expect(buttons(setup('http://x/photo'))).toEqual(['Replace photo', 'Remove photo']);
  });

  it('keeps an invalid file out and shows why', () => {
    const fixture = setup();
    pick(fixture, new File(['x'], 'ana.gif', { type: 'image/gif' }));

    expect(value(fixture)).toEqual({ kind: 'keep' });
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain(
      'JPG, PNG or WebP',
    );
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('previews a valid file and marks it for upload', () => {
    const fixture = setup();
    const file = new File(['x'], 'ana.png', { type: 'image/png' });
    pick(fixture, file);

    expect(value(fixture)).toEqual({ kind: 'upload', file });
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('blob:preview');
    expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();
  });

  it('removing a chosen file with no current photo goes back to "keep"', () => {
    const fixture = setup();
    pick(fixture, new File(['x'], 'ana.png'));
    click(fixture, 'Remove photo');

    expect(value(fixture)).toEqual({ kind: 'keep' });
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview');
  });

  it('marks the current photo for removal and undoes it', () => {
    const fixture = setup('http://x/photo');
    click(fixture, 'Remove photo');
    expect(value(fixture)).toEqual({ kind: 'remove' });
    expect(fixture.nativeElement.querySelector('img')).toBeNull();

    click(fixture, 'Undo');
    expect(value(fixture)).toEqual({ kind: 'keep' });
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('http://x/photo');
  });

  it('revokes the preview URL when destroyed', () => {
    const fixture = setup();
    pick(fixture, new File(['x'], 'ana.png'));
    fixture.destroy();

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview');
  });
});
