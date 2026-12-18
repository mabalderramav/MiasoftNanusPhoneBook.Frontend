import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the shell with the Directory and Catalogs menus', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    TestBed.tick();
    // The shell loads every store for the navigation counts.
    TestBed.inject(HttpTestingController)
      .match(() => true)
      .forEach((request) =>
        request.flush(
          request.request.url.endsWith('/agendas')
            ? { data: [], page: 1, pageSize: 10, totalRecords: 102, totalPages: 11 }
            : [],
        ),
      );
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('mat-toolbar')?.textContent).toContain('Phonebook');
    const links = Array.from(element.querySelectorAll('nav a'), (link) => ({
      href: link.getAttribute('href'),
      label: link.querySelector('[matListItemTitle]')?.textContent?.trim(),
    }));
    expect(links).toEqual([
      { href: '/agenda', label: 'Agenda' },
      { href: '/locations', label: 'Locations' },
      { href: '/profiles', label: 'Profiles' },
      { href: '/users', label: 'Users' },
      { href: '/work-areas', label: 'Work areas' },
      { href: '/workstations', label: 'Workstations' },
    ]);
    // Agenda counts every contact, not only the ones of the loaded page.
    expect(element.querySelector('a[href="/agenda"] .count')?.textContent).toBe('102');
  });
});
