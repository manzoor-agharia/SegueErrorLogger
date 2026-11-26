import { Component, ElementRef, HostListener, viewChild } from '@angular/core';

/** What the hosted page exposes so we can warn before leaving with unsaved edits. */
interface SandboxWindow extends Window {
  hasUnsavedChanges?: () => boolean;
}

/**
 * Sandbox: shows the EHR App Details page (public/sandbox/ehr-app-details.html) in the content area.
 * It runs on the same origin, so it reuses the signed-in user's token to call /api/sandbox; the
 * EHR data itself (it includes secrets) lives only in the database, never in a static file.
 */
@Component({
  selector: 'app-sandbox',
  standalone: true,
  template: `
    <iframe
      #frame
      class="sandbox-frame"
      src="sandbox/ehr-app-details.html"
      title="Sandbox — EHR App Details"
      allow="clipboard-write"
    ></iframe>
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
    `,
  ],
})
export class Sandbox {
  private readonly frame = viewChild.required<ElementRef<HTMLIFrameElement>>('frame');

  hasUnsavedChanges(): boolean {
    try {
      const win = this.frame().nativeElement.contentWindow as SandboxWindow | null;
      return win?.hasUnsavedChanges?.() ?? false;
    } catch {
      return false;
    }
  }

  /** Used by the route's canDeactivate guard when switching menu items. */
  confirmLeave(): boolean {
    return !this.hasUnsavedChanges() || confirm('You have unsaved changes in Sandbox. Leave without saving?');
  }

  /** Closing the tab or reloading: the iframe's own beforeunload doesn't reach the browser prompt. */
  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
}
