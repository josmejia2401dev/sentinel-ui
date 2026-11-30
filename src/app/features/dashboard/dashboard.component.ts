import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { CameraService } from '../../core/services/camera.service';
import { EventService } from '../../core/services/event.service';
import { EndpointResolverService } from '../../core/services/endpoint-resolver.service';
import { StreamQualityService } from '../../core/services/stream-quality.service';
import {
  CameraConfig,
  CameraLiveStatus,
  CameraStreamMetrics,
  DetectionEvent,
  OperationMode,
  StreamQuality,
} from '../../core/models/nvr.models';
import { LivePlayerComponent } from './components/live-player/live-player.component';
import {
  PtzControlPadComponent,
  PtzMoveEvent,
} from './components/ptz-control-pad/ptz-control-pad.component';
import { RecentEventsFeedComponent } from './components/recent-events-feed/recent-events-feed.component';
import { MediaPreviewDialogComponent } from '../../shared/components/media-preview-dialog/media-preview-dialog.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    LivePlayerComponent,
    PtzControlPadComponent,
    RecentEventsFeedComponent,
    MediaPreviewDialogComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private readonly cameraService = inject(CameraService);
  private readonly eventService = inject(EventService);
  private readonly endpoints = inject(EndpointResolverService);
  readonly qualityService = inject(StreamQualityService);
  private readonly toast = inject(MessageService);
  private readonly confirm = inject(ConfirmationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly cameras = signal<CameraLiveStatus[]>([]);
  readonly allConfigs = signal<CameraConfig[]>([]);
  readonly recentEvents = signal<DetectionEvent[]>([]);
  readonly streamMetrics = signal<CameraStreamMetrics | null>(null);
  readonly selectedCamId = signal<string>('');
  readonly savingHome = signal<boolean>(false);
  readonly reconnectingCamera = signal<boolean>(false);
  readonly streamNonce = signal<number>(0);
  readonly streamSuspended = signal<boolean>(false);

  readonly playerVisible = signal<boolean>(false);
  readonly activeEvent = signal<DetectionEvent | null>(null);

  private switchStreamTimer: ReturnType<typeof setTimeout> | null = null;

  readonly activeCamera = computed(
    () => this.cameras().find((c) => c.id === this.selectedCamId()) || null
  );

  readonly activeConfig = computed(
    () => this.allConfigs().find((c) => c.id === this.selectedCamId()) || null
  );

  readonly operationMode = computed<OperationMode>(() => {
    const cfg = this.activeConfig();
    if (!cfg || !cfg.detection.record_clip) {
      return 'live_only';
    }
    return cfg.ptz.auto_tracking ? 'record_tracking' : 'record_fixed';
  });

  readonly streamUrl = computed(() => {
    const id = this.selectedCamId();
    if (!id || this.streamSuspended()) return '';
    const effective = this.qualityService.effectiveQuality();
    const nonce = this.streamNonce();
    return this.endpoints.streamUrl(id, effective, nonce > 0 ? nonce : undefined);
  });

  ngOnInit(): void {
    this.loadCameras();
    this.loadEvents();

    const eventsTimer = setInterval(() => this.loadEvents(), 6000);
    const metricsTimer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        this.loadMetrics();
      }
    }, 2000);

    this.destroyRef.onDestroy(() => {
      clearInterval(eventsTimer);
      clearInterval(metricsTimer);
      if (this.switchStreamTimer) {
        clearTimeout(this.switchStreamTimer);
      }
    });
  }

  private restartStreamSocket(): void {
    if (this.switchStreamTimer) {
      clearTimeout(this.switchStreamTimer);
    }
    // Libera el socket MJPEG anterior de inmediato en Chrome/WebKit antes de abrir el nuevo perfil
    this.streamSuspended.set(true);
    this.switchStreamTimer = setTimeout(() => {
      this.streamNonce.update((n) => n + 1);
      this.streamSuspended.set(false);
      setTimeout(() => this.loadMetrics(), 700);
    }, 80);
  }

  loadCameras(): void {
    this.cameraService.getLiveCameras().subscribe((res) => {
      this.cameras.set(res.cameras);
      if (!this.selectedCamId() && res.cameras.length > 0) {
        this.selectedCamId.set(res.cameras[0].id);
        this.loadMetrics();
      }
    });
    this.cameraService.getAllConfigs().subscribe((res) => this.allConfigs.set(res.cameras));
  }

  loadMetrics(): void {
    const camId = this.selectedCamId();
    if (!camId) return;
    const quality = this.qualityService.effectiveQuality();
    this.cameraService.getCameraMetrics(camId, quality).subscribe({
      next: (metrics) => this.streamMetrics.set(metrics),
      error: () => this.streamMetrics.set(null),
    });
  }

  onCameraChange(camId: string): void {
    this.selectedCamId.set(camId);
    this.streamMetrics.set(null);
    this.loadEvents();
    this.restartStreamSocket();
  }

  onQualityChange(quality: StreamQuality): void {
    this.qualityService.setQuality(quality);
    this.streamMetrics.set(null);
    this.restartStreamSocket();
  }

  onStreamRetry(): void {
    this.qualityService.reportStreamDegradation();
    this.restartStreamSocket();
  }

  reconnectCamera(restartBackend: boolean): void {
    const camId = this.selectedCamId();
    if (!camId) return;

    if (!restartBackend) {
      this.restartStreamSocket();
      this.loadCameras();
      return;
    }

    this.reconnectingCamera.set(true);
    this.cameraService.reconnectCamera(camId).subscribe({
      next: () => {
        setTimeout(() => {
          this.reconnectingCamera.set(false);
          this.restartStreamSocket();
          this.loadCameras();
          this.toast.add({
            severity: 'success',
            summary: 'Cámara reconectada',
            detail: 'Flujo RTSP y vista en vivo reiniciados',
          });
        }, 500);
      },
      error: (err) => {
        this.reconnectingCamera.set(false);
        this.restartStreamSocket();
        this.toast.add({
          severity: 'warn',
          summary: 'Stream refrescado',
          detail: err.error?.detail || 'Se refrescó la vista en vivo en el navegador',
        });
      },
    });
  }

  setOperationMode(mode: OperationMode): void {
    const cfg = this.activeConfig();
    if (!cfg) return;

    const updated: CameraConfig = structuredClone(cfg);
    if (mode === 'live_only') {
      updated.detection.record_clip = false;
      updated.detection.detect_motion = false;
      updated.ptz.auto_tracking = false;
    } else if (mode === 'record_fixed') {
      updated.detection.record_clip = true;
      updated.detection.detect_motion = true;
      updated.ptz.auto_tracking = false;
    } else {
      updated.detection.record_clip = true;
      updated.detection.detect_motion = true;
      updated.ptz.auto_tracking = true;
    }

    const modeLabels: Record<OperationMode, string> = {
      live_only: 'Solo en vivo (sin grabación automática)',
      record_fixed: 'Grabación por movimiento sin seguimiento (cámara fija)',
      record_tracking: 'Grabación por movimiento con seguimiento PTZ activo',
    };

    this.cameraService.updateConfig(updated.id, updated).subscribe({
      next: (res) => {
        this.allConfigs.update((list) =>
          list.map((item) => (item.id === res.camera.id ? res.camera : item))
        );
        this.loadCameras();
        this.toast.add({
          severity: 'info',
          summary: 'Modo de grabación actualizado',
          detail: modeLabels[mode],
        });
      },
      error: (err) => {
        this.toast.add({
          severity: 'error',
          summary: 'Error',
          detail: err.error?.detail || 'No se pudo cambiar el modo de grabación',
        });
      },
    });
  }

  loadEvents(): void {
    this.eventService.getEvents(12).subscribe((res) => this.recentEvents.set(res.events));
  }

  openPreview(ev: DetectionEvent): void {
    this.activeEvent.set(ev);
    this.playerVisible.set(true);
  }

  confirmDelete(ev: DetectionEvent, closeDialog = false): void {
    this.confirm.confirm({
      message: `¿Eliminar permanentemente la grabación "${ev.event_id}"?`,
      header: 'Eliminar Video',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.eventService.deleteEvent(ev.event_id).subscribe(() => {
          if (closeDialog) this.playerVisible.set(false);
          this.toast.add({
            severity: 'success',
            summary: 'Video eliminado',
            detail: 'Archivo y registro borrados del disco',
          });
          this.loadEvents();
        });
      },
    });
  }

  move(ev: PtzMoveEvent): void {
    const camId = this.selectedCamId();
    if (!camId) return;
    this.cameraService.movePTZ(camId, ev.pan, ev.tilt, 0.25).subscribe();
  }

  gotoHome(): void {
    const camId = this.selectedCamId();
    if (!camId) return;
    const presetId = this.activeConfig()?.ptz.home_preset || '1';
    this.cameraService.gotoPreset(camId, presetId).subscribe();
  }

  preset(presetId: string): void {
    const camId = this.selectedCamId();
    if (!camId) return;
    this.cameraService.gotoPreset(camId, presetId).subscribe();
  }

  saveCurrentAsNaturalPosition(): void {
    const camId = this.selectedCamId();
    if (!camId) return;
    const presetId = this.activeConfig()?.ptz.home_preset || '1';
    this.savingHome.set(true);

    this.cameraService.setHomePreset(camId, presetId).subscribe({
      next: (res) => {
        this.savingHome.set(false);
        this.loadCameras();
        this.toast.add({
          severity: 'success',
          summary: 'Posición natural fijada',
          detail: `Encuadre guardado en Preset ${res.preset_token}. La cámara volverá aquí al perder el objetivo.`,
        });
      },
      error: (err) => {
        this.savingHome.set(false);
        this.toast.add({
          severity: 'error',
          summary: 'No se pudo fijar posición',
          detail: err.error?.detail || 'La cámara no respondió al guardado ONVIF',
        });
      },
    });
  }
}