import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { initials } from '../text';

/** Tonal background / foreground pairs, picked by a hash of the name. */
const TONES: [string, string][] = [
  ['#d7e3ff', '#001b3f'],
  ['#ffdcc4', '#2f1500'],
  ['#c8f0e0', '#002116'],
  ['#f2daff', '#2c0051'],
  ['#ffd9e2', '#3e001d'],
  ['#e2e5c0', '#1b1d00'],
];

/** Round avatar: shows the photo when it loads, otherwise the initials on a tonal background. */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (imageUrl() && !$imageFailed()) {
      <img [src]="imageUrl()" alt="" (error)="$imageFailed.set(true)" />
    } @else {
      <span aria-hidden="true">{{ $initials() }}</span>
    }
  `,
  host: {
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
    '[style.font-size.px]': 'size() * 0.38',
    '[style.background]': '$tone()[0]',
    '[style.color]': '$tone()[1]',
  },
  styles: `
    :host {
      flex: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      overflow: hidden;
      font-weight: 500;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
})
export class AvatarComponent {
  readonly name = input.required<string>();
  readonly imageUrl = input<string | null>(null);
  readonly size = input(40);

  protected readonly $initials = computed(() => initials(this.name()));
  protected readonly $tone = computed(() => {
    let hash = 0;
    for (const char of this.name()) {
      hash = (hash * 31 + char.charCodeAt(0)) | 0;
    }
    return TONES[Math.abs(hash) % TONES.length];
  });
  /** Reset whenever the image URL changes. */
  protected readonly $imageFailed = linkedSignal({ source: this.imageUrl, computation: () => false });
}
