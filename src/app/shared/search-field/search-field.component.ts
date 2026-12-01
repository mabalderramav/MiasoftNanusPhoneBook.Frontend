import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

/** Search box with a clear button, two-way bound through `[(query)]`. */
@Component({
  selector: 'app-search-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatFormFieldModule, MatInputModule, MatIconModule, MatButtonModule],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic">
      <mat-icon matPrefix>search</mat-icon>
      <input
        matInput
        type="search"
        [placeholder]="placeholder()"
        [attr.aria-label]="placeholder()"
        [value]="query()"
        (input)="query.set($any($event.target).value)" />
      @if (query()) {
        <button matIconButton matSuffix type="button" aria-label="Clear search" (click)="query.set('')">
          <mat-icon>close</mat-icon>
        </button>
      }
    </mat-form-field>
  `,
  styles: `
    :host {
      display: block;
      flex: 1 1 260px;
      max-width: 420px;
    }
    mat-form-field {
      width: 100%;
    }
  `,
})
export class SearchFieldComponent {
  readonly query = model('');
  readonly placeholder = input('Search');
}
