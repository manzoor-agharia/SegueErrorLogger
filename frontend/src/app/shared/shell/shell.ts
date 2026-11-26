import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { CURRENT_UI, switchUi, UI_FLAVORS, UI_LABELS, UiFlavor } from '../../core/ui-switcher';
import { NotificationBell } from '../notification-bell/notification-bell';

interface NavItem {
  /** In-app route, or an external URL (opened in a new tab) when `external` is set. */
  path: string;
  external?: boolean;
  label: string;
  icon: string;
  /** Shows the unread-notification count next to the item. */
  badge?: boolean;
}

/** EHR App Details lives on claude.ai, which controls who can see it (it holds EHR secrets). */
const SANDBOX_URL = 'https://claude.ai/artifact/6QyZ4uc1bPNFmwQcdpm6Xs';

const SIDEBAR_PREF_KEY = 'el_sidebar_collapsed';
const MOBILE_MAX_WIDTH = 900;
const POLL_INTERVAL_MS = 30_000;

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgTemplateOutlet, NotificationBell],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell implements OnInit, OnDestroy {
  // Dev-only; compiled out of production builds via environment.prod.ts.
  readonly showUiSwitcher = environment.uiSwitcher;
  readonly uiFlavors = UI_FLAVORS;
  readonly uiLabels = UI_LABELS;
  readonly currentUi = CURRENT_UI;

  private readonly width = signal(typeof window === 'undefined' ? 1400 : window.innerWidth);
  private readonly pref = signal<boolean | null>(Shell.readPref());
  readonly drawerOpen = signal(false);
  readonly mobile = computed(() => this.width() <= MOBILE_MAX_WIDTH);
  /** Icon-only mode: the saved choice wins; otherwise small laptops start collapsed. */
  readonly collapsed = computed(() => !this.mobile() && (this.pref() ?? this.width() < 1100));

  readonly navItems = computed<NavItem[]>(() => {
    const items: NavItem[] = [
      { path: '/error-logs', label: 'Feature/Bugs Tracking', icon: 'bug_report' },
      { path: '/notifications', label: 'Notifications', icon: 'notifications', badge: true },
      { path: SANDBOX_URL, label: 'Sandbox', icon: 'science', external: true },
    ];
    if (this.auth.isSuperAdmin()) {
      items.push({ path: '/users', label: 'Users', icon: 'person' });
    }
    return items;
  });

  private pollHandle?: ReturnType<typeof setInterval>;

  constructor(
    readonly auth: AuthService,
    readonly notifications: NotificationsService,
  ) {}

  ngOnInit(): void {
    this.notifications.refreshUnread();
    this.pollHandle = setInterval(() => this.notifications.refreshUnread(), POLL_INTERVAL_MS);
  }

  ngOnDestroy(): void {
    clearInterval(this.pollHandle);
  }

  private static readPref(): boolean | null {
    try {
      const v = localStorage.getItem(SIDEBAR_PREF_KEY);
      return v === null ? null : v === '1';
    } catch {
      return null;
    }
  }

  toggleSidebar(): void {
    if (this.mobile()) {
      this.drawerOpen.update((v) => !v);
      return;
    }
    const next = !this.collapsed();
    this.pref.set(next);
    try {
      localStorage.setItem(SIDEBAR_PREF_KEY, next ? '1' : '0');
    } catch {
      /* private window: the choice just lasts for this visit */
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    this.width.set(window.innerWidth);
    if (!this.mobile()) this.drawerOpen.set(false);
  }

  /** Reloads into the chosen UI, landing on the same page -- the session carries over. */
  switchTo(flavor: UiFlavor): void {
    switchUi(flavor);
  }

  logout(): void {
    this.auth.logout();
  }
}
