import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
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
import { ButtonModule } from 'primeng/button';
import {
  CameraConfig,
  CameraLiveStatus,
  CameraStreamMetrics,
  OperationMode,
  StreamQuality,
} from '../../../../core/models/nvr.models';
import { FullscreenService } from '../../../../core/services/fullscreen.service';
import { STREAM_QUALITY_OPTIONS } from '../../../../core/services/stream-quality.service';

export interface OperationModeOption {
  value: OperationMode;
  label: string;
}

@Component({
  selector: 'app-live-player',
  standalone: true,
  imports: [FormsModule, SelectModule, TagModule, ButtonModule],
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
  readonly streamMetrics = input<CameraStreamMetrics | null>(null);
  readonly selectedQuality = input<StreamQuality>('auto');
  readonly activeQualityLabel = input<string>('Auto (HD)');
  readonly operationMode = input<OperationMode>('record_tracking');
  readonly reconnecting = input<boolean>(false);

  readonly cameraChanged = output<string>();
  readonly operationModeChanged = output<OperationMode>();
  readonly qualityChanged = output<StreamQuality>();
  readonly retryRequested = output<void>();
  readonly reconnectCameraRequested = output<boolean>();

  readonly qualityOptions = STREAM_QUALITY_OPTIONS;
  readonly operationModeOptions: OperationModeOption[] = [
    { value: 'live_only', label: 'Solo en vivo' },
    { value: 'record_fixed', label: 'Grabación sin seguimiento' },
    { value: 'record_tracking', label: 'Grabación con seguimiento' },
  ];

  readonly streamError = signal<boolean>(false);
  readonly fsTargetId = 'sentinel-live-stream';

  readonly telemetryLabel = computed(() => {
    const m = this.streamMetrics();
    if (!m) return '';
    const fps = m.stream_fps > 0 ? m.stream_fps : m.rtsp_fps;
    const speed =
      m.transfer_kb_s >= 1024
        ? `${(m.transfer_kb_s / 1024).toFixed(2)} MB/s`
        : `${m.transfer_kb_s.toFixed(0)} KB/s`;

    const sel = this.selectedQuality();
    const srcW = m.source_width ?? 0;
    const limitedByCamera =
      srcW > 0 && ((sel === 'hd' && srcW < 1000) || (sel === 'fhd' && srcW < 1600));
    const sourceHint =
      limitedByCamera && m.source_resolution ? ` · Cámara ${m.source_resolution}` : '';

    return `${m.resolution} · ${fps.toFixed(1)} FPS · ${speed}${sourceHint}`;
  });

  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      if (this.streamUrl()) {
        this.streamError.set(false);
      }
    });

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        if (this.selectedCamId()) {
          this.streamError.set(false);
          this.reconnectCameraRequested.emit(false);
        }
      }
    };

    const onOnline = () => {
      if (this.selectedCamId()) {
        this.streamError.set(false);
        this.reconnectCameraRequested.emit(false);
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', onOnline);
    }

    this.destroyRef.onDestroy(() => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', onOnline);
      }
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

  onSelectOperationMode(mode: OperationMode): void {
    this.operationModeChanged.emit(mode);
  }

  onSelectQuality(quality: StreamQuality): void {
    this.qualityChanged.emit(quality);
  }

  onManualReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.streamError.set(false);
    this.reconnectCameraRequested.emit(true);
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