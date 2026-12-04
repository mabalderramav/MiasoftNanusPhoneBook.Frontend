import { TestBed } from '@angular/core/testing';
import { SearchFieldComponent } from './search-field.component';

describe('SearchFieldComponent', () => {
  function setup(placeholder?: string) {
    const fixture = TestBed.createComponent(SearchFieldComponent);
    if (placeholder) {
      fixture.componentRef.setInput('placeholder', placeholder);
    }
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('input') as HTMLInputElement;
  }

  it('labels the input with the placeholder text', () => {
    const input = setup('Search code or description');

    expect(input.getAttribute('aria-label')).toBe('Search code or description');
    expect(input.placeholder).toBe('Search code or description');
  });

  it('falls back to "Search" when no placeholder is given', () => {
    expect(setup().getAttribute('aria-label')).toBe('Search');
  });
});
