import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/theme';
import { Badge, Button, Card, EmptyState, Input, LoadingView, ScreenContainer } from '../../components/UI';

export default function CirclesScreen() {
  const { requireAuth } = useAuth();
  const [circles, setCircles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [focus, setFocus] = useState('Consistency');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/circles');
      setCircles(res.data || []);
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    if (!requireAuth()) return;
    if (!name.trim()) return Alert.alert('Name required', 'Give your circle a welcoming name.');
    try {
      const res = await api.post('/circles', {
        name: name.trim(),
        description: desc.trim(),
        focusArea: focus,
        maxMembers: 8,
        isPublic: true,
      });
      setName('');
      setDesc('');
      setShowCreate(false);
      router.push(`/circles/${res.data.id}`);
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.topBar}>
        <Text style={styles.sub}>Small accountability groups (4–8 members)</Text>
        <Button
          title={showCreate ? 'Close' : '+ Create'}
          small
          variant={showCreate ? 'secondary' : 'primary'}
          onPress={() => requireAuth(() => setShowCreate((v) => !v), 'Sign in to start a Progress Circle.')}
        />
      </View>

      {showCreate ? (
        <Card alt>
          <Input label="Circle Name" placeholder="e.g., 7 Days of Consistency" value={name} onChangeText={setName} />
          <Input label="Focus Area" value={focus} onChangeText={setFocus} />
          <Input label="Description" multiline value={desc} onChangeText={setDesc} />
          <Button title="Create Circle" onPress={handleCreate} />
        </Card>
      ) : null}

      {loading ? (
        <LoadingView message="Loading circles..." />
      ) : circles.length === 0 ? (
        <EmptyState icon="people-circle-outline" title="No circles yet" message="Start a small accountability circle with friends!" />
      ) : (
        circles.map((c) => (
          <Card key={c.id} onPress={() => router.push(`/circles/${c.id}`)}>
            <View style={styles.rowBetween}>
              <Text style={styles.name}>{c.name}</Text>
              <Badge label={`${c.memberCount}/${c.maxMembers}`} color={COLORS.info} icon="people" />
            </View>
            {c.focusArea ? <Badge label={c.focusArea} color={COLORS.accent} style={{ marginTop: 6 }} /> : null}
            <Text style={styles.desc}>{c.description}</Text>
          </Card>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 10 },
  sub: { color: COLORS.textSecondary, fontSize: 12.5, flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: COLORS.text, fontSize: 16, fontWeight: '800', flex: 1 },
  desc: { color: COLORS.textSecondary, fontSize: 13, marginTop: 8, lineHeight: 19 },
});
