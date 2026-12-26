import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildApiUrl } from '../constants/config';

const TOKEN_KEY = 'repmates_jwt_token';

let memoryToken = null;

export async function getStoredToken() {
  if (memoryToken) return memoryToken;
  try {
    const t = await AsyncStorage.getItem(TOKEN_KEY);
    memoryToken = t;
    return t;
  } catch {
    return null;
  }
}

export async function setStoredToken(token) {
  memoryToken = token || null;
  try {
    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } else {
      await AsyncStorage.removeItem(TOKEN_KEY);
    }
  } catch {}
}

export async function apiRequest(path, options = {}) {
  const token = await getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = buildApiUrl(path);
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    const err = new Error('Unable to reach the REP MATES server. Check your connection or backend status.');
    err.status = 0;
    throw err;
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const err = new Error(payload?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export async function apiUpload(path, formData) {
  const token = await getStoredToken();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = buildApiUrl(path);
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    });
  } catch {
    const err = new Error('Unable to upload file. Check your connection or backend status.');
    err.status = 0;
    throw err;
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const err = new Error(payload?.message || `Upload failed (${response.status})`);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export const api = {
  get: (path) => apiRequest(path, { method: 'GET' }),
  post: (path, body) => apiRequest(path, { method: 'POST', body }),
  put: (path, body) => apiRequest(path, { method: 'PUT', body }),
  patch: (path, body) => apiRequest(path, { method: 'PATCH', body }),
  del: (path) => apiRequest(path, { method: 'DELETE' }),
  upload: (path, formData) => apiUpload(path, formData),
};
