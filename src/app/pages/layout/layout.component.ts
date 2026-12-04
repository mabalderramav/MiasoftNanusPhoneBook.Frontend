import { ChangeDetectionStrategy, Component, inject, linkedSignal, Signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { ViewportService } from '../../shared/services/viewport.service';
import { AgendaStore } from '../../store/agenda.store';
import { LocationStore } from '../../store/location.store';
import { ProfileStore } from '../../store/profile.store';
import { UserStore } from '../../store/user.store';
import { WorkAreaStore } from '../../store/work-area.store';
import { WorkstationStore } from '../../store/workstation.store';

/** One entry of the side navigation. */
interface NavItem {
  path: string;
  label: string;
  icon: string;
  count: Signal<number>;
}

/**
 * Application shell: top app bar, responsive side navigation (side mode on desktop, overlay on
 * phones) and the routed page.
 */
@Component({
  selector: 'app-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css',
})
export class LayoutComponent {
  protected readonly $isPhone = inject(ViewportService).$isPhone;
  /** Open by default on desktop, closed by default on phones. */
  protected readonly $navOpen = linkedSignal(() => !this.$isPhone());

  protected readonly directory: NavItem[] = [
    { path: '/agenda', label: 'Agenda', icon: 'contacts', count: inject(AgendaStore).$count },
  ];

  protected readonly catalogs: NavItem[] = [
    { path: '/locations', label: 'Locations', icon: 'location_on', count: inject(LocationStore).$count },
    { path: '/profiles', label: 'Profiles', icon: 'badge', count: inject(ProfileStore).$count },
    { path: '/users', label: 'Users', icon: 'group', count: inject(UserStore).$count },
    { path: '/work-areas', label: 'Work areas', icon: 'domain', count: inject(WorkAreaStore).$count },
    { path: '/workstations', label: 'Workstations', icon: 'desk', count: inject(WorkstationStore).$count },
  ];

  protected toggleNav() {
    this.$navOpen.update((open) => !open);
  }

  /** Closes the overlay menu after navigating on phones. */
  protected onNavigate() {
    if (this.$isPhone()) {
      this.$navOpen.set(false);
    }
  }
}
