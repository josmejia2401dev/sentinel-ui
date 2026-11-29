import { Injectable, computed, signal } from '@angular/core';
import {
  NetworkMode,
  SENTINEL_API_PREFIX,
  SENTINEL_LAN_ORIGIN,
  SENTINEL_TAILSCALE_DUMMY_ORIGIN,
  normalizePrefix,
  resolveSentinelOrigin,
} from '../config/api.config';
import { StreamQuality } from '../models/nvr.models';

const STORAGE_KEY = 'sentinel.network_mode';

@Injectable({ providedIn: 'root' })
export class EndpointResolverService {
  private readonly runtimeCfg = typeof window !== 'undefined' ? window.__SENTINEL_CONFIG__ : undefined;

  readonly apiPrefix = normalizePrefix(this.runtimeCfg?.apiPrefix || SENTINEL_API_PREFIX);
  readonly networkMode = signal<NetworkMode>(this.readInitialMode());

  private readonly resolution = computed(() => {
    const loc =
      typeof window !== 'undefined'
        ? window.location
        : { hostname: 'localhost', port: '4200', protocol: 'http:' };

    return resolveSentinelOrigin({
      hostname: loc.hostname,
      port: loc.port,
      protocol: loc.protocol,
      mode: this.networkMode(),
      lanOrigin: this.runtimeCfg?.lanOrigin || SENTINEL_LAN_ORIGIN,
      tailscaleOrigin: this.runtimeCfg?.tailscaleOrigin || SENTINEL_TAILSCALE_DUMMY_ORIGIN,
    });
  });

  readonly origin = computed(() => this.resolution().origin);
  readonly resolvedMode = computed(() => this.resolution().resolvedMode);

  readonly networkBadgeLabel = computed(() => {
    const mode = this.resolvedMode();
    if (mode === 'lan') return 'LAN';
    if (mode === 'tailscale') return 'Tailscale';
    return 'Local Dev';
  });

  setNetworkMode(mode: NetworkMode): void {
    this.networkMode.set(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  apiUrl(path: string): string {
    const clean = path.startsWith('/') ? path : `/${path}`;
    return `${this.origin()}${this.apiPrefix}${clean}`;
  }

  mediaUrl(relativePath: string | null | undefined): string {
    if (!relativePath) return '';
    if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
      return relativePath;
    }
    const clean = relativePath.replace(/^\/+/, '');
    return `${this.origin()}${this.apiPrefix}/media/${clean}`;
  }

  streamUrl(camId: string, quality: StreamQuality, cacheBust?: number): string {
    if (!camId) return '';
    const base = this.apiUrl(`/cameras/${camId}/stream`);
    const params = new URLSearchParams({ quality });
    if (cacheBust !== undefined) {
      params.set('t', String(cacheBust));
    }
    return `${base}?${params.toString()}`;
  }

  private readInitialMode(): NetworkMode {
    if (this.runtimeCfg?.networkMode) {
      return this.runtimeCfg.networkMode;
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as NetworkMode | null;
      if (saved === 'auto' || saved === 'lan' || saved === 'tailscale') {
        return saved;
      }
    } catch {
      // Ignorar
    }
    return 'auto';
  }
}
