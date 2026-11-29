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
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ButtonModule } from 'primeng/button';
import {
  CameraConfig,
  CameraLiveStatus,
  StreamQuality,
} from '../../../../core/models/nvr.models';
import { FullscreenService } from '../../../../core/services/fullscreen.service';
import { STREAM_QUALITY_OPTIONS } from '../../../../core/services/stream-quality.service';

@Component({
  selector: 'app-live-player',
  standalone: true,
  imports: [FormsModule, SelectModule, TagModule, ToggleSwitchModule, ButtonModule],
  templateUrl: './live-player.component.html',
  styleUrl: './live-player.component.css',
})
export class LivePlayerComponent {
  private readonly fullscreen = inject(FullscreenService);
  private readonly destroyRef = inject(DestroyRef);

  readonly stageRef = viewChild<ElementRef<HTMLElement>>('liveStage');

  readonly cameras = input.required<CameraLiveStatus[]>();
  readonly selectedCamId = model<string>('');
  readonly activeCamera = input<CameraLiveStatus | null>(null);
  readonly activeConfig = input<CameraConfig | null>(null);
  readonly streamUrl = input<string>('');
  readonly selectedQuality = input<StreamQuality>('auto');
  readonly activeQualityLabel = input<string>('Auto (HD)');

  readonly cameraChanged = output<string>();
  readonly autoTrackingToggled = output<boolean>();
  readonly qualityChanged = output<StreamQuality>();
  readonly retryRequested = output<void>();

  readonly qualityOptions = STREAM_QUALITY_OPTIONS;
  readonly streamError = signal<boolean>(false);
  readonly fsTargetId = 'sentinel-live-stream';

  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      if (this.streamUrl()) {
        this.streamError.set(false);
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
      }
      if (this.isFullscreen()) {
        void this.fullscreen.exit();
      }
    });
  }

  isFullscreen(): boolean {
    return this.fullscreen.isFullscreen(this.fsTargetId);
  }

  onSelectCamera(camId: string): void {
    this.selectedCamId.set(camId);
    this.cameraChanged.emit(camId);
  }

  onToggleAutoTracking(enabled: boolean): void {
    this.autoTrackingToggled.emit(enabled);
  }

  onSelectQuality(quality: StreamQuality): void {
    this.qualityChanged.emit(quality);
  }

  toggleFullscreen(): void {
    void this.fullscreen.toggle(this.fsTargetId, this.stageRef()?.nativeElement ?? null);
  }

  onStreamLoad(): void {
    this.streamError.set(false);
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  onStreamError(): void {
    this.streamError.set(true);
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    this.reconnectTimer = setTimeout(() => {
      this.retryRequested.emit();
    }, 3500);
  }

  retryNow(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.streamError.set(false);
    this.retryRequested.emit();
  }
}
