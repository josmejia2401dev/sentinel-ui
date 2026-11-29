import { Component, OnInit, inject, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TabsModule } from 'primeng/tabs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { CameraService } from '../../core/services/camera.service';
import { CameraConfig } from '../../core/models/nvr.models';
import { CameraListSidebarComponent } from './components/camera-list-sidebar/camera-list-sidebar.component';
import { CameraConnectionTabComponent } from './components/camera-connection-tab/camera-connection-tab.component';
import { CameraPtzTabComponent } from './components/camera-ptz-tab/camera-ptz-tab.component';
import { CameraDetectionTabComponent } from './components/camera-detection-tab/camera-detection-tab.component';
import { CameraNetworkTabComponent } from './components/camera-network-tab/camera-network-tab.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    ButtonModule,
    TabsModule,
    CameraListSidebarComponent,
    CameraConnectionTabComponent,
    CameraPtzTabComponent,
    CameraDetectionTabComponent,
    CameraNetworkTabComponent,
  ],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.css',
})
export class SettingsComponent implements OnInit {
  private readonly cameraService = inject(CameraService);
  private readonly toast = inject(MessageService);
  private readonly confirm = inject(ConfirmationService);

  readonly cameras = signal<CameraConfig[]>([]);
  readonly selectedCamera = signal<CameraConfig | null>(null);
  readonly formModel = signal<CameraConfig | null>(null);
  readonly isNew = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly savingHome = signal<boolean>(false);

  ngOnInit(): void {
    this.loadCameras();
  }

  loadCameras(): void {
    this.cameraService.getAllConfigs().subscribe((res) => {
      this.cameras.set(res.cameras);
      if (res.cameras.length > 0 && !this.selectedCamera()) {
        this.selectCamera(res.cameras[0]);
      }
    });
  }

  selectCamera(cam: CameraConfig): void {
    this.isNew.set(false);
    this.selectedCamera.set(cam);
    const clone = structuredClone(cam);
    clone.ptz.return_to_home = clone.ptz.return_to_home ?? true;
    clone.ptz.settling_sec = clone.ptz.settling_sec ?? 1.2;
    clone.ptz.invert_pan = clone.ptz.invert_pan ?? false;
    clone.ptz.invert_tilt = clone.ptz.invert_tilt ?? false;
    this.formModel.set(clone);
  }

  startNewCamera(): void {
    this.isNew.set(true);
    this.selectedCamera.set(null);
    this.formModel.set({
      id: `cam_${Date.now().toString().slice(-4)}`,
      name: 'Nueva Cámara IP',
      enabled: true,
      rtsp_url: 'rtsp://admin:12345@192.168.1.84:554/live/ch00_1',
      ptz: {
        enabled: true,
        host: '192.168.1.84',
        port: 8899,
        user: 'admin',
        password: '12345',
        auto_tracking: true,
        return_to_home: true,
        home_preset: '1',
        home_return_sec: 20,
        invert_pan: false,
        invert_tilt: false,
        settling_sec: 1.2,
      },
      detection: {
        classes: [0],
        min_confidence: 0.55,
        cooldown_seconds: 10,
        record_clip: true,
        post_detection_sec: 10,
        max_clip_duration_sec: 300,
        roi_polygon: [],
        notify_only_unknown: true,
        detect_motion: false,
        min_motion_area: 1500,
      },
    });
  }

  saveCamera(): void {
    const model = this.formModel();
    if (!model) return;
    this.saving.set(true);

    const req$ = this.isNew()
      ? this.cameraService.createConfig(model)
      : this.cameraService.updateConfig(model.id, model);

    req$.subscribe({
      next: (res) => {
        this.saving.set(false);
        this.isNew.set(false);
        this.selectedCamera.set(res.camera);
        this.loadCameras();
        this.toast.add({
          severity: 'success',
          summary: 'Configuración guardada',
          detail: 'Parámetros aplicados en caliente',
        });
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.add({
          severity: 'error',
          summary: 'Error',
          detail: err.error?.detail || 'No se pudo guardar la configuración',
        });
      },
    });
  }

  onNetworkCameraUpdated(updated: CameraConfig): void {
    this.formModel.set(structuredClone(updated));
    this.loadCameras();
  }

  saveCurrentPositionAsHome(cam: CameraConfig): void {
    this.savingHome.set(true);
    this.cameraService.setHomePreset(cam.id, cam.ptz.home_preset || '1').subscribe({
      next: (res) => {
        this.savingHome.set(false);
        cam.ptz.home_preset = res.preset_token;
        this.loadCameras();
        this.toast.add({
          severity: 'success',
          summary: 'Posición natural guardada',
          detail: `Orientación actual fijada en el Preset ${res.preset_token}`,
        });
      },
      error: (err) => {
        this.savingHome.set(false);
        this.toast.add({
          severity: 'error',
          summary: 'Error ONVIF',
          detail: err.error?.detail || 'No se pudo grabar la posición en la cámara',
        });
      },
    });
  }

  deleteCamera(cam: CameraConfig): void {
    this.confirm.confirm({
      message: `¿Eliminar la cámara "${cam.name}" de la base de datos?`,
      header: 'Eliminar Cámara',
      icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.cameraService.deleteConfig(cam.id).subscribe(() => {
          this.selectedCamera.set(null);
          this.formModel.set(null);
          this.loadCameras();
          this.toast.add({ severity: 'info', summary: 'Cámara eliminada' });
        });
      },
    });
  }
}
