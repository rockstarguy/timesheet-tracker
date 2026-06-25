import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';

interface NavItem {
  label: string;
  path: string;
  icon: 'dashboard' | 'timesheet' | 'approval' | 'leave';
}

const BREADCRUMB_LABELS: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard/timesheet': 'Request Timesheet',
  '/dashboard/approval': 'Approval',
  '/dashboard/leave-credits': 'Leave Credits',
  '/dashboard/settings': 'Settings',
  '/dashboard/change-password': 'Change Password',
  '/dashboard/faq': 'FAQ',
};

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-layout.html',
})
export class DashboardLayout {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly sidebarOpen = signal(true);
  protected readonly profileMenuOpen = signal(false);
  protected readonly notificationsOpen = signal(false);
  protected readonly breadcrumbLabel = signal(this.resolveBreadcrumb(this.router.url));

  protected readonly navItems: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { label: 'Request Timesheet', path: '/dashboard/timesheet', icon: 'timesheet' },
    { label: 'Approval', path: '/dashboard/approval', icon: 'approval' },
    { label: 'Leave Credits', path: '/dashboard/leave-credits', icon: 'leave' },
  ];

  protected readonly initials = computed(() => {
    const name = this.authService.user()?.fullname ?? '';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => this.breadcrumbLabel.set(this.resolveBreadcrumb(event.urlAfterRedirects)));
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  toggleProfileMenu(): void {
    this.notificationsOpen.set(false);
    this.profileMenuOpen.update((open) => !open);
  }

  closeProfileMenu(): void {
    this.profileMenuOpen.set(false);
  }

  toggleNotifications(): void {
    this.profileMenuOpen.set(false);
    this.notificationsOpen.update((open) => !open);
  }

  closeNotifications(): void {
    this.notificationsOpen.set(false);
  }

  logout(): void {
    this.closeProfileMenu();
    this.authService.logout();
    this.router.navigateByUrl('/login');
  }

  private resolveBreadcrumb(url: string): string {
    const path = url.split('?')[0];
    return BREADCRUMB_LABELS[path] ?? 'Dashboard';
  }
}
