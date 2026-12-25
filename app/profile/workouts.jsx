import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { api } from '../../services/api';
import { COLORS } from '../../constants/theme';
import { Badge, Button, Card, Input, LoadingView, ScreenContainer, SectionHeader } from '../../components/UI';

export default function WorkoutsJourneyScreen() {
  const [workouts, setWorkouts] = useState([]);
  const [journey, setJourney] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Strength');
  const [duration, setDuration] = useState('30');
  const [milestoneTitle, setMilestoneTitle] = useState('');

  const load = useCallback(async () => {
    try {
      const [wRes, jRes] = await Promise.all([api.get('/workouts'), api.get('/profile/journey')]);
      setWorkouts(wRes.data || []);
      setJourney(jRes.data || []);
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const logWorkout = async () => {
    if (!title.trim()) return Alert.alert('Title required', 'Enter a short workout title.');
    try {
      await api.post('/workouts', {
        title: title.trim(),
        workoutType: type,
        durationMinutes: Math.max(1, parseInt(duration, 10) || 20),
        intensity: 'MODERATE',
      });
      setTitle('');
      await load();
      Alert.alert('Logged!', '+10 REP Score added!');
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const addMilestone = async () => {
    if (!milestoneTitle.trim()) return;
    try {
      await api.post('/profile/journey', { title: milestoneTitle.trim(), milestoneType: 'MILESTONE' });
      setMilestoneTitle('');
      await load();
    } catch (e) { Alert.alert('Error', e.message); }
  };

  if (loading) return <LoadingView message="Loading your journey..." />;

  return (
    <ScreenContainer>
      <Card alt>
        <Text style={styles.heading}>Log a Workout (+10 REP)</Text>
        <Input label="Workout Title" placeholder="e.g., Morning Upper Body" value={title} onChangeText={setTitle} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Type" value={type} onChangeText={setType} style={{ flex: 1 }} />
          <Input label="Minutes" value={duration} onChangeText={setDuration} keyboardType="numeric" style={{ flex: 1 }} />
        </View>
        <Button title="Log Workout" icon="barbell" onPress={logWorkout} />
      </Card>

      <Card>
        <Text style={styles.heading}>Add Journey Milestone</Text>
        <Input placeholder="e.g., Completed my first 5K walk!" value={milestoneTitle} onChangeText={setMilestoneTitle} />
        <Button title="Save Milestone" variant="outline" small onPress={addMilestone} />
      </Card>

      <SectionHeader title={`Workout History (${workouts.length})`} />
      {workouts.map((w) => (
        <Card key={w.id} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>{w.title}</Text>
            <Text style={styles.meta}>{w.workoutDate} · {w.workoutType} · {w.durationMinutes} min</Text>
          </View>
          <Badge label={w.intensity} color={COLORS.accent} />
        </Card>
      ))}

      <SectionHeader title="Fitness Journey Timeline" />
      {journey.map((j) => (
        <Card key={j.id} style={{ padding: 12 }}>
          <Text style={styles.date}>{j.milestoneDate}</Text>
          <Text style={styles.itemTitle}>{j.title}</Text>
          {j.description ? <Text style={styles.meta}>{j.description}</Text> : null}
        </Card>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { color: COLORS.text, fontSize: 15.5, fontWeight: '800', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  itemTitle: { color: COLORS.text, fontSize: 14.5, fontWeight: '700' },
  meta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  date: { color: COLORS.accent, fontSize: 11, fontWeight: '700', marginBottom: 2 },
});
