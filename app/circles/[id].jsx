import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/theme';
import { Avatar, Badge, Button, Card, Input, LoadingView, ScreenContainer, SectionHeader } from '../../components/UI';

export default function CircleDetailScreen() {
  const { id } = useLocalSearchParams();
  const { requireAuth } = useAuth();
  const [circle, setCircle] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/circles/${id}`);
      setCircle(res.data);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const handleJoin = async () => {
    if (!requireAuth(null, 'Sign in to join this Progress Circle.')) return;
    try {
      const res = await api.post(`/circles/${id}/join`);
      setCircle(res.data);
    } catch (e) {
      Alert.alert('Could not join', e.message);
    }
  };

  const handleCheckIn = async () => {
    if (!message.trim()) return;
    try {
      await api.post(`/circles/${id}/check-ins`, { message: message.trim() });
      setMessage('');
      await load();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const handleEncourage = async (checkInId) => {
    try {
      await api.post(`/circles/${id}/check-ins/${checkInId}/encourage`);
      await load();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  if (loading || !circle) return <LoadingView message="Loading circle..." />;

  return (
    <ScreenContainer>
      <Card alt>
        <Text style={styles.title}>{circle.name}</Text>
        <Text style={styles.desc}>{circle.description}</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
          <Badge label={`${circle.memberCount}/${circle.maxMembers} members`} color={COLORS.info} />
          {circle.inviteCode ? <Badge label={`Invite: ${circle.inviteCode}`} color={COLORS.accent} /> : null}
        </View>
        {!circle.joined ? (
          <Button title="Join Circle" icon="people" onPress={handleJoin} style={{ marginTop: 12 }} />
        ) : null}
      </Card>

      <SectionHeader title="Members" />
      <Card>
        {(circle.members || []).map((m) => (
          <View key={m.userId} style={styles.memberRow}>
            <Avatar name={m.fullName} uri={m.avatarUrl} size={34} />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={styles.mName}>{m.fullName}</Text>
              <Text style={styles.mUser}>@{m.username}</Text>
            </View>
            <Badge label={m.role} color={m.role === 'OWNER' ? COLORS.accent : COLORS.textSecondary} />
          </View>
        ))}
      </Card>

      {circle.joined ? (
        <Card>
          <Input
            label="Daily Circle Check-in"
            placeholder="Share a quick win with your circle..."
            value={message}
            onChangeText={setMessage}
          />
          <Button title="Post Update" small onPress={handleCheckIn} />
        </Card>
      ) : null}

      <SectionHeader title="Circle Activity" />
      {(circle.checkIns || []).map((ci) => (
        <Card key={ci.id}>
          <View style={styles.memberRow}>
            <Avatar name={ci.fullName} uri={ci.avatarUrl} size={32} />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={styles.mName}>{ci.fullName}</Text>
              <Text style={styles.mUser}>{ci.checkInDate}</Text>
            </View>
            {circle.joined ? (
              <Button
                title={`👏 ${ci.encouragements || 0}`}
                variant="outline"
                small
                onPress={() => handleEncourage(ci.id)}
              />
            ) : (
              <Badge label={`👏 ${ci.encouragements || 0}`} color={COLORS.accent} />
            )}
          </View>
          <Text style={styles.ciMsg}>{ci.message}</Text>
        </Card>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { color: COLORS.text, fontSize: 20, fontWeight: '900' },
  desc: { color: COLORS.textSecondary, fontSize: 13.5, marginTop: 6, lineHeight: 19 },
  memberRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 5 },
  mName: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  mUser: { color: COLORS.textMuted, fontSize: 11.5 },
  ciMsg: { color: COLORS.text, fontSize: 14, marginTop: 8, lineHeight: 20 },
});
