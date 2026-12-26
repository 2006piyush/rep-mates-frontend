import { Platform } from 'react-native';

const RAW_API_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim();

function normalizeApiBaseUrl(rawUrl) {
  if (!rawUrl) {
    return '';
  }

  let url = rawUrl.replace(/\/+$/, '');

  // Avoid duplicate trailing /api segments (e.g. https://host/api/api -> https://host/api)
  while (/\/api\/api$/i.test(url)) {
    url = url.replace(/\/api$/i, '');
  }

  // Preserve existing /api suffix, or append /api if only the backend origin was provided
  if (!/\/api$/i.test(url)) {
    url = `${url}/api`;
  }

  // Rewrite localhost/127.0.0.1 for Android emulator local development only
  if (Platform.OS === 'android') {
    url = url.replace(/^http:\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/i, 'http://10.0.2.2');
  }

  return url;
}

export const API_BASE_URL = normalizeApiBaseUrl(RAW_API_URL);
export const IS_API_CONFIGURED = Boolean(API_BASE_URL);
export const API_CONFIG_ERROR =
  'EXPO_PUBLIC_API_URL is not configured. Set EXPO_PUBLIC_API_URL in frontend/.env (or your Vercel Environment Variables) and rebuild.';

if (!IS_API_CONFIGURED) {
  console.error(`[REP MATES Config] ${API_CONFIG_ERROR}`);
}

export const GOOGLE_CLIENT_ID = (process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '').trim();

export function buildApiUrl(path = '') {
  if (!IS_API_CONFIGURED) {
    throw new Error(API_CONFIG_ERROR);
  }
  let normalizedPath = path.startsWith('/') ? path : `/${path}`;
  // Prevent accidental duplicate /api prefix when callers pass /api/...
  if (/\/api$/i.test(API_BASE_URL) && (normalizedPath === '/api' || normalizedPath.startsWith('/api/'))) {
    normalizedPath = normalizedPath.slice(4) || '/';
  }
  return `${API_BASE_URL}${normalizedPath}`;
}

export function resolveMediaUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (/^(https?:|data:|blob:|file:|content:)/i.test(url)) {
    return url;
  }
  if (!API_BASE_URL) {
    return url;
  }
  const origin = API_BASE_URL.replace(/\/api$/i, '');
  if (url.startsWith('/')) {
    return `${origin}${url}`;
  }
  return `${origin}/${url}`;
}

export const APP_NAME = 'REP MATES';
export const TAGLINE = 'Your Fitness. Your People. Your Progress.';
export const PHILOSOPHY = 'No pressure. No guilt. Just progress.';
export const MOBILE_FRAME_MAX_WIDTH = 440;
