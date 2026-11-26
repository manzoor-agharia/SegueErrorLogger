import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Notification } from '../../core/models/notification.model';
import { NotificationsService } from '../../core/services/notifications.service';

/** Full-page list of the same notifications the toolbar bell shows. */
@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="page-header">
      <h1 class="text-page-title">Notifications</h1>
      <div class="actions">
        <div class="segmented" role="group" aria-label="Show">
          <button type="button" [class.active]="!unreadOnly()" (click)="unreadOnly.set(false)">All</button>
          <button type="button" [class.active]="unreadOnly()" (click)="unreadOnly.set(true)">
            Unread ({{ notificationsService.unread() }})
          </button>
        </div>
        <button class="btn btn-ghost" type="button" [disabled]="notificationsService.unread() === 0" (click)="markAllRead()">
          <i class="material-icons">done_all</i>
          Mark all read
        </button>
      </div>
    </div>

    <div class="card list">
      @if (loading()) {
        <p class="empty">Loading…</p>
      } @else {
        @for (n of visible(); track n.id) {
          <button type="button" class="item" [class.unread]="!n.is_read" (click)="open(n)">
            <span class="dot" [class.dot--visible]="!n.is_read"></span>
            <i class="material-icons type-icon">{{ n.type === 'Assigned' ? 'assignment_ind' : 'add_circle_outline' }}</i>
            <span class="message">{{ n.message }}</span>
            <span class="time">{{ n.created_at | date: 'MMM d, y, h:mm a' }}</span>
          </button>
        } @empty {
          <p class="empty">{{ unreadOnly() ? "You're all caught up." : 'No notifications yet.' }}</p>
        }
      }
    </div>
  `,
  styles: [
    `
      .page-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 16px;
      }
      .actions {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .segmented {
        display: inline-flex;
        padding: 2px;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-base);
        background: var(--color-surface);

        button {
          padding: 6px 14px;
          border: 0;
          border-radius: calc(var(--radius-base) - 2px);
          background: transparent;
          color: var(--color-ink-2);
          font: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        button.active {
          background: var(--color-primary);
          color: var(--color-on-primary);
        }
      }
      .list {
        padding: 0;
        overflow: hidden;
      }
      .item {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        padding: 14px 18px;
        border: 0;
        border-bottom: 1px solid var(--color-border);
        background: none;
        color: var(--color-ink-2);
        font: inherit;
        font-size: 14px;
        text-align: left;
        cursor: pointer;

        &:last-child {
          border-bottom: 0;
        }
        &:hover {
          background: var(--color-side);
        }
        &.unread {
          background: var(--color-primary-soft);
          color: var(--color-ink);
          font-weight: 600;
        }
      }
      .dot {
        flex: 0 0 8px;
        height: 8px;
        border-radius: 50%;
        background: transparent;
      }
      .dot--visible {
        background: var(--color-primary);
      }
      .type-icon {
        font-size: 20px;
        color: var(--color-muted);
      }
      .message {
        flex: 1 1 auto;
      }
      .time {
        flex: 0 0 auto;
        font-size: 12px;
        font-weight: 400;
        color: var(--color-muted);
        white-space: nowrap;
      }
      .empty {
        margin: 0;
        padding: 32px 0;
        text-align: center;
        color: var(--color-muted);
      }
    `,
  ],
})
export class Notifications implements OnInit {
  readonly items = signal<Notification[]>([]);
  readonly loading = signal(true);
  readonly unreadOnly = signal(false);
  readonly visible = computed(() => (this.unreadOnly() ? this.items().filter((n) => !n.is_read) : this.items()));

  constructor(
    readonly notificationsService: NotificationsService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.notificationsService.refreshUnread();
    this.notificationsService.list().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  markAllRead(): void {
    this.notificationsService.markAllRead().subscribe(() => {
      this.items.update((list) => list.map((n) => ({ ...n, is_read: true })));
    });
  }

  open(n: Notification): void {
    if (!n.is_read) {
      this.notificationsService.markRead(n.id).subscribe();
      this.items.update((list) => list.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
    }
    this.router.navigate(['/error-logs'], { queryParams: { open: n.error_log_id } });
  }
}
