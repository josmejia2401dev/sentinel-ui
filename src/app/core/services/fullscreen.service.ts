import { Injectable, signal } from '@angular/core';

interface WebkitFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface WebkitFullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

@Injectable({ providedIn: 'root' })
export class FullscreenService {
  readonly activeTargetId = signal<string | null>(null);

  constructor() {
    if (typeof document !== 'undefined') {
      const onChange = () => {
        const doc = document as WebkitFullscreenDocument;
        const nativeFs = doc.fullscreenElement || doc.webkitFullscreenElement;
        if (!nativeFs && !document.body.classList.contains('sentinel-fs-lock')) {
          this.activeTargetId.set(null);
        }
      };
      document.addEventListener('fullscreenchange', onChange);
      document.addEventListener('webkitfullscreenchange', onChange);
    }
  }

  isFullscreen(targetId: string): boolean {
    return this.activeTargetId() === targetId;
  }

  async toggle(targetId: string, element: HTMLElement | null): Promise<void> {
    if (this.isFullscreen(targetId)) {
      await this.exit();
      return;
    }
    await this.enter(targetId, element);
  }

  async enter(targetId: string, element: HTMLElement | null): Promise<void> {
    this.activeTargetId.set(targetId);
    if (typeof document !== 'undefined') {
      document.body.classList.add('sentinel-fs-lock');
    }

    if (!element) return;
    const el = element as WebkitFullscreenElement;
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
    } catch {
      // Fallback CSS pseudo-fullscreen ya activo vía activeTargetId + sentinel-fullscreen-stage
    }
  }

  async exit(): Promise<void> {
    this.activeTargetId.set(null);
    if (typeof document !== 'undefined') {
      document.body.classList.remove('sentinel-fs-lock');
      const doc = document as WebkitFullscreenDocument;
      try {
        if (doc.fullscreenElement && doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // Ignorar
      }
    }
  }
}
