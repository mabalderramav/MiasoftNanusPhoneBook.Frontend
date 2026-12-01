import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ViewportService } from '../viewport.service';

/**
 * Page title block: breadcrumb, title, description and the "New …" action.
 * On phones the action becomes a floating action button.
 */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="text">
      <div class="crumb">{{ crumb() }}</div>
      <h1>{{ title() }}</h1>
      @if (description()) {
        <p>{{ description() }}</p>
      }
    </div>
    @if (actionLabel()) {
      @if ($isPhone()) {
        <button matFab class="fab" type="button" [attr.aria-label]="actionLabel()" (click)="action.emit()">
          <mat-icon>add</mat-icon>
        </button>
      } @else {
        <button matButton="filled" type="button" (click)="action.emit()">
          <mat-icon>add</mat-icon>{{ actionLabel() }}
        </button>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    .crumb {
      font: var(--mat-sys-label-medium);
      color: var(--mat-sys-on-surface-variant);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    h1 {
      margin: 4px 0;
      font: var(--mat-sys-headline-medium);
    }
    p {
      margin: 0;
      color: var(--mat-sys-on-surface-variant);
    }
    .fab {
      position: fixed;
      right: 16px;
      bottom: 24px;
      z-index: 5;
    }
  `,
})
export class PageHeaderComponent {
  readonly crumb = input('');
  readonly title = input.required<string>();
  readonly description = input('');
  readonly actionLabel = input('');
  readonly action = output<void>();

  protected readonly $isPhone = inject(ViewportService).$isPhone;
}
