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
export const SENTINEL_LOCAL_ORIGIN = 'http://localhost:8000';
export const SENTINEL_LAN_ORIGIN = 'http://192.168.1.55:8000';
export const SENTINEL_TAILSCALE_DUMMY_ORIGIN = 'http://sentinel-tailscale-dummy.ts.net';
export const SENTINEL_TOKEN_STORAGE_KEY = 'sentinel_auth_token';

const PRIVATE_LAN_HOST_REGEX =
  /^(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}|.+\.local)$/i;

export function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(SENTINEL_TOKEN_STORAGE_KEY) ||
      window.sessionStorage.getItem(SENTINEL_TOKEN_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(SENTINEL_TOKEN_STORAGE_KEY, token);
      window.sessionStorage.setItem(SENTINEL_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(SENTINEL_TOKEN_STORAGE_KEY);
      window.sessionStorage.removeItem(SENTINEL_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignorar en entornos sin storage
  }
}

export function isLocalDevProxy(hostname: string, port: string): boolean {
  return (hostname === 'localhost' || hostname === '127.0.0.1') && port === '4200';
}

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
  const tailscaleOrigin = (params.tailscaleOrigin || SENTINEL_TAILSCALE_DUMMY_ORIGIN).replace(
    /\/+$/,
    ''
  );

  if (params.mode === 'local') {
    return { origin: localOrigin, resolvedMode: 'dev' };
  }

  if (params.mode === 'lan') {
    return { origin: lanOrigin, resolvedMode: 'lan' };
  }

  if (params.mode === 'tailscale') {
    return { origin: tailscaleOrigin, resolvedMode: 'tailscale' };
  }

  // 1. Si estoy en localhost:4200 -> apuntar a http://localhost:8000
  if (isLocalHost(params.hostname)) {
    return { origin: localOrigin, resolvedMode: 'dev' };
  }

  // 2. Si estoy en 192.168.0.55:4200 (o cualquier IP privada LAN) -> apuntar a http://192.168.1.55:8000
  if (
    params.hostname === '192.168.0.55' ||
    params.hostname === '192.168.1.55' ||
    isPrivateLanHost(params.hostname)
  ) {
    return { origin: lanOrigin, resolvedMode: 'lan' };
  }

  // 3. De lo contrario (fuera de la red local) -> Tailscale
  if (params.hostname.endsWith('.ts.net')) {
    const portSuffix = params.port ? `:${params.port}` : '';
    return { origin: `${params.protocol}//${params.hostname}${portSuffix}`, resolvedMode: 'tailscale' };
  }

  return { origin: tailscaleOrigin, resolvedMode: 'tailscale' };
}