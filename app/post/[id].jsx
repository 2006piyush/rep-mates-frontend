import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS } from '../../constants/theme';
import { Avatar, Card, LoadingView, ScreenContainer, SectionHeader, formatRelativeTime } from '../../components/UI';
import PostCard from '../../components/PostCard';

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams();
  const { user, requireAuth } = useAuth();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const [pRes, cRes] = await Promise.all([api.get(`/posts/${id}`), api.get(`/posts/${id}/comments`)]);
      setPost(pRes.data);
      setComments(cRes.data || []);
    } catch (e) {
      setErrorMsg(e.message || 'Could not load post.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleComment = async () => {
    if (!requireAuth(null, 'Sign in to join the conversation.')) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const parentId = replyTo?.id || null;
    const prevComments = comments;
    const prevPost = post;
    const prevReplyTo = replyTo;
    const tempId = `temp-${Date.now()}`;
    const optimisticComment = {
      id: tempId,
      postId: Number(id),
      parentCommentId: parentId,
      authorId: user?.id,
      authorName: user?.fullName || 'You',
      authorUsername: user?.username || 'you',
      authorAvatarUrl: user?.avatarUrl || null,
      content: trimmed,
      createdAt: new Date().toISOString(),
      replies: [],
    };

    // Update UI immediately (no waiting for backend round-trip)
    setErrorMsg('');
    setText('');
    setReplyTo(null);
    setPost((p) => (p ? { ...p, commentCount: (p.commentCount || 0) + 1 } : p));
    setComments((curr) => {
      if (!parentId) return [...curr, optimisticComment];
      return curr.map((c) =>
        c.id === parentId ? { ...c, replies: [...(c.replies || []), optimisticComment] } : c
      );
    });

    try {
      const res = await api.post(`/posts/${id}/comments`, {
        content: trimmed,
        parentCommentId: parentId,
      });
      const saved = res?.data;
      if (saved) {
        setComments((curr) => {
          if (!parentId) {
            return curr.map((c) => (c.id === tempId ? { ...saved, replies: saved.replies || [] } : c));
          }
          return curr.map((c) =>
            c.id === parentId
              ? {
                  ...c,
                  replies: (c.replies || []).map((r) => (r.id === tempId ? { ...saved, replies: [] } : r)),
                }
              : c
          );
        });
      }
    } catch (e) {
      // Roll back if saving failed
      setComments(prevComments);
      setPost(prevPost);
      setText(trimmed);
      setReplyTo(prevReplyTo);
      setErrorMsg(e.message || 'Could not post comment. Please try again.');
      Alert.alert('Error', e.message);
    }
  };

  if (loading || !post) return <LoadingView message="Loading post..." />;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenContainer>
        <PostCard post={post} onUpdated={setPost} />
        {errorMsg ? (
          <Card style={styles.errorCard}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </Card>
        ) : null}
        <SectionHeader title={`Comments (${post.commentCount || 0})`} />

        {comments.map((c) => (
          <Card key={c.id} style={{ padding: 12 }}>
            <View style={styles.cRow}>
              <Avatar name={c.authorName} uri={c.authorAvatarUrl} size={32} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={styles.cAuthor}>
                  {c.authorName} <Text style={styles.cTime}>{formatRelativeTime(c.createdAt)}</Text>
                </Text>
                <Text style={styles.cContent}>{c.content}</Text>
                <TouchableOpacity onPress={() => setReplyTo(c)} style={{ marginTop: 4 }}>
                  <Text style={styles.replyLink}>Reply</Text>
                </TouchableOpacity>
              </View>
            </View>

            {(c.replies || []).map((r) => (
              <View key={r.id} style={styles.replyBox}>
                <Avatar name={r.authorName} uri={r.authorAvatarUrl} size={26} />
                <View style={{ marginLeft: 8, flex: 1 }}>
                  <Text style={styles.cAuthor}>
                    {r.authorName} <Text style={styles.cTime}>{formatRelativeTime(r.createdAt)}</Text>
                  </Text>
                  <Text style={styles.cContent}>{r.content}</Text>
                </View>
              </View>
            ))}
          </Card>
        ))}
      </ScreenContainer>

      <View style={styles.composerWrap}>
        {replyTo ? (
          <View style={styles.replyingBar}>
            <Text style={styles.replyingText}>Replying to {replyTo.authorName}</Text>
            <TouchableOpacity onPress={() => setReplyTo(null)}>
              <Ionicons name="close" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        ) : null}
        <View style={styles.composerRow}>
          <TextInput
            style={styles.input}
            placeholder="Write something encouraging..."
            placeholderTextColor={COLORS.textMuted}
            value={text}
            onChangeText={setText}
            onSubmitEditing={handleComment}
            returnKeyType="send"
          />
          <TouchableOpacity style={styles.sendBtn} onPress={handleComment}>
            <Ionicons name="send" size={17} color={COLORS.accentText} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  errorCard: { borderColor: 'rgba(248,113,113,0.45)', backgroundColor: 'rgba(248,113,113,0.1)', padding: 10 },
  errorText: { color: COLORS.danger, fontSize: 12.5 },
  cRow: { flexDirection: 'row', alignItems: 'flex-start' },
  cAuthor: { color: COLORS.text, fontSize: 13.5, fontWeight: '700' },
  cTime: { color: COLORS.textMuted, fontSize: 11.5, fontWeight: '400' },
  cContent: { color: COLORS.textSecondary, fontSize: 13.5, marginTop: 3, lineHeight: 19 },
  replyLink: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
  replyBox: {
    flexDirection: 'row',
    marginTop: 10,
    marginLeft: 30,
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: COLORS.borderLight,
  },
  composerWrap: {
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 10,
  },
  replyingBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, marginBottom: 6 },
  replyingText: { color: COLORS.accent, fontSize: 12, fontWeight: '600' },
  composerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: COLORS.secondaryBg,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    color: COLORS.text,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
