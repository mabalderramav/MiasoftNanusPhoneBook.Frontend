import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LocationComponent } from './location.component';
import { environment } from '../../../environments/environment';

describe('LocationComponent', () => {
  it('renders locations from the backend in the table', async () => {
    TestBed.configureTestingModule({
      imports: [LocationComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);

    const fixture = TestBed.createComponent(LocationComponent);
    fixture.detectChanges();
    TestBed.tick();
    http.expectOne(`${environment.HOST}/api/v1/locations`).flush([
      { id: '1', code: 'B-N-206', description: 'Floor 2' },
      { id: '2', code: 'B-N-506', description: 'Floor 5' },
    ]);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const codes = Array.from(element.querySelectorAll('tr[data-row-id] .code'), (cell) =>
      cell.textContent?.trim(),
    );
    expect(codes).toEqual(['B-N-206', 'B-N-506']);
    expect(element.textContent).toContain('2 records');
    http.verify();
  });
});
