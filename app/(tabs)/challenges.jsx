import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Button, ChipRow, EmptyState, LoadingView, ScreenContainer } from '../../components/UI';
import ChallengeCard from '../../components/ChallengeCard';

const CHALLENGE_TABS = [
  { key: 'FEATURED', label: 'Featured' },
  { key: 'TRENDING', label: 'Trending' },
  { key: 'MINE', label: 'My Challenges' },
  { key: 'CREATED', label: 'Created by Me' },
  { key: 'GYM', label: 'Gym' },
  { key: 'COMPLETED', label: 'Completed' },
];

export default function ChallengesScreen() {
  const { user, requireAuth } = useAuth();
  const [tab, setTab] = useState('FEATURED');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/challenges?tab=${tab}&size=30`);
      setItems(res.data.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load, user]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenContainer
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={COLORS.accent}
          />
        }
      >
        <View style={styles.heroRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>4 Streak Protection Days</Text>
            <Text style={styles.heroSub}>Per rolling 30 days. Your progress is safe forever.</Text>
          </View>
          <Button
            title="Create"
            icon="add"
            small
            onPress={() =>
              requireAuth(() => router.push('/challenge/create'), 'Sign in to create your own fitness challenge.')
            }
          />
        </View>

        <ChipRow items={CHALLENGE_TABS} selected={tab} onSelect={setTab} style={{ marginBottom: 12 }} />

        {!user && (tab === 'MINE' || tab === 'CREATED' || tab === 'COMPLETED') ? (
          <EmptyState
            icon="lock-closed-outline"
            title="Sign in to track your challenges"
            message="Join public challenges, check in daily, and protect your streak with 4 rolling protection days."
            actionLabel="Sign In"
            onAction={() => requireAuth()}
          />
        ) : loading && !refreshing ? (
          <LoadingView message="Loading challenges..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon="trophy-outline"
            title="No challenges here yet"
            message="Start a 7-day push-up or 30-day walking challenge for yourself and friends!"
            actionLabel="Create Challenge"
            onAction={() => requireAuth(() => router.push('/challenge/create'))}
          />
        ) : (
          items.map((c) => <ChallengeCard key={c.id} challenge={c} />)
        )}
      </ScreenContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.cardAlt,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    padding: SPACING.md,
    marginBottom: 12,
  },
  heroTitle: { color: COLORS.accent, fontSize: 14, fontWeight: '800' },
  heroSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
});
