import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { DetectionEvent } from '../../../core/models/nvr.models';
import { FullscreenService } from '../../../core/services/fullscreen.service';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

@Component({
  selector: 'app-media-preview-dialog',
  standalone: true,
  imports: [DialogModule, ButtonModule, MediaUrlPipe],
  templateUrl: './media-preview-dialog.component.html',
  styleUrl: './media-preview-dialog.component.css',
})
export class MediaPreviewDialogComponent {
  private readonly fullscreen = inject(FullscreenService);
  private readonly destroyRef = inject(DestroyRef);

  readonly mediaStageRef = viewChild<ElementRef<HTMLElement>>('videoStage');

  readonly visible = model<boolean>(false);
  readonly event = input<DetectionEvent | null>(null);
  readonly dialogWidth = input<string>('52rem');

  readonly deleteRequested = output<DetectionEvent>();

  readonly videoError = signal<boolean>(false);
  readonly fsTargetId = 'sentinel-video-preview';

  constructor() {
    effect(() => {
      if (this.event()) {
        this.videoError.set(false);
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.isFullscreen()) {
        void this.fullscreen.exit();
      }
    });
  }

  isFullscreen(): boolean {
    return this.fullscreen.isFullscreen(this.fsTargetId);
  }

  toggleFullscreen(): void {
    void this.fullscreen.toggle(this.fsTargetId, this.mediaStageRef()?.nativeElement ?? null);
  }

  onHide(): void {
    if (this.isFullscreen()) {
      void this.fullscreen.exit();
    }
    this.visible.set(false);
    this.videoError.set(false);
  }

  onVideoError(): void {
    this.videoError.set(true);
  }

  onDeleteClick(ev: DetectionEvent): void {
    this.deleteRequested.emit(ev);
  }
}
