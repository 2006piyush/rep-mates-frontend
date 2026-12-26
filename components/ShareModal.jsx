import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Avatar, Button } from './UI';

export default function ShareModal({ visible, post, onClose, onShared }) {
  const { user, requireAuth } = useAuth();
  const [mates, setMates] = useState([]);
  const [loadingMates, setLoadingMates] = useState(false);
  const [sentIds, setSentIds] = useState({});
  const [sendingId, setSendingId] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!visible) return;
    setStatusMsg('');
    setSentIds({});
    if (!user) {
      setMates([]);
      return;
    }
    setLoadingMates(true);
    api
      .get('/rep-mates')
      .then((res) => setMates(res.data || []))
      .catch(() => setMates([]))
      .finally(() => setLoadingMates(false));
  }, [visible, user]);

  if (!post) return null;

  const shareUrl =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? `${window.location.origin}/post/${post.id}`
      : `https://repmates.app/post/${post.id}`;

  const snippet =
    post.content && post.content.length > 140
      ? `${post.content.slice(0, 140)}...`
      : post.content || '';
  const shareText = `${post.authorName} on REP MATES:\n"${snippet}"\n\n${shareUrl}`;

  const incrementShareCount = async () => {
    if (!user) return;
    const nextCount = (post.shareCount || 0) + 1;
    onShared && onShared(nextCount);
    try {
      const res = await api.post(`/posts/${post.id}/share`);
      if (res?.data?.shareCount !== undefined) {
        onShared && onShared(res.data.shareCount);
      }
    } catch {}
  };

  const copyToClipboard = async (text) => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      if (Platform.OS !== 'web') {
        await Share.share({ message: text });
        return true;
      }
    } catch {}
    return false;
  };

  const handleSendToFriend = async (mate) => {
    if (!requireAuth(null, 'Sign in to share posts directly with Rep Mates.')) return;
    setSendingId(mate.id);
    setStatusMsg('');
    try {
      const res = await api.post(`/posts/${post.id}/share-to-friend`, {
        recipientId: mate.id,
        message: 'Check out this post on REP MATES!',
      });
      setSentIds((prev) => ({ ...prev, [mate.id]: true }));
      if (res?.data?.shareCount !== undefined) {
        onShared && onShared(res.data.shareCount);
      } else {
        onShared && onShared((post.shareCount || 0) + 1);
      }
      setStatusMsg(`Sent to ${mate.fullName}! They'll see it in Notifications.`);
    } catch (e) {
      setStatusMsg(e.message || 'Could not send to Rep Mate.');
    } finally {
      setSendingId(null);
    }
  };

  const handleWhatsApp = async () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    try {
      await Linking.openURL(waUrl);
      await incrementShareCount();
      setStatusMsg('Opening WhatsApp...');
    } catch {
      setStatusMsg('Could not open WhatsApp on this device.');
    }
  };

  const handleInstagram = async () => {
    await copyToClipboard(shareText);
    try {
      await Linking.openURL('https://www.instagram.com/');
    } catch {}
    await incrementShareCount();
    setStatusMsg('Post copied! Paste it in an Instagram DM or Story.');
  };

  const handleTwitter = async () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
    try {
      await Linking.openURL(url);
      await incrementShareCount();
      setStatusMsg('Opening X...');
    } catch {
      setStatusMsg('Could not open X on this device.');
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(shareText);
    await incrementShareCount();
    setStatusMsg(ok ? 'Copied post & link!' : `Share link: ${shareUrl}`);
  };

  const handleSystemShare = async () => {
    try {
      await Share.share({ message: shareText, title: 'Share from REP MATES' });
      await incrementShareCount();
    } catch {}
  };

  const externalApps = [
    { key: 'whatsapp', label: 'WhatsApp', icon: 'logo-whatsapp', color: '#25D366', onPress: handleWhatsApp },
    { key: 'instagram', label: 'Instagram', icon: 'logo-instagram', color: '#E1306C', onPress: handleInstagram },
    { key: 'x', label: 'X', icon: 'logo-twitter', color: '#F4F7F2', onPress: handleTwitter },
    { key: 'copy', label: 'Copy Link', icon: 'copy-outline', color: COLORS.accent, onPress: handleCopyLink },
    { key: 'more', label: 'More', icon: 'share-outline', color: COLORS.info, onPress: handleSystemShare },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={styles.sheet} activeOpacity={1} onPress={() => {}}>
          <View style={styles.grabber} />
          <View style={styles.header}>
            <Text style={styles.title}>Share Post</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.previewBox}>
            <Text style={styles.previewAuthor}>{post.authorName}</Text>
            <Text style={styles.previewText} numberOfLines={2}>
              {post.content}
            </Text>
          </View>

          {statusMsg ? (
            <View style={styles.statusBox}>
              <Ionicons name="checkmark-circle" size={16} color={COLORS.accent} />
              <Text style={styles.statusText}>{statusMsg}</Text>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Share to Friends on REP MATES</Text>
          {!user ? (
            <View style={styles.emptyFriends}>
              <Text style={styles.emptyText}>Sign in to send posts directly to your Rep Mates.</Text>
              <Button
                title="Sign In"
                small
                onPress={() => {
                  onClose();
                  requireAuth();
                }}
              />
            </View>
          ) : loadingMates ? (
            <View style={{ paddingVertical: 14, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={COLORS.accent} />
            </View>
          ) : mates.length === 0 ? (
            <View style={styles.emptyFriends}>
              <Text style={styles.emptyText}>No Rep Mates connected yet.</Text>
              <Button
                title="Find Rep Mates"
                variant="outline"
                small
                onPress={() => {
                  onClose();
                  router.push('/rep-mates');
                }}
              />
            </View>
          ) : (
            <ScrollView style={styles.matesList} nestedScrollEnabled showsVerticalScrollIndicator={false}>
              {mates.map((m) => {
                const sent = Boolean(sentIds[m.id]);
                const busy = sendingId === m.id;
                return (
                  <View key={m.id} style={styles.mateRow}>
                    <Avatar name={m.fullName} uri={m.avatarUrl} size={38} accent={sent} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.mateName}>{m.fullName}</Text>
                      <Text style={styles.mateUser}>@{m.username}</Text>
                    </View>
                    <Button
                      title={sent ? 'Sent' : 'Send'}
                      variant={sent ? 'secondary' : 'primary'}
                      icon={sent ? 'checkmark' : 'paper-plane-outline'}
                      small
                      loading={busy}
                      disabled={sent || busy}
                      onPress={() => handleSendToFriend(m)}
                    />
                  </View>
                );
              })}
            </ScrollView>
          )}

          <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Share Elsewhere</Text>
          <View style={styles.appsRow}>
            {externalApps.map((app) => (
              <TouchableOpacity key={app.key} style={styles.appTile} onPress={app.onPress} activeOpacity={0.78}>
                <View style={[styles.appIconCircle, { borderColor: app.color + '55', backgroundColor: app.color + '18' }]}>
                  <Ionicons name={app.icon} size={22} color={app.color} />
                </View>
                <Text style={styles.appLabel}>{app.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.card,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingHorizontal: SPACING.lg,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '82%',
  },
  grabber: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderLight,
    alignSelf: 'center',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '900' },
  closeBtn: { padding: 4 },
  previewBox: {
    backgroundColor: COLORS.secondaryBg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    marginBottom: 12,
  },
  previewAuthor: { color: COLORS.accent, fontSize: 12, fontWeight: '800' },
  previewText: { color: COLORS.textSecondary, fontSize: 12.5, marginTop: 3, lineHeight: 18 },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.accentMuted,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  statusText: { color: COLORS.accent, fontSize: 12.5, fontWeight: '700', flex: 1 },
  sectionTitle: { color: COLORS.textSecondary, fontSize: 12.5, fontWeight: '700', marginBottom: 8 },
  matesList: { maxHeight: 190 },
  mateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  mateName: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  mateUser: { color: COLORS.textMuted, fontSize: 11.5 },
  emptyFriends: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.secondaryBg,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  emptyText: { color: COLORS.textSecondary, fontSize: 12.5, flex: 1 },
  appsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginTop: 4 },
  appTile: { alignItems: 'center', flex: 1 },
  appIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  appLabel: { color: COLORS.text, fontSize: 11, fontWeight: '600', textAlign: 'center' },
});
