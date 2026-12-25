import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants/theme';
import { Badge, Button, Card, EmptyState, LoadingView, ScreenContainer, formatRelativeTime } from '../../components/UI';

export default function NotificationsScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setItems(res.data || []);
    } catch (e) {
      setErrorMsg(e.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      await load();
    } catch {}
  };

  const handleRequestAction = async (notification, action) => {
    const requestId = notification.referenceId;
    if (!requestId) return;
    setActingId(notification.id);
    setFeedback('');
    setErrorMsg('');
    try {
      await api.post(`/rep-mates/requests/${requestId}/${action}`);
      const nextStatus = action === 'accept' ? 'ACCEPTED' : 'REJECTED';
      setItems((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, read: true, requestStatus: nextStatus } : n))
      );
      setFeedback(
        action === 'accept'
          ? `You and ${notification.requestSenderName || 'this member'} are now Rep Mates!`
          : 'Rep Mate request declined.'
      );
    } catch (e) {
      setErrorMsg(e.message || 'Could not update request.');
    } finally {
      setActingId(null);
    }
  };

  if (loading) return <LoadingView message="Loading notifications..." />;

  return (
    <ScreenContainer>
      <View style={styles.topRow}>
        <Button
          title="View Rep Mates"
          variant="secondary"
          icon="people-outline"
          small
          onPress={() => router.push('/rep-mates')}
        />
        {items.length > 0 ? (
          <Button title="Mark all read" variant="outline" small onPress={markAllRead} />
        ) : null}
      </View>

      {feedback ? (
        <Card alt style={styles.feedbackCard}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </Card>
      ) : null}

      {errorMsg ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </Card>
      ) : null}

      {items.length === 0 ? (
        <EmptyState icon="notifications-outline" title="All caught up!" message="Streak protection alerts, Rep Mate requests, and cheers appear here." />
      ) : (
        items.map((n) => {
          const isRepMateRequest = n.type === 'REP_MATE_REQUEST' && n.referenceId;
          const reqStatus = n.requestStatus;
          const isPending = isRepMateRequest && (!reqStatus || reqStatus === 'PENDING');
          const busy = actingId === n.id;

          return (
            <Card key={n.id} alt={!n.read}>
              <View style={styles.headerRow}>
                <Text style={styles.title}>{n.title}</Text>
                {isRepMateRequest && reqStatus === 'ACCEPTED' ? (
                  <Badge label="Accepted" color={COLORS.success} icon="checkmark-circle" />
                ) : isRepMateRequest && reqStatus === 'REJECTED' ? (
                  <Badge label="Declined" color={COLORS.textMuted} />
                ) : isRepMateRequest && reqStatus === 'CANCELLED' ? (
                  <Badge label="Cancelled" color={COLORS.textMuted} />
                ) : !n.read ? (
                  <Badge label="New" color={COLORS.accent} />
                ) : null}
              </View>

              <Text style={styles.msg}>{n.message}</Text>
              {n.requestMessage ? (
                <Text style={styles.quote}>"{n.requestMessage}"</Text>
              ) : null}

              {isPending ? (
                <View style={styles.actionRow}>
                  <Button
                    title="Accept"
                    icon="checkmark"
                    small
                    loading={busy}
                    disabled={busy}
                    onPress={() => handleRequestAction(n, 'accept')}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Decline"
                    variant="secondary"
                    icon="close"
                    small
                    disabled={busy}
                    onPress={() => handleRequestAction(n, 'reject')}
                    style={{ flex: 1 }}
                  />
                </View>
              ) : null}

              <View style={styles.footerRow}>
                <Text style={styles.time}>{formatRelativeTime(n.createdAt)}</Text>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  {n.referenceType === 'POST' && n.referenceId ? (
                    <TouchableOpacity onPress={() => router.push(`/post/${n.referenceId}`)}>
                      <Text style={styles.profileLink}>View Post</Text>
                    </TouchableOpacity>
                  ) : null}
                  {n.requestSenderId ? (
                    <TouchableOpacity onPress={() => router.push(`/profile/${n.requestSenderId}`)}>
                      <Text style={styles.profileLink}>View Profile</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </Card>
          );
        })
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 },
  feedbackCard: { borderColor: COLORS.accentBorder, backgroundColor: COLORS.accentMuted },
  feedbackText: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
  errorCard: { borderColor: 'rgba(248,113,113,0.45)', backgroundColor: 'rgba(248,113,113,0.1)' },
  errorText: { color: COLORS.danger, fontSize: 13 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { color: COLORS.text, fontSize: 14.5, fontWeight: '800', flex: 1 },
  msg: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4, lineHeight: 19 },
  quote: { color: COLORS.text, fontSize: 12.5, fontStyle: 'italic', marginTop: 6 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  time: { color: COLORS.textMuted, fontSize: 11 },
  profileLink: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
});
