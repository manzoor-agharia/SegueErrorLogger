import { Component } from '@angular/core';

/**
 * Hosts a standalone HTML page (served as-is from `public/sandbox/`) inside the app shell.
 * To change what Sandbox shows, replace `public/sandbox/ehr-app-details.html`.
 */
@Component({
  selector: 'app-sandbox',
  standalone: true,
  template: `
    <iframe class="sandbox-frame" src="sandbox/ehr-app-details.html" title="Sandbox — EHR App Details"></iframe>
  `,
  styles: [
    `
      :host {
        display: block;
        // Fill the viewport below the 64px toolbar, minus the shell's 24px top/bottom padding.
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
    `,
  ],
})
export class Sandbox {}
