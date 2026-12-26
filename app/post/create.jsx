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
import { router } from 'expo-router';
import { api } from '../../services/api';
import { pickAndUploadImage, pickAndUploadVideo } from '../../services/media';
import { resolveMediaUrl } from '../../constants/config';
import { COLORS, POST_CATEGORIES, RADIUS, SPACING } from '../../constants/theme';
import { Button, Card, ChipRow, Input, ScreenContainer } from '../../components/UI';
import PostVideo from '../../components/PostVideo';

const CREATE_CATS = POST_CATEGORIES.filter((c) => c.key !== 'ALL');

export default function CreatePostScreen() {
  const [category, setCategory] = useState('SMALL_WINS');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [videoName, setVideoName] = useState('');
  const [showUrlInputs, setShowUrlInputs] = useState(false);
  const [uploadingKind, setUploadingKind] = useState(null); // 'image' | 'video' | null
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePickImage = async () => {
    setErrorMsg('');
    setUploadingKind('image');
    try {
      const { canceled, media } = await pickAndUploadImage({ quality: 0.78 });
      if (!canceled && media?.url) {
        setImageUrl(media.url);
        setImageName(media.originalFilename || 'Photo uploaded');
      }
    } catch (e) {
      const msg = e.message || 'Could not upload photo.';
      setErrorMsg(msg);
      Alert.alert('Photo Upload', msg);
    } finally {
      setUploadingKind(null);
    }
  };

  const handlePickVideo = async () => {
    setErrorMsg('');
    setUploadingKind('video');
    try {
      const { canceled, media } = await pickAndUploadVideo({ quality: 0.8 });
      if (!canceled && media?.url) {
        setVideoUrl(media.url);
        setVideoName(media.originalFilename || 'Video uploaded');
      }
    } catch (e) {
      const msg = e.message || 'Could not upload video.';
      setErrorMsg(msg);
      Alert.alert('Video Upload', msg);
    } finally {
      setUploadingKind(null);
    }
  };

  const handlePublish = async () => {
    setErrorMsg('');
    if (!content.trim()) {
      const msg = 'Add a short caption to share with the community!';
      setErrorMsg(msg);
      Alert.alert('Add content', msg);
      return;
    }
    setLoading(true);
    try {
      await api.post('/posts', {
        category,
        content: content.trim(),
        imageUrl: imageUrl.trim() || null,
        videoUrl: videoUrl.trim() || null,
      });
      router.back();
    } catch (e) {
      const msg = e.message || 'Could not publish post.';
      setErrorMsg(msg);
      Alert.alert('Could not post', msg);
    } finally {
      setLoading(false);
    }
  };

  const previewImageUrl = resolveMediaUrl(imageUrl);
  const previewVideoUrl = resolveMediaUrl(videoUrl);
  const isBusy = loading || Boolean(uploadingKind);

  return (
    <ScreenContainer>
      <Card>
        <Text style={styles.label}>Post Category</Text>
        <ChipRow items={CREATE_CATS} selected={category} onSelect={setCategory} style={{ marginBottom: 14 }} />

        <Input
          label="What's your progress today?"
          placeholder="No pressure, share whatever feels real..."
          multiline
          value={content}
          onChangeText={setContent}
          inputStyle={{ minHeight: 120 }}
        />

        {/* Media Picker Controls */}
        <Text style={styles.label}>Add Photo or Video (optional)</Text>
        <View style={styles.mediaActions}>
          <TouchableOpacity
            style={[styles.mediaBtn, uploadingKind === 'image' && styles.mediaBtnActive]}
            onPress={handlePickImage}
            disabled={isBusy}
            activeOpacity={0.8}
          >
            {uploadingKind === 'image' ? (
              <ActivityIndicator size="small" color={COLORS.accent} />
            ) : (
              <Ionicons name="image-outline" size={20} color={COLORS.accent} />
            )}
            <Text style={styles.mediaBtnText}>
              {uploadingKind === 'image' ? 'Uploading...' : imageUrl ? 'Change Photo' : 'Add Photo'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.mediaBtn, uploadingKind === 'video' && styles.mediaBtnActive]}
            onPress={handlePickVideo}
            disabled={isBusy}
            activeOpacity={0.8}
          >
            {uploadingKind === 'video' ? (
              <ActivityIndicator size="small" color={COLORS.info} />
            ) : (
              <Ionicons name="videocam-outline" size={20} color={COLORS.info} />
            )}
            <Text style={[styles.mediaBtnText, { color: COLORS.text }]}>
              {uploadingKind === 'video' ? 'Uploading...' : videoUrl ? 'Change Video' : 'Add Video'}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.helperText}>Photos up to 5 MB (JPG, PNG, WebP, GIF) · Videos up to 25 MB (MP4, WebM, MOV)</Text>

        {/* Image Preview */}
        {previewImageUrl ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: previewImageUrl }} style={styles.previewImage} resizeMode="cover" />
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => {
                setImageUrl('');
                setImageName('');
              }}
            >
              <Ionicons name="close" size={16} color={COLORS.text} />
            </TouchableOpacity>
            {imageName ? <Text style={styles.previewMeta} numberOfLines={1}>{imageName}</Text> : null}
          </View>
        ) : null}

        {/* Video Preview */}
        {previewVideoUrl ? (
          <View style={styles.previewWrap}>
            <PostVideo url={previewVideoUrl} style={{ marginTop: 0 }} />
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => {
                setVideoUrl('');
                setVideoName('');
              }}
            >
              <Ionicons name="close" size={16} color={COLORS.text} />
            </TouchableOpacity>
            {videoName ? <Text style={styles.previewMeta} numberOfLines={1}>{videoName}</Text> : null}
          </View>
        ) : null}

        {/* Optional external URL fallback */}
        <TouchableOpacity
          style={styles.urlToggle}
          onPress={() => setShowUrlInputs((v) => !v)}
          activeOpacity={0.75}
        >
          <Ionicons name="link-outline" size={15} color={COLORS.textSecondary} />
          <Text style={styles.urlToggleText}>
            {showUrlInputs ? 'Hide link inputs' : 'Or paste image / video link'}
          </Text>
          <Ionicons
            name={showUrlInputs ? 'chevron-up' : 'chevron-down'}
            size={15}
            color={COLORS.textMuted}
          />
        </TouchableOpacity>

        {showUrlInputs ? (
          <View style={styles.urlSection}>
            <Input
              label="Image URL (optional)"
              placeholder="https://..."
              autoCapitalize="none"
              value={imageUrl}
              onChangeText={(val) => {
                setImageUrl(val);
                setImageName('');
              }}
            />
            <Input
              label="Video URL (optional)"
              placeholder="https://... (.mp4, .webm, .mov)"
              autoCapitalize="none"
              value={videoUrl}
              onChangeText={(val) => {
                setVideoUrl(val);
                setVideoName('');
              }}
              style={{ marginBottom: 4 }}
            />
          </View>
        ) : null}

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <Button
          title={uploadingKind ? 'Uploading media...' : 'Share with Community'}
          icon="send"
          loading={loading}
          disabled={Boolean(uploadingKind)}
          onPress={handlePublish}
          style={{ marginTop: 12 }}
        />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  label: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  mediaActions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  mediaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  mediaBtnActive: {
    borderColor: COLORS.accentBorder,
  },
  mediaBtnText: {
    color: COLORS.accent,
    fontSize: 13.5,
    fontWeight: '700',
  },
  helperText: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    marginBottom: 12,
    lineHeight: 16,
  },
  previewWrap: {
    position: 'relative',
    marginBottom: SPACING.md,
  },
  previewImage: {
    width: '100%',
    height: 220,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  removeBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(5,7,6,0.82)',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMeta: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    marginTop: 5,
  },
  urlToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    marginBottom: 4,
  },
  urlToggleText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  urlSection: {
    paddingTop: 6,
    paddingBottom: 6,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    marginTop: 6,
  },
});
