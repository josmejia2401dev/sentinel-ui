export type NetworkMode = 'auto' | 'lan' | 'tailscale';

export interface SentinelRuntimeConfig {
  apiPrefix?: string;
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
export const SENTINEL_LAN_ORIGIN = 'http://192.168.1.55:8000';
export const SENTINEL_TAILSCALE_DUMMY_ORIGIN = 'http://sentinel-tailscale-dummy.ts.net';

const PRIVATE_LAN_HOST_REGEX =
  /^(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}|.+\.local)$/i;

export function isLocalDevProxy(hostname: string, port: string): boolean {
  return (hostname === 'localhost' || hostname === '127.0.0.1') && port === '4200';
}

export function isPrivateLanHost(hostname: string): boolean {
  return PRIVATE_LAN_HOST_REGEX.test(hostname);
}

export function normalizePrefix(prefix: string): string {
  const trimmed = (prefix || SENTINEL_API_PREFIX).trim().replace(/\/+$/, '');
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function resolveSentinelOrigin(params: {
  hostname: string;
  port: string;
  protocol: string;
  mode: NetworkMode;
  lanOrigin?: string;
  tailscaleOrigin?: string;
}): { origin: string; resolvedMode: 'dev' | 'lan' | 'tailscale' } {
  const lanOrigin = (params.lanOrigin || SENTINEL_LAN_ORIGIN).replace(/\/+$/, '');
  const tailscaleOrigin = (params.tailscaleOrigin || SENTINEL_TAILSCALE_DUMMY_ORIGIN).replace(/\/+$/, '');

  if (params.mode === 'lan') {
    return { origin: lanOrigin, resolvedMode: 'lan' };
  }

  if (params.mode === 'tailscale') {
    return { origin: tailscaleOrigin, resolvedMode: 'tailscale' };
  }

  // Modo automático
  if (isLocalDevProxy(params.hostname, params.port)) {
    return { origin: '', resolvedMode: 'dev' };
  }

  if (params.hostname === '192.168.1.55') {
    const portSuffix = params.port ? `:${params.port}` : '';
    return { origin: `${params.protocol}//192.168.1.55${portSuffix}`, resolvedMode: 'lan' };
  }

  if (isPrivateLanHost(params.hostname) || params.hostname === 'localhost' || params.hostname === '127.0.0.1') {
    return { origin: lanOrigin, resolvedMode: 'lan' };
  }

  // Fuera de la red local -> Tailscale (usa host real si ya está en *.ts.net o el marcador dummy)
  if (params.hostname.endsWith('.ts.net')) {
    const portSuffix = params.port ? `:${params.port}` : '';
    return { origin: `${params.protocol}//${params.hostname}${portSuffix}`, resolvedMode: 'tailscale' };
  }

  return { origin: tailscaleOrigin, resolvedMode: 'tailscale' };
}
