import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  CameraConfig,
  CameraLiveStatus,
  CameraNetworkInfo,
  CameraStreamMetrics,
  StreamQuality,
} from '../models/nvr.models';
import { EndpointResolverService } from './endpoint-resolver.service';

@Injectable({ providedIn: 'root' })
export class CameraService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(EndpointResolverService);

  getLiveCameras() {
    return this.http.get<{ cameras: CameraLiveStatus[] }>(this.endpoints.apiUrl('/cameras'));
  }

  getCameraMetrics(camId: string, quality?: StreamQuality) {
    let params = new HttpParams();
    if (quality) {
      params = params.set('quality', quality);
    }
    return this.http.get<CameraStreamMetrics>(
      this.endpoints.apiUrl(`/cameras/${camId}/metrics`),
      { params }
    );
  }

  getAllConfigs() {
    return this.http.get<{ cameras: CameraConfig[] }>(this.endpoints.apiUrl('/cameras/config'));
  }

  createConfig(config: CameraConfig) {
    return this.http.post<{ ok: boolean; camera: CameraConfig }>(
      this.endpoints.apiUrl('/cameras/config'),
      config
    );
  }

  updateConfig(camId: string, config: CameraConfig) {
    return this.http.put<{ ok: boolean; camera: CameraConfig }>(
      this.endpoints.apiUrl(`/cameras/${camId}/config`),
      config
    );
  }

  deleteConfig(camId: string) {
    return this.http.delete<{ ok: boolean }>(this.endpoints.apiUrl(`/cameras/${camId}/config`));
  }

  reconnectCamera(camId: string) {
    return this.http.post<{ ok: boolean; camera_id: string }>(
      this.endpoints.apiUrl(`/cameras/${camId}/reconnect`),
      {}
    );
  }

  getNetworkInfo(camId: string) {
    return this.http.get<CameraNetworkInfo>(this.endpoints.apiUrl(`/cameras/${camId}/network`));
  }

  setStaticIp(camId: string, payload: Omit<CameraNetworkInfo, 'mac_address' | 'dhcp'>) {
    return this.http.post<{ ok: boolean; camera: CameraConfig }>(
      this.endpoints.apiUrl(`/cameras/${camId}/network/static-ip`),
      payload
    );
  }

  movePTZ(camId: string, pan: number, tilt: number, duration = 0.25) {
    return this.http.post<{ ok: boolean }>(this.endpoints.apiUrl(`/ptz/${camId}/move`), {
      pan,
      tilt,
      duration,
    });
  }

  gotoPreset(camId: string, presetId: string) {
    return this.http.post<{ ok: boolean }>(
      this.endpoints.apiUrl(`/ptz/${camId}/preset/${presetId}`),
      {}
    );
  }

  setHomePreset(camId: string, presetId = '1') {
    return this.http.post<{ ok: boolean; preset_token: string }>(
      this.endpoints.apiUrl(`/ptz/${camId}/preset/${presetId}/set`),
      {}
    );
  }
}