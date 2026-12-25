import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/theme';
import { Button, Card, ChipRow, Input, ScreenContainer } from '../../components/UI';

function isoPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export default function CreateChallengeScreen() {
  const { isGymOwner } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Consistency');
  const [difficulty, setDifficulty] = useState('BEGINNER');
  const [visibility, setVisibility] = useState('PUBLIC');
  const [startDate, setStartDate] = useState(isoPlus(0));
  const [endDate, setEndDate] = useState(isoPlus(29));
  const [targetDescription, setTargetDescription] = useState('');
  const [rules, setRules] = useState('Check in honestly once a day. 4 Streak Protection Days apply per rolling 30 days.');
  const [myGyms, setMyGyms] = useState([]);
  const [gymId, setGymId] = useState(null);
  const [rewardDescription, setRewardDescription] = useState('');
  const [promoOffer, setPromoOffer] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isGymOwner) {
      api.get('/gyms/my').then((r) => setMyGyms(r.data || [])).catch(() => {});
    }
  }, [isGymOwner]);

  const handleCreate = async () => {
    if (!title.trim() || !description.trim() || !targetDescription.trim()) {
      Alert.alert('Missing fields', 'Please enter a title, description, and daily target.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/challenges', {
        title: title.trim(),
        description: description.trim(),
        category,
        difficulty,
        visibility,
        startDate,
        endDate,
        frequency: 'DAILY',
        targetDescription: targetDescription.trim(),
        rules,
        gymId,
        rewardDescription: rewardDescription || null,
        promoOffer: promoOffer || null,
      });
      router.replace(`/challenge/${res.data.id}`);
    } catch (e) {
      Alert.alert('Could not create', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <Card>
        <Input label="Challenge Title" placeholder="e.g., 30-Day Walking Challenge" value={title} onChangeText={setTitle} />
        <Input label="Description" multiline placeholder="What makes this challenge enjoyable?" value={description} onChangeText={setDescription} />
        <Input label="Daily Target" placeholder="e.g., 5,000 steps or 20 min movement" value={targetDescription} onChangeText={setTargetDescription} />

        <Text style={styles.label}>Category</Text>
        <ChipRow items={['Consistency', 'Walking', 'Strength', 'Running', 'Mobility', 'Habit']} selected={category} onSelect={setCategory} style={{ marginBottom: 12 }} />

        <Text style={styles.label}>Difficulty</Text>
        <ChipRow items={['BEGINNER', 'INTERMEDIATE', 'ADVANCED']} selected={difficulty} onSelect={setDifficulty} style={{ marginBottom: 12 }} />

        <Text style={styles.label}>Visibility</Text>
        <ChipRow
          items={isGymOwner ? ['PUBLIC', 'INVITE_ONLY', 'MEMBER_ONLY'] : ['PUBLIC', 'INVITE_ONLY']}
          selected={visibility}
          onSelect={setVisibility}
          style={{ marginBottom: 12 }}
        />

        <Input label="Start Date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} />
        <Input label="End Date (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} />
        <Input label="Rules" multiline value={rules} onChangeText={setRules} />

        {isGymOwner && myGyms.length > 0 ? (
          <>
            <Text style={styles.label}>Link to Gym (optional)</Text>
            <ChipRow
              items={[{ key: null, label: 'Personal' }, ...myGyms.map((g) => ({ key: g.id, label: g.name }))]}
              selected={gymId}
              onSelect={setGymId}
              style={{ marginBottom: 12 }}
            />
            {gymId ? (
              <>
                <Input label="Reward Description (optional)" value={rewardDescription} onChangeText={setRewardDescription} />
                <Input label="Promotional Offer (optional)" value={promoOffer} onChangeText={setPromoOffer} />
              </>
            ) : null}
          </>
        ) : null}

        <Button title="Create Challenge" icon="trophy" loading={loading} onPress={handleCreate} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  label: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 6 },
});
