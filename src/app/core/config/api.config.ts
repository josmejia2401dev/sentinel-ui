export type NetworkMode = 'auto' | 'local' | 'lan' | 'tailscale';

export interface SentinelRuntimeConfig {
  apiPrefix?: string;
  localOrigin?: string;
  lanOrigin?: string;
  tailscaleOrigin?: string;
  networkMode?: NetworkMode;
}

declare global {
  interface Window {
    __SENTINEL_CONFIG__?: SentinelRuntimeConfig;
  }
}

export const SENTINEL_API_PREFIX = '/api/v1/sentinel';

// Prioridad de endpoints: 1. Principal (local) -> 2. Secundario (LAN) -> 3. Terciario (Internet/Tailscale)
export const SENTINEL_LOCAL_ORIGIN = 'http://localhost:8000';
export const SENTINEL_LAN_ORIGIN = 'http://192.168.1.55:8000';
export const SENTINEL_TAILSCALE_DUMMY_ORIGIN = 'http://sentinel-tailscale-dummy.ts.net';

const PRIVATE_LAN_HOST_REGEX =
  /^(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}|.+\.local)$/i;

export function isLocalHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

export function isPrivateLanHost(hostname: string): boolean {
  return PRIVATE_LAN_HOST_REGEX.test(hostname);
}

export function normalizePrefix(prefix: string): string {
  const trimmed = (prefix || SENTINEL_API_PREFIX).trim().replace(/\/+$/, '');
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function getSentinelOriginPriority(cfg?: SentinelRuntimeConfig): string[] {
  return [
    (cfg?.localOrigin || SENTINEL_LOCAL_ORIGIN).replace(/\/+$/, ''),
    (cfg?.lanOrigin || SENTINEL_LAN_ORIGIN).replace(/\/+$/, ''),
    (cfg?.tailscaleOrigin || SENTINEL_TAILSCALE_DUMMY_ORIGIN).replace(/\/+$/, ''),
  ];
}

export function resolveSentinelOrigin(params: {
  hostname: string;
  port: string;
  protocol: string;
  mode: NetworkMode;
  localOrigin?: string;
  lanOrigin?: string;
  tailscaleOrigin?: string;
}): { origin: string; resolvedMode: 'dev' | 'lan' | 'tailscale' } {
  const localOrigin = (params.localOrigin || SENTINEL_LOCAL_ORIGIN).replace(/\/+$/, '');
  const lanOrigin = (params.lanOrigin || SENTINEL_LAN_ORIGIN).replace(/\/+$/, '');
  const tailscaleOrigin = (params.tailscaleOrigin || SENTINEL_TAILSCALE_DUMMY_ORIGIN).replace(/\/+$/, '');

  // Modos forzados manualmente
  if (params.mode === 'local') {
    return { origin: localOrigin, resolvedMode: 'dev' };
  }

  if (params.mode === 'lan') {
    return { origin: lanOrigin, resolvedMode: 'lan' };
  }

  if (params.mode === 'tailscale') {
    return { origin: tailscaleOrigin, resolvedMode: 'tailscale' };
  }

  // Modo automático:
  // 1. Principal: mismo equipo (localhost / 127.0.0.1) -> http://localhost:8000
  if (isLocalHost(params.hostname)) {
    return { origin: localOrigin, resolvedMode: 'dev' };
  }

  // 2. Secundario: cualquier equipo dentro de la red local (192.168.x.x, 10.x.x.x, *.local) -> http://192.168.1.55:8000
  if (isPrivateLanHost(params.hostname)) {
    return { origin: lanOrigin, resolvedMode: 'lan' };
  }

  // 3. Terciario: fuera de la red local (internet) -> Tailscale (host *.ts.net activo o marcador dummy)
  if (params.hostname.endsWith('.ts.net')) {
    const portSuffix = params.port ? `:${params.port}` : '';
    return { origin: `${params.protocol}//${params.hostname}${portSuffix}`, resolvedMode: 'tailscale' };
  }

  return { origin: tailscaleOrigin, resolvedMode: 'tailscale' };
}
