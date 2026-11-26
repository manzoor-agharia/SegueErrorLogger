import { DatePipe } from '@angular/common';
import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { NotificationsService } from '../../core/services/notifications.service';
import { Notification } from '../../core/models/notification.model';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './notification-bell.html',
  styleUrl: './notification-bell.scss',
})
export class NotificationBell {
  open = signal(false);
  notifications = signal<Notification[]>([]);

  /** Polled by the shell, so the bell and the side-menu badge always agree. */
  readonly unreadCount = inject(NotificationsService).unread;

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly router: Router,
    private readonly hostRef: ElementRef<HTMLElement>,
  ) {}

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.hostRef.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  toggle(): void {
    this.open.update((v) => !v);
    if (this.open()) {
      this.notificationsService.list().subscribe((list) => this.notifications.set(list));
      this.notificationsService.refreshUnread();
    }
  }

  markAllRead(): void {
    this.notificationsService.markAllRead().subscribe(() => {
      this.notifications.set(this.notifications().map((n) => ({ ...n, is_read: true })));
    });
  }

  openNotification(notification: Notification): void {
    if (!notification.is_read) {
      this.notificationsService.markRead(notification.id).subscribe();
      notification.is_read = true;
    }
    this.open.set(false);
    this.router.navigate(['/error-logs'], { queryParams: { open: notification.error_log_id } });
  }
}
