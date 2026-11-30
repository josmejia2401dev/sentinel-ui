import { Injectable, computed, signal } from '@angular/core';
import {
  NetworkMode,
  SENTINEL_API_PREFIX,
  getStoredAuthToken,
  normalizePrefix,
  resolveSentinelOrigin,
} from '../config/api.config';
import { StreamQuality } from '../models/nvr.models';

@Injectable({ providedIn: 'root' })
export class EndpointResolverService {
  private readonly runtimeCfg =
    typeof window !== 'undefined' ? window.__SENTINEL_CONFIG__ : undefined;

  readonly apiPrefix = normalizePrefix(this.runtimeCfg?.apiPrefix || SENTINEL_API_PREFIX);
  readonly networkMode = signal<NetworkMode>(this.runtimeCfg?.networkMode || 'auto');

  readonly resolved = computed(() => {
    const loc =
      typeof window !== 'undefined'
        ? window.location
        : { hostname: 'localhost', port: '4200', protocol: 'http:' };

    return resolveSentinelOrigin({
      hostname: loc.hostname,
      port: loc.port,
      protocol: loc.protocol,
      mode: this.networkMode(),
      localOrigin: this.runtimeCfg?.localOrigin,
      lanOrigin: this.runtimeCfg?.lanOrigin,
      tailscaleOrigin: this.runtimeCfg?.tailscaleOrigin,
    });
  });

  readonly origin = computed(() => this.resolved().origin);

  readonly resolvedMode = computed(() => this.resolved().resolvedMode);

  readonly apiBaseUrl = computed(() => `${this.origin()}${this.apiPrefix}`);

  readonly mediaBaseUrl = computed(() => `${this.apiBaseUrl()}/media`);

  readonly networkBadgeLabel = computed(() => {
    const m = this.resolvedMode();
    if (m === 'dev') return 'Local';
    if (m === 'lan') return 'LAN 192.168.1.55';
    return 'Tailscale';
  });

  readonly modeLabel = this.networkBadgeLabel;

  setNetworkMode(mode: NetworkMode): void {
    this.networkMode.set(mode);
  }

  apiUrl(endpointPath: string): string {
    const clean = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
    return `${this.apiBaseUrl()}${clean}`;
  }

  streamUrl(camId: string, quality: StreamQuality, cacheBust?: number): string {
    const params = new URLSearchParams({ quality });
    if (cacheBust !== undefined) {
      params.set('_t', String(cacheBust));
    }
    const token = getStoredAuthToken();
    if (token) {
      params.set('token', token);
    }
    return `${this.apiUrl(`/cameras/${encodeURIComponent(camId)}/stream`)}?${params.toString()}`;
  }

  mediaUrl(relativePath: string | null | undefined): string {
    if (!relativePath) return '';
    const clean = relativePath.replace(/^\/+/, '');
    const base = `${this.mediaBaseUrl()}/${clean}`;
    const token = getStoredAuthToken();
    if (!token) return base;
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}token=${encodeURIComponent(token)}`;
  }
}