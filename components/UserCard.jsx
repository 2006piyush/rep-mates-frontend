import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { COLORS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Avatar, Badge, Button, Card } from './UI';

export default function UserCard({ person, onRefresh }) {
  const { requireAuth } = useAuth();
  const [following, setFollowing] = useState(Boolean(person.isFollowing));
  const [requestSent, setRequestSent] = useState(Boolean(person.pendingRequestSent));
  const [incomingPending, setIncomingPending] = useState(
    Boolean(person.pendingRequestReceived && person.incomingRequestId)
  );
  const [isRepMate, setIsRepMate] = useState(Boolean(person.isRepMate));

  useEffect(() => {
    setFollowing(Boolean(person.isFollowing));
    setRequestSent(Boolean(person.pendingRequestSent));
    setIncomingPending(Boolean(person.pendingRequestReceived && person.incomingRequestId));
    setIsRepMate(Boolean(person.isRepMate));
  }, [person.isFollowing, person.pendingRequestSent, person.pendingRequestReceived, person.incomingRequestId, person.isRepMate]);

  const handleFollow = async () => {
    if (!requireAuth(null, 'Sign in to follow inspiring members.')) return;
    const prev = following;
    setFollowing(!prev);
    try {
      const res = await api.post(`/users/${person.id}/follow`);
      setFollowing(res.data.following);
    } catch (e) {
      setFollowing(prev);
      Alert.alert('Error', e.message);
    }
  };

  const handleRepMate = async () => {
    if (!requireAuth(null, 'Sign in to send a Rep Mate accountability request.')) return;
    try {
      await api.post('/rep-mates/requests', {
        receiverId: person.id,
        message: 'Hey! Would love to be accountability Rep Mates.',
      });
      setRequestSent(true);
      onRefresh && onRefresh();
    } catch (e) {
      Alert.alert('Request', e.message);
    }
  };

  const handleIncomingAction = async (action) => {
    if (!requireAuth()) return;
    try {
      await api.post(`/rep-mates/requests/${person.incomingRequestId}/${action}`);
      setIncomingPending(false);
      if (action === 'accept') setIsRepMate(true);
      onRefresh && onRefresh();
    } catch (e) {
      Alert.alert('Request', e.message);
    }
  };

  return (
    <Card style={styles.card}>
      <TouchableOpacity style={styles.row} onPress={() => router.push(`/profile/${person.id}`)}>
        <Avatar name={person.fullName} uri={person.avatarUrl} size={46} accent={person.isRepMate} />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Text style={styles.name}>{person.fullName}</Text>
            {person.role === 'GYM_OWNER' ? <Badge label="Gym Owner" color={COLORS.info} /> : null}
            {person.compatibilityScore ? (
              <Badge label={`${person.compatibilityScore}% match`} color={COLORS.accent} />
            ) : null}
          </View>
          <Text style={styles.username}>
            @{person.username}
            {person.generalLocation ? ` · ${person.generalLocation}` : ''}
          </Text>
          {person.fitnessGoal ? (
            <Text style={styles.goal}>
              {person.fitnessGoal}
              {person.preferredWorkoutTime ? ` · ${person.preferredWorkoutTime}` : ''}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>

      {person.sharedInterests && person.sharedInterests.length > 0 ? (
        <View style={styles.sharedRow}>
          {person.sharedInterests.slice(0, 3).map((s) => (
            <Badge key={s} label={s} color={COLORS.success} />
          ))}
        </View>
      ) : null}

      <View style={styles.btnRow}>
        <Button
          title={following ? 'Following' : 'Follow'}
          variant={following ? 'secondary' : 'outline'}
          small
          onPress={handleFollow}
          style={{ flex: 1 }}
        />
        {isRepMate ? (
          <Button title="Rep Mate" variant="secondary" icon="checkmark" small disabled style={{ flex: 1 }} />
        ) : incomingPending ? (
          <>
            <Button
              title="Accept"
              variant="primary"
              icon="checkmark"
              small
              onPress={() => handleIncomingAction('accept')}
              style={{ flex: 1 }}
            />
            <Button
              title="Decline"
              variant="secondary"
              small
              onPress={() => handleIncomingAction('reject')}
              style={{ flex: 1 }}
            />
          </>
        ) : (
          <Button
            title={requestSent ? 'Requested' : 'Rep Mate'}
            variant={requestSent ? 'secondary' : 'primary'}
            small
            disabled={requestSent}
            onPress={handleRepMate}
            style={{ flex: 1 }}
          />
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: SPACING.md + 2 },
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  username: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  goal: { color: COLORS.textSecondary, fontSize: 12.5, marginTop: 3 },
  sharedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
});
