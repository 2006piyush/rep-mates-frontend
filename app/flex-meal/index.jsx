import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SPACING } from '../../constants/theme';
import {
  Badge,
  Button,
  Card,
  ChipRow,
  EmptyState,
  Input,
  LoadingView,
  ScreenContainer,
  SectionHeader,
} from '../../components/UI';

const FREQS = ['WEEKLY', 'BIWEEKLY', 'MONTHLY', 'DISABLED'];

export default function FlexMealScreen() {
  const { user, requireAuth } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [plannedDate, setPlannedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [mealTitle, setMealTitle] = useState('');
  const [diet, setDiet] = useState('Vegetarian');
  const [allergies, setAllergies] = useState('');
  const [cuisine, setCuisine] = useState('Indian & International');

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/flex-meal');
      setData(res.data);
      const p = res.data?.preferences;
      if (p) {
        if (p.dietaryPreference) setDiet(p.dietaryPreference);
        if (p.allergies) setAllergies(p.allergies);
        if (p.cuisinePreferences) setCuisine(p.cuisinePreferences);
      }
    } catch {}
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  if (!user) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="restaurant-outline"
          title="Guilt-Free Flex Meals"
          message="Plan one enjoyed meal per rolling 7 days — never affects REP Score, no starvation or guilt ever."
          actionLabel="Sign In"
          onAction={() => requireAuth()}
        />
      </ScreenContainer>
    );
  }

  if (loading || !data) return <LoadingView message="Loading Flex Meal planner..." />;

  const pref = data.preferences || {};

  const updatePref = async (patch) => {
    try {
      await api.put('/flex-meal/preferences', patch);
      await load();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const handleSchedule = async () => {
    try {
      await api.post('/flex-meal/schedule', {
        plannedDate: plannedDate.trim(),
        mealTitle: mealTitle.trim() || 'Favourite Flex Meal',
      });
      setMealTitle('');
      await load();
      Alert.alert('Planned!', 'Enjoy your Flex Meal mindfully — zero guilt.');
    } catch (e) {
      Alert.alert('Rolling 7-Day Rule', e.message);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await updatePref({ dietaryPreference: diet, allergies, cuisinePreferences: cuisine });
      await api.post('/flex-meal/suggestions');
      await load();
    } catch (e) {
      Alert.alert('AI Suggestions', e.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <ScreenContainer>
      <Card alt>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Flex Meal</Text>
            <Text style={styles.sub}>Enjoy favourites. Keep balance. Zero guilt.</Text>
          </View>
          <Switch
            value={Boolean(pref.enabled)}
            onValueChange={(val) => updatePref({ enabled: val })}
            trackColor={{ true: COLORS.accent, false: COLORS.borderLight }}
            thumbColor={pref.enabled ? COLORS.accentText : COLORS.text}
          />
        </View>
        <Text style={styles.ruleNote}>{data.rollingRuleNote}</Text>
        {data.nextPlannedDate ? (
          <Badge label={`Next Flex Meal: ${data.nextPlannedDate}`} color={COLORS.accent} icon="calendar" style={{ marginTop: 10 }} />
        ) : null}
      </Card>

      <Card>
        <Text style={styles.label}>Frequency</Text>
        <ChipRow
          items={FREQS}
          selected={pref.frequency || 'WEEKLY'}
          onSelect={(f) => updatePref({ frequency: f, enabled: f !== 'DISABLED' })}
          style={{ marginBottom: 12 }}
        />

        <Input label="Plan Date (YYYY-MM-DD)" value={plannedDate} onChangeText={setPlannedDate} />
        <Input label="Meal Idea (e.g., Paneer pizza, Dosa, Biryani)" value={mealTitle} onChangeText={setMealTitle} />
        <Button title="Schedule Flex Meal" icon="calendar" onPress={handleSchedule} />
      </Card>

      <Card>
        <View style={styles.rowBetween}>
          <Text style={styles.heading}>AI Meal Ideas (Gemini)</Text>
          <Badge label={data.geminiConfigured ? 'Live' : 'Key Needed'} color={data.geminiConfigured ? COLORS.success : COLORS.warning} />
        </View>
        <Input label="Dietary Preference" value={diet} onChangeText={setDiet} />
        <Input label="Cuisines" value={cuisine} onChangeText={setCuisine} />
        <Input label="Allergies / Avoid (optional)" value={allergies} onChangeText={setAllergies} />
        <Button
          title="Generate Flex Meal Suggestions"
          variant="outline"
          icon="sparkles"
          loading={generating}
          onPress={handleGenerate}
        />
      </Card>

      {(data.suggestions || []).length > 0 ? (
        <>
          <SectionHeader title="Suggestion History" />
          {data.suggestions.map((s) => (
            <Card key={s.id}>
              <View style={styles.rowBetween}>
                <Text style={styles.mealName}>{s.mealName}</Text>
                <Badge label={s.dietaryTag || 'Flexible'} color={COLORS.warning} />
              </View>
              <Text style={styles.sub}>{s.cuisine}</Text>
              <Text style={styles.desc}>{s.description}</Text>
              {s.balanceTip ? <Text style={styles.tip}>💡 {s.balanceTip}</Text> : null}
            </Card>
          ))}
        </>
      ) : null}

      <SectionHeader title="Schedule History" />
      {(data.schedules || []).length === 0 ? (
        <EmptyState icon="calendar-outline" title="No Flex Meals scheduled yet" message="Plan one enjoyable meal when it fits your week." />
      ) : (
        data.schedules.map((s) => (
          <Card key={s.id}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.mealName}>{s.mealTitle || 'Flex Meal'}</Text>
                <Text style={styles.sub}>{s.plannedDate}</Text>
              </View>
              <Badge
                label={s.status}
                color={s.status === 'COMPLETED' ? COLORS.success : s.status === 'SKIPPED' ? COLORS.textMuted : COLORS.accent}
              />
            </View>
            {s.status === 'PLANNED' || s.status === 'RESCHEDULED' ? (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <Button title="Enjoyed!" small onPress={() => api.post(`/flex-meal/schedule/${s.id}/complete`).then(load)} style={{ flex: 1 }} />
                <Button title="Skip" variant="secondary" small onPress={() => api.post(`/flex-meal/schedule/${s.id}/skip`).then(load)} style={{ flex: 1 }} />
              </View>
            ) : null}
            {!s.sharedPostId && s.status !== 'SKIPPED' ? (
              <Button
                title="Optionally Share to Community"
                variant="ghost"
                icon="share-outline"
                small
                onPress={() =>
                  api.post(`/flex-meal/schedule/${s.id}/share`, {})
                    .then(() => { Alert.alert('Shared!', 'Posted to Nutrition category. Badge unlocked!'); load(); })
                    .catch((e) => Alert.alert('Error', e.message))
                }
                style={{ marginTop: 6 }}
              />
            ) : null}
          </Card>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { color: COLORS.text, fontSize: 20, fontWeight: '900' },
  heading: { color: COLORS.text, fontSize: 15.5, fontWeight: '800', marginBottom: 10 },
  sub: { color: COLORS.textSecondary, fontSize: 12.5, marginTop: 2 },
  ruleNote: { color: COLORS.textMuted, fontSize: 11.5, marginTop: 10, lineHeight: 17 },
  label: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  mealName: { color: COLORS.text, fontSize: 15, fontWeight: '800' },
  desc: { color: COLORS.textSecondary, fontSize: 13, marginTop: 6, lineHeight: 19 },
  tip: { color: COLORS.accent, fontSize: 12, marginTop: 6 },
});
