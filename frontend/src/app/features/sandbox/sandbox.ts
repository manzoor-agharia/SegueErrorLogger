import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import { environment } from '../../../environments/environment';

/**
 * Sandbox: shows the static EHR App Details page in the content area.
 *
 * The page embeds credentials, so it is not a public file: the backend only returns it to a
 * signed-in user (GET /api/sandbox/ehr-app-details, sent with the login token by the auth
 * interceptor). We render the returned HTML in an iframe via srcdoc.
 */
@Component({
  selector: 'app-sandbox',
  standalone: true,
  template: `
    @if (html(); as page) {
      <iframe class="sandbox-frame" [srcdoc]="page" title="Sandbox — EHR App Details" allow="clipboard-write"></iframe>
    } @else {
      <div class="sandbox-frame sandbox-state">{{ error() ?? 'Loading…' }}</div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        /* Fill the viewport below the 64px toolbar, minus the shell's 24px top/bottom padding. */
        height: calc(100vh - 64px - 48px);
        min-height: 420px;
      }
      .sandbox-frame {
        display: block;
        width: 100%;
        height: 100%;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-card);
        background: var(--color-surface);
      }
      .sandbox-state {
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--color-muted);
      }
    `,
  ],
})
export class Sandbox implements OnInit {
  readonly html = signal<SafeHtml | null>(null);
  readonly error = signal<string | null>(null);

  constructor(
    private readonly http: HttpClient,
    private readonly sanitizer: DomSanitizer,
  ) {}

  ngOnInit(): void {
    this.http.get(`${environment.apiUrl}/sandbox/ehr-app-details`, { responseType: 'text' }).subscribe({
      // Our own backend's page (not user input), so it is trusted as-is.
      next: (page) => this.html.set(this.sanitizer.bypassSecurityTrustHtml(page)),
      // A 401 is handled by the auth interceptor (back to the login screen).
      error: (err: HttpErrorResponse) =>
        this.error.set(
          err.status === 404
            ? "The EHR App Details page hasn't been added to the server yet."
            : "Couldn't load Sandbox. Reload the page to try again.",
        ),
    });
  }
}
