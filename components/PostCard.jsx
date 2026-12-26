import React, { useState } from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS, RADIUS, REACTION_TYPES, SPACING } from '../constants/theme';
import { resolveMediaUrl } from '../constants/config';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Avatar, Badge, Card, formatRelativeTime } from './UI';
import PostVideo from './PostVideo';
import ShareModal from './ShareModal';

export default function PostCard({ post, onUpdated, onDeleted }) {
  const { user, requireAuth } = useAuth();
  const [showReactions, setShowReactions] = useState(false);
  const [showShare, setShowShare] = useState(false);

  const handleReact = async (reactionType) => {
    if (!requireAuth(null, 'Sign in to cheer and react to community posts.')) return;
    const prevPost = post;
    const currentReactions = post.myReactions || [];
    const exists = currentReactions.includes(reactionType);
    const nextReactions = exists
      ? currentReactions.filter((r) => r !== reactionType)
      : [...currentReactions, reactionType];
    const nextTotal = Math.max(0, (post.totalReactions || 0) + (exists ? -1 : 1));
    const optimistic = { ...post, myReactions: nextReactions, totalReactions: nextTotal };

    setShowReactions(false);
    onUpdated && onUpdated(optimistic);
    try {
      const res = await api.post(`/posts/${post.id}/reactions`, { reactionType });
      if (res?.data) {
        onUpdated && onUpdated(res.data);
      }
    } catch (e) {
      onUpdated && onUpdated(prevPost);
      Alert.alert('Could not react', e.message);
    }
  };

  const handleSave = async () => {
    if (!requireAuth(null, 'Sign in to save posts to your collection.')) return;
    const prevPost = post;
    onUpdated && onUpdated({ ...post, saved: !post.saved });
    try {
      const res = await api.post(`/posts/${post.id}/save`);
      if (res?.data) {
        onUpdated && onUpdated({ ...post, saved: res.data.saved });
      }
    } catch (e) {
      onUpdated && onUpdated(prevPost);
      Alert.alert('Error', e.message);
    }
  };

  const handleShare = () => {
    setShowShare(true);
  };

  const handleReport = async () => {
    if (!requireAuth(null, 'Sign in to report content for review.')) return;
    try {
      await api.post(`/posts/${post.id}/report`, {
        reason: 'Needs community guideline review',
        details: 'Reported from mobile feed',
      });
      Alert.alert('Reported', 'Thank you for keeping REP MATES supportive.');
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const handleDelete = async () => {
    try {
      await api.del(`/posts/${post.id}`);
      onDeleted && onDeleted(post.id);
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const canDelete = user && (user.id === post.authorId || user.role === 'ADMIN');
  const liked = (post.myReactions || []).includes('LIKE');

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.authorRow}
          onPress={() => router.push(`/profile/${post.authorId}`)}
        >
          <Avatar
            name={post.authorName}
            uri={post.authorAvatarUrl}
            size={40}
            accent={post.authorRole === 'GYM_OWNER'}
          />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <Text style={styles.authorName}>{post.authorName}</Text>
              {post.authorRole === 'GYM_OWNER' ? (
                <Badge
                  label={post.gymVerified ? 'Verified Gym' : 'Gym Owner'}
                  icon={post.gymVerified ? 'checkmark-circle' : 'business'}
                  color={post.gymVerified ? COLORS.accent : COLORS.info}
                />
              ) : null}
              {post.promotional ? <Badge label="Promo" color={COLORS.warning} /> : null}
            </View>
            <Text style={styles.meta}>
              @{post.authorUsername} · {formatRelativeTime(post.createdAt)}
              {post.gymName ? ` · ${post.gymName}` : ''}
            </Text>
          </View>
        </TouchableOpacity>
        <Badge label={String(post.category || 'GENERAL').replace(/_/g, ' ')} color={COLORS.textSecondary} />
      </View>

      <TouchableOpacity activeOpacity={0.9} onPress={() => router.push(`/post/${post.id}`)}>
        <Text style={styles.content}>{post.content}</Text>
        {post.imageUrl ? (
          <Image
            source={{ uri: resolveMediaUrl(post.imageUrl) }}
            style={styles.postImage}
            resizeMode="cover"
          />
        ) : null}
      </TouchableOpacity>
      {post.videoUrl ? <PostVideo url={post.videoUrl} /> : null}

      {showReactions ? (
        <View style={styles.reactionBar}>
          {REACTION_TYPES.map((rt) => {
            const active = (post.myReactions || []).includes(rt.key);
            return (
              <TouchableOpacity
                key={rt.key}
                style={[styles.reactionChip, active && styles.reactionChipActive]}
                onPress={() => handleReact(rt.key)}
              >
                <Ionicons name={rt.icon} size={13} color={active ? COLORS.accentText : COLORS.accent} />
                <Text style={[styles.reactionChipText, active && { color: COLORS.accentText }]}>
                  {rt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => handleReact('LIKE')}
          onLongPress={() => setShowReactions((s) => !s)}
        >
          <Ionicons
            name={liked ? 'heart' : 'heart-outline'}
            size={18}
            color={liked ? COLORS.accent : COLORS.textSecondary}
          />
          <Text style={[styles.actionText, liked && { color: COLORS.accent }]}>
            {post.totalReactions || 0}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => setShowReactions((s) => !s)}>
          <Ionicons name="sparkles-outline" size={17} color={COLORS.textSecondary} />
          <Text style={styles.actionText}>Cheer</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push(`/post/${post.id}`)}>
          <Ionicons name="chatbubble-outline" size={17} color={COLORS.textSecondary} />
          <Text style={styles.actionText}>{post.commentCount || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
          <Ionicons name="share-social-outline" size={17} color={COLORS.textSecondary} />
          <Text style={styles.actionText}>{post.shareCount || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={handleSave}>
          <Ionicons
            name={post.saved ? 'bookmark' : 'bookmark-outline'}
            size={17}
            color={post.saved ? COLORS.accent : COLORS.textSecondary}
          />
        </TouchableOpacity>

        {canDelete ? (
          <TouchableOpacity style={styles.actionBtn} onPress={handleDelete}>
            <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.actionBtn} onPress={handleReport}>
            <Ionicons name="flag-outline" size={15} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <ShareModal
        visible={showShare}
        post={post}
        onClose={() => setShowShare(false)}
        onShared={(shareCount) => onUpdated && onUpdated({ ...post, shareCount })}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: SPACING.md + 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  authorName: {
    color: COLORS.text,
    fontSize: 14.5,
    fontWeight: '700',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    marginTop: 2,
  },
  content: {
    color: COLORS.text,
    fontSize: 14.5,
    lineHeight: 21,
    marginTop: 11,
  },
  postImage: {
    width: '100%',
    height: 190,
    borderRadius: RADIUS.md,
    marginTop: 10,
    backgroundColor: COLORS.secondaryBg,
  },
  reactionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
    padding: 8,
    backgroundColor: COLORS.secondaryBg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    backgroundColor: COLORS.card,
  },
  reactionChipActive: {
    backgroundColor: COLORS.accent,
  },
  reactionChipText: {
    color: COLORS.text,
    fontSize: 11.5,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  actionText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
});
