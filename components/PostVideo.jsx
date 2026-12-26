import React from 'react';
import { Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../constants/theme';
import { resolveMediaUrl } from '../constants/config';

export default function PostVideo({ url, style }) {
  const resolved = resolveMediaUrl(url);
  if (!resolved) return null;

  if (Platform.OS === 'web') {
    return (
      <View
        style={[styles.webWrap, style]}
        onStartShouldSetResponder={() => true}
        onClick={(e) => e.stopPropagation && e.stopPropagation()}
      >
        {React.createElement('video', {
          src: resolved,
          controls: true,
          playsInline: true,
          preload: 'metadata',
          style: {
            width: '100%',
            maxHeight: 340,
            borderRadius: RADIUS.md,
            backgroundColor: '#000000',
            display: 'block',
            objectFit: 'contain',
          },
        })}
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.nativeCard, style]}
      activeOpacity={0.82}
      onPress={() => Linking.openURL(resolved).catch(() => {})}
    >
      <View style={styles.playCircle}>
        <Ionicons name="play" size={22} color={COLORS.accentText} style={{ marginLeft: 2 }} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.nativeTitle}>Watch Video</Text>
        <Text style={styles.nativeSub} numberOfLines={1}>
          Tap to open video clip
        </Text>
      </View>
      <Ionicons name="open-outline" size={18} color={COLORS.textSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  webWrap: {
    width: '100%',
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: '#000000',
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  nativeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    padding: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  playCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nativeTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  nativeSub: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
});
