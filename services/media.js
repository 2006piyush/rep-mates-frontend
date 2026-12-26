import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from './api';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

function inferExtension(mimeType, fallback) {
  const m = String(mimeType || '').toLowerCase();
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  if (m.includes('gif')) return 'gif';
  if (m.includes('jpeg') || m.includes('jpg')) return 'jpg';
  if (m.includes('webm')) return 'webm';
  if (m.includes('quicktime') || m.includes('mov')) return 'mov';
  if (m.includes('m4v')) return 'm4v';
  if (m.includes('mp4')) return 'mp4';
  return fallback;
}

function buildFilename(asset, kind) {
  if (asset.fileName && asset.fileName.trim()) {
    return asset.fileName.trim();
  }
  const ext = inferExtension(asset.mimeType, kind === 'video' ? 'mp4' : 'jpg');
  return `${kind}-${Date.now()}.${ext}`;
}

async function ensureLibraryPermission() {
  if (Platform.OS === 'web') return true;
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Please allow photo library access in your device settings to upload media.');
  }
  return true;
}

export async function pickImageAsset({ aspect, allowsEditing = false, quality = 0.78 } = {}) {
  await ensureLibraryPermission();
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing,
    aspect,
    quality,
  });
  if (result.canceled || !result.assets?.length) {
    return null;
  }
  return result.assets[0];
}

export async function pickVideoAsset({ quality = 0.8 } = {}) {
  await ensureLibraryPermission();
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['videos'],
    allowsEditing: false,
    quality,
  });
  if (result.canceled || !result.assets?.length) {
    return null;
  }
  return result.assets[0];
}

export async function uploadMediaAsset(asset, kind = 'image') {
  if (!asset?.uri) {
    throw new Error('No file selected.');
  }

  const maxBytes = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  const maxLabel = kind === 'video' ? '25 MB' : '5 MB';
  const filename = buildFilename(asset, kind);
  const mimeType =
    asset.mimeType ||
    (kind === 'video' ? 'video/mp4' : 'image/jpeg');

  const formData = new FormData();

  if (Platform.OS === 'web') {
    let blob = asset.file || null;
    if (!blob) {
      const response = await fetch(asset.uri);
      blob = await response.blob();
    }
    if (blob.size > maxBytes) {
      throw new Error(`Please choose a ${kind} smaller than ${maxLabel}.`);
    }
    formData.append('file', blob, filename);
  } else {
    if (asset.fileSize && asset.fileSize > maxBytes) {
      throw new Error(`Please choose a ${kind} smaller than ${maxLabel}.`);
    }
    formData.append('file', {
      uri: asset.uri,
      name: filename,
      type: mimeType,
    });
  }

  const res = await api.upload('/media/upload', formData);
  return res.data;
}

export async function pickAndUploadImage(options = {}) {
  const asset = await pickImageAsset(options);
  if (!asset) return { canceled: true, media: null, asset: null };
  const media = await uploadMediaAsset(asset, 'image');
  return { canceled: false, media, asset };
}

export async function pickAndUploadVideo(options = {}) {
  const asset = await pickVideoAsset(options);
  if (!asset) return { canceled: true, media: null, asset: null };
  const media = await uploadMediaAsset(asset, 'video');
  return { canceled: false, media, asset };
}
