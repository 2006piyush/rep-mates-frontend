import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pickAndUploadImage, pickAndUploadVideo } from '../services/media';
import { resolveMediaUrl } from '../constants/config';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import PostVideo from './PostVideo';

export default function MediaPickerField({
  label = 'Photo / Video (optional)',
  imageUrl = '',
  videoUrl = '',
  onChangeImage,
  onChangeVideo,
  allowVideo = true,
  imageLabel = 'Add Photo',
  imageChangeLabel = 'Change Photo',
  disabled = false,
  onBusyChange,
}) {
  const [uploadingKind, setUploadingKind] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const setBusy = (kind) => {
    setUploadingKind(kind);
    onBusyChange && onBusyChange(Boolean(kind));
  };

  const handlePickImage = async () => {
    if (disabled || uploadingKind) return;
    setErrorMsg('');
    setBusy('image');
    try {
      const { canceled, media } = await pickAndUploadImage({ quality: 0.78 });
      if (!canceled && media?.url) {
        onChangeImage && onChangeImage(media.url);
      }
    } catch (e) {
      const msg = e.message || 'Could not upload photo.';
      setErrorMsg(msg);
      Alert.alert('Photo Upload', msg);
    } finally {
      setBusy(null);
    }
  };

  const handlePickVideo = async () => {
    if (disabled || uploadingKind) return;
    setErrorMsg('');
    setBusy('video');
    try {
      const { canceled, media } = await pickAndUploadVideo({ quality: 0.8 });
      if (!canceled && media?.url) {
        onChangeVideo && onChangeVideo(media.url);
      }
    } catch (e) {
      const msg = e.message || 'Could not upload video.';
      setErrorMsg(msg);
      Alert.alert('Video Upload', msg);
    } finally {
      setBusy(null);
    }
  };

  const resolvedImg = resolveMediaUrl(imageUrl);
  const resolvedVid = resolveMediaUrl(videoUrl);
  const isBusy = disabled || Boolean(uploadingKind);

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.btnRow}>
        <TouchableOpacity
          style={[styles.btn, uploadingKind === 'image' && styles.btnActive]}
          onPress={handlePickImage}
          disabled={isBusy}
          activeOpacity={0.8}
        >
          {uploadingKind === 'image' ? (
            <ActivityIndicator size="small" color={COLORS.accent} />
          ) : (
            <Ionicons name="image-outline" size={18} color={COLORS.accent} />
          )}
          <Text style={styles.btnText}>
            {uploadingKind === 'image' ? 'Uploading...' : imageUrl ? imageChangeLabel : imageLabel}
          </Text>
        </TouchableOpacity>

        {allowVideo ? (
          <TouchableOpacity
            style={[styles.btn, uploadingKind === 'video' && styles.btnActive]}
            onPress={handlePickVideo}
            disabled={isBusy}
            activeOpacity={0.8}
          >
            {uploadingKind === 'video' ? (
              <ActivityIndicator size="small" color={COLORS.info} />
            ) : (
              <Ionicons name="videocam-outline" size={18} color={COLORS.info} />
            )}
            <Text style={[styles.btnText, { color: COLORS.text }]}>
              {uploadingKind === 'video' ? 'Uploading...' : videoUrl ? 'Change Video' : 'Add Video'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {resolvedImg ? (
        <View style={styles.previewWrap}>
          <Image source={{ uri: resolvedImg }} style={styles.previewImage} resizeMode="cover" />
          <TouchableOpacity
            style={styles.removeBtn}
            onPress={() => onChangeImage && onChangeImage('')}
          >
            <Ionicons name="close" size={15} color={COLORS.text} />
          </TouchableOpacity>
        </View>
      ) : null}

      {allowVideo && resolvedVid ? (
        <View style={styles.previewWrap}>
          <PostVideo url={resolvedVid} style={{ marginTop: 0 }} />
          <TouchableOpacity
            style={styles.removeBtn}
            onPress={() => onChangeVideo && onChangeVideo('')}
          >
            <Ionicons name="close" size={15} color={COLORS.text} />
          </TouchableOpacity>
        </View>
      ) : null}

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: SPACING.md },
  label: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  btnRow: { flexDirection: 'row', gap: 10 },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  btnActive: { borderColor: COLORS.accentBorder },
  btnText: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
  previewWrap: { position: 'relative', marginTop: 10 },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  removeBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(5,7,6,0.82)',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: { color: COLORS.danger, fontSize: 12.5, marginTop: 6 },
});
