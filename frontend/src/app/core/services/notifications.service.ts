import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Notification } from '../models/notification.model';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly base = `${environment.apiUrl}/notifications`;

  /** Unread count shared by the toolbar bell, the side menu and the Notifications page. */
  readonly unread = signal(0);

  constructor(private readonly http: HttpClient) {}

  refreshUnread(): void {
    this.unreadCount().subscribe((res) => this.unread.set(res.count));
  }

  list(unreadOnly = false): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.base, { params: { unread_only: String(unreadOnly) } });
  }

  unreadCount(): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`${this.base}/unread-count`);
  }

  markRead(id: string): Observable<Notification> {
    return this.http
      .post<Notification>(`${this.base}/${id}/read`, {})
      .pipe(tap(() => this.unread.update((c) => Math.max(0, c - 1))));
  }

  markAllRead(): Observable<void> {
    return this.http.post<void>(`${this.base}/read-all`, {}).pipe(tap(() => this.unread.set(0)));
  }
}
