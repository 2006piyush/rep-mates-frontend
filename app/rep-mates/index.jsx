import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/theme';
import { Avatar, Button, Card, ChipRow, EmptyState, LoadingView, ScreenContainer } from '../../components/UI';
import UserCard from '../../components/UserCard';

export default function RepMatesScreen() {
  const params = useLocalSearchParams();
  const { user, requireAuth } = useAuth();
  const validTabs = ['DISCOVER', 'MATES', 'REQUESTS'];
  const [tab, setTab] = useState(validTabs.includes(params.tab) ? params.tab : 'DISCOVER');
  const [suggested, setSuggested] = useState([]);
  const [mates, setMates] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const disc = await api.get('/users/discover?size=25');
      setSuggested(disc.data.items || []);
      if (user) {
        const [mRes, rRes] = await Promise.all([api.get('/rep-mates'), api.get('/rep-mates/requests')]);
        setMates(mRes.data || []);
        setRequests(rRes.data || { incoming: [], outgoing: [] });
      }
    } catch {}
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const actRequest = async (id, action) => {
    try {
      if (action === 'cancel') await api.del(`/rep-mates/requests/${id}`);
      else await api.post(`/rep-mates/requests/${id}/${action}`);
      await load();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const removeMate = async (otherId) => {
    try {
      await api.del(`/rep-mates/${otherId}`);
      await load();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  return (
    <ScreenContainer>
      <ChipRow
        items={[
          { key: 'DISCOVER', label: 'Find Rep Mates' },
          { key: 'MATES', label: `My Mates (${mates.length})` },
          { key: 'REQUESTS', label: `Requests (${(requests.incoming || []).length})` },
        ]}
        selected={tab}
        onSelect={setTab}
        style={{ marginBottom: 12 }}
      />

      {loading ? (
        <LoadingView message="Finding compatible partners..." />
      ) : tab === 'DISCOVER' ? (
        suggested.map((p) => <UserCard key={p.id} person={p} onRefresh={load} />)
      ) : !user ? (
        <EmptyState
          icon="people-outline"
          title="Sign in to connect with Rep Mates"
          message="Following is one-way; Rep Mates are mutual accountability partners."
          actionLabel="Sign In"
          onAction={() => requireAuth()}
        />
      ) : tab === 'MATES' ? (
        mates.length === 0 ? (
          <EmptyState icon="heart-half-outline" title="No Rep Mates yet" message="Send a request to someone with shared goals!" />
        ) : (
          mates.map((m) => (
            <Card key={m.id} style={styles.row}>
              <Avatar name={m.fullName} uri={m.avatarUrl} size={42} accent />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={styles.name}>{m.fullName}</Text>
                <Text style={styles.meta}>@{m.username} · {m.fitnessGoal || 'Fitness'}</Text>
              </View>
              <Button title="Remove" variant="danger" small onPress={() => removeMate(m.id)} />
            </Card>
          ))
        )
      ) : (
        <>
          <Text style={styles.heading}>Incoming Requests</Text>
          {(requests.incoming || []).length === 0 ? (
            <Text style={styles.emptySmall}>No incoming requests.</Text>
          ) : (
            requests.incoming.map((r) => (
              <Card key={r.id}>
                <Text style={styles.name}>{r.sender.fullName} (@{r.sender.username})</Text>
                <Text style={styles.meta}>{r.message}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <Button title="Accept" small onPress={() => actRequest(r.id, 'accept')} style={{ flex: 1 }} />
                  <Button title="Decline" variant="secondary" small onPress={() => actRequest(r.id, 'reject')} style={{ flex: 1 }} />
                </View>
              </Card>
            ))
          )}
          <Text style={[styles.heading, { marginTop: 16 }]}>Sent Requests</Text>
          {(requests.outgoing || []).length === 0 ? (
            <Text style={styles.emptySmall}>No pending sent requests.</Text>
          ) : (
            requests.outgoing.map((r) => (
              <Card key={r.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{r.receiver.fullName}</Text>
                  <Text style={styles.meta}>Pending...</Text>
                </View>
                <Button title="Cancel" variant="secondary" small onPress={() => actRequest(r.id, 'cancel')} />
              </Card>
            ))
          )}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  meta: { color: COLORS.textSecondary, fontSize: 12.5, marginTop: 2 },
  heading: { color: COLORS.text, fontSize: 15, fontWeight: '800', marginBottom: 8 },
  emptySmall: { color: COLORS.textMuted, fontSize: 13, marginBottom: 8 },
});
