import { inject, Service } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

/** Below this width the app switches to its phone layout (from the MN-15 template). */
export const PHONE_QUERY = '(max-width: 759.98px)';

/** Exposes responsive breakpoints as signals. */
@Service()
export class ViewportService {
  private readonly breakpointObserver = inject(BreakpointObserver);

  /** True on phone-sized screens (< 760 px). */
  readonly $isPhone = toSignal(
    this.breakpointObserver.observe(PHONE_QUERY).pipe(map((state) => state.matches)),
    { initialValue: this.breakpointObserver.isMatched(PHONE_QUERY) },
  );
}
