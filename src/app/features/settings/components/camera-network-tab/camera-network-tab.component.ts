import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { MessageService } from 'primeng/api';
import { CameraService } from '../../../../core/services/camera.service';
import { CameraConfig, CameraNetworkInfo } from '../../../../core/models/nvr.models';

@Component({
  selector: 'app-camera-network-tab',
  standalone: true,
  imports: [FormsModule, ButtonModule, InputTextModule, InputNumberModule],
  templateUrl: './camera-network-tab.component.html',
  styleUrl: './camera-network-tab.component.css',
})
export class CameraNetworkTabComponent {
  private readonly cameraService = inject(CameraService);
  private readonly toast = inject(MessageService);

  readonly cameraId = input.required<string>();
  readonly cameraUpdated = output<CameraConfig>();

  readonly netInfo = signal<CameraNetworkInfo | null>(null);
  readonly loadingNet = signal<boolean>(false);
  readonly savingNet = signal<boolean>(false);

  constructor() {
    effect(() => {
      if (this.cameraId()) {
        this.netInfo.set(null);
      }
    });
  }

  fetchNetworkInfo(): void {
    const camId = this.cameraId();
    if (!camId) return;
    this.loadingNet.set(true);
    this.cameraService.getNetworkInfo(camId).subscribe({
      next: (info) => {
        this.netInfo.set(info);
        this.loadingNet.set(false);
      },
      error: (err) => {
        this.loadingNet.set(false);
        this.toast.add({
          severity: 'warn',
          summary: 'Consulta ONVIF',
          detail: err.error?.detail || 'No se pudo leer la red de la cámara',
        });
      },
    });
  }

  applyStaticIp(): void {
    const camId = this.cameraId();
    const net = this.netInfo();
    if (!camId || !net) return;
    this.savingNet.set(true);
    this.cameraService
      .setStaticIp(camId, {
        interface_token: net.interface_token,
        ip_address: net.ip_address,
        prefix_length: net.prefix_length,
        gateway: net.gateway,
      })
      .subscribe({
        next: (res) => {
          this.savingNet.set(false);
          this.cameraUpdated.emit(res.camera);
          this.toast.add({
            severity: 'success',
            summary: 'IP Fija Aplicada',
            detail: `Cámara y configuración actualizadas a ${net.ip_address}`,
          });
        },
        error: (err) => {
          this.savingNet.set(false);
          this.toast.add({
            severity: 'error',
            summary: 'Bloqueado por Firmware',
            detail: err.error?.detail || 'La cámara no permite cambiar IP por ONVIF',
          });
        },
      });
  }
}
