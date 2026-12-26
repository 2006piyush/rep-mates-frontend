import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { PHILOSOPHY } from '../../constants/config';
import {
  Avatar,
  Badge,
  Button,
  Card,
  LoadingView,
  ScreenContainer,
  SectionHeader,
} from '../../components/UI';
import PostCard from '../../components/PostCard';
import ChallengeCard from '../../components/ChallengeCard';

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning!';
  if (hr < 17) return 'Good afternoon!';
  return 'Good evening!';
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, isGuest, requireAuth, openAuthModal } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [promiseInput, setPromiseInput] = useState('');
  const [savingPromise, setSavingPromise] = useState(false);

  const loadHome = useCallback(async () => {
    try {
      const res = await api.get(user ? '/home' : '/home/public');
      setData(res.data);
    } catch (e) {
      // Keep UI calm on transient errors
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  useFocusEffect(
    useCallback(() => {
      loadHome();
    }, [loadHome])
  );

  const handleSavePromise = async () => {
    if (!requireAuth(null, 'Sign in to create your daily promise.')) return;
    if (!promiseInput.trim()) return;
    setSavingPromise(true);
    try {
      await api.post('/promises', { title: promiseInput.trim() });
      setPromiseInput('');
      await loadHome();
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setSavingPromise(false);
    }
  };

  const handleTogglePromise = async () => {
    if (!data?.todayPromise) return;
    try {
      await api.post(`/promises/${data.todayPromise.id}/toggle`);
      await loadHome();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  if (loading && !data) {
    return <LoadingView message="Loading REP MATES..." />;
  }

  const posts = data?.recentPosts || [];
  const challenges = user ? data?.activeChallenges || [] : data?.featuredChallenges || [];
  const suggested = data?.suggestedRepMates || [];
  const protection = data?.streakProtection;

  return (
    <ScreenContainer
      contentStyle={{ paddingTop: Math.max(insets.top, 14) }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadHome();
          }}
          tintColor={COLORS.accent}
        />
      }
    >
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandMark}>REP MATES</Text>
          <Text style={styles.greeting}>
            {user ? `${getGreeting()} ${user.fullName.split(' ')[0]}` : getGreeting()}
          </Text>
          <Text style={styles.tagline}>Small steps. Stronger you.</Text>
        </View>
        <View style={styles.headerIcons}>
          <TouchableOpacity
            style={styles.iconCircle}
            onPress={() =>
              requireAuth(() => router.push('/post/create'), 'Sign in to share a post with the community.')
            }
          >
            <Ionicons name="add" size={22} color={COLORS.accent} />
          </TouchableOpacity>
          {user ? (
            <TouchableOpacity style={styles.iconCircle} onPress={() => router.push('/notifications')}>
              <Ionicons name="notifications-outline" size={20} color={COLORS.text} />
              {(data?.unreadNotifications || 0) > 0 ? <View style={styles.unreadDot} /> : null}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.signInPill} onPress={() => openAuthModal()}>
              <Text style={styles.signInPillText}>Sign In</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Guest Explore Banner */}
      {isGuest ? (
        <Card alt style={styles.guestBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.guestTitle}>Exploring as Guest</Text>
            <Text style={styles.guestSub}>{PHILOSOPHY}</Text>
          </View>
          <Button title="Join Free" small onPress={() => router.push('/auth/register')} />
        </Card>
      ) : (
        <>
          {/* Today's Activity & Weekly Progress */}
          <Card alt style={styles.statsCard}>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{data?.weeklyActiveDays || 0}</Text>
                <Text style={styles.statLabel}>Active Days</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{data?.weeklyWorkouts || 0}</Text>
                <Text style={styles.statLabel}>Workouts / wk</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: COLORS.accent }]}>
                  {protection?.available ?? 4}/{protection?.limit ?? 4}
                </Text>
                <Text style={styles.statLabel}>Protections</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{data?.user?.repScore ?? user.repScore ?? 0}</Text>
                <Text style={styles.statLabel}>REP Score</Text>
              </View>
            </View>
          </Card>

          {/* Today's Promise */}
          <Card>
            <View style={styles.promiseHeader}>
              <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.accent} />
              <Text style={styles.promiseHeading}>Today's Promise</Text>
              <Badge label="1 small win" color={COLORS.accent} />
            </View>
            {data?.todayPromise ? (
              <TouchableOpacity style={styles.promiseItem} onPress={handleTogglePromise}>
                <Ionicons
                  name={data.todayPromise.completed ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={data.todayPromise.completed ? COLORS.accent : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.promiseText,
                    data.todayPromise.completed && { textDecorationLine: 'line-through', color: COLORS.textSecondary },
                  ]}
                >
                  {data.todayPromise.title}
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.promiseInputRow}>
                <TextInput
                  style={styles.promiseInput}
                  placeholder="e.g., Walk 5,000 steps today"
                  placeholderTextColor={COLORS.textMuted}
                  value={promiseInput}
                  onChangeText={setPromiseInput}
                />
                <Button title="Set" small loading={savingPromise} onPress={handleSavePromise} />
              </View>
            )}
          </Card>
        </>
      )}

      {/* Quick Shortcuts */}
      <View style={styles.shortcutGrid}>
        <TouchableOpacity style={styles.shortcutCard} onPress={() => router.push('/(tabs)/ai-coach')}>
          <Ionicons name="sparkles" size={20} color={COLORS.accent} />
          <Text style={styles.shortcutLabel}>AI Coach</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shortcutCard} onPress={() => router.push('/flex-meal')}>
          <Ionicons name="restaurant" size={20} color={COLORS.warning} />
          <Text style={styles.shortcutLabel}>Flex Meal</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shortcutCard} onPress={() => router.push('/circles')}>
          <Ionicons name="people-circle" size={20} color={COLORS.info} />
          <Text style={styles.shortcutLabel}>Circles</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.shortcutCard} onPress={() => router.push('/rep-mates')}>
          <Ionicons name="heart-half" size={20} color={COLORS.success} />
          <Text style={styles.shortcutLabel}>Rep Mates</Text>
        </TouchableOpacity>
      </View>

      {/* Small Wins / Recent Achievements */}
      {user && data?.recentAchievements?.length > 0 ? (
        <>
          <SectionHeader
            title="Small Wins"
            actionLabel="All badges"
            onAction={() => router.push('/(tabs)/profile')}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
            {data.recentAchievements.map((a) => (
              <View key={a.code} style={styles.winChip}>
                <Ionicons name="trophy" size={14} color={COLORS.accent} />
                <Text style={styles.winChipText}>{a.name}</Text>
              </View>
            ))}
          </ScrollView>
        </>
      ) : null}

      {/* Challenges */}
      <SectionHeader
        title={user && challenges.length > 0 ? 'Active Challenges' : 'Featured Challenges'}
        actionLabel="Explore"
        onAction={() => router.push('/(tabs)/challenges')}
      />
      {challenges.slice(0, 2).map((ch) => (
        <ChallengeCard key={ch.id} challenge={ch} />
      ))}

      {/* Suggested Rep Mates */}
      {suggested.length > 0 ? (
        <>
          <SectionHeader
            title="Suggested Rep Mates"
            subtitle="Find people who move like you"
            actionLabel="See all"
            onAction={() => router.push('/rep-mates')}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 8 }}>
            {suggested.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={styles.mateChip}
                onPress={() => router.push(`/profile/${p.id}`)}
              >
                <Avatar name={p.fullName} uri={p.avatarUrl} size={46} accent={p.role === 'GYM_OWNER'} />
                <Text style={styles.mateName} numberOfLines={1}>{p.fullName.split(' ')[0]}</Text>
                <Text style={styles.mateGoal} numberOfLines={1}>{p.fitnessGoal || 'Fitness'}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      ) : null}

      {/* Shared Community Feed Preview */}
      <SectionHeader
        title="Community Pulse"
        subtitle="Fitness Users & Gym Owners together"
        actionLabel="See all"
        onAction={() => router.push('/(tabs)/discover')}
      />
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          onUpdated={(updated) =>
            setData((prev) => ({
              ...prev,
              recentPosts: (prev?.recentPosts || []).map((p) => (p.id === updated.id ? updated : p)),
            }))
          }
          onDeleted={(id) =>
            setData((prev) => ({
              ...prev,
              recentPosts: (prev?.recentPosts || []).filter((p) => p.id !== id),
            }))
          }
        />
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  brandMark: { color: COLORS.accent, fontSize: 11.5, fontWeight: '900', letterSpacing: 1.5 },
  greeting: { color: COLORS.text, fontSize: 22, fontWeight: '900', marginTop: 2 },
  tagline: { color: COLORS.textSecondary, fontSize: 13, marginTop: 1 },
  headerIcons: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
  },
  signInPill: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  signInPillText: { color: COLORS.accentText, fontSize: 13, fontWeight: '800' },
  guestBanner: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  guestTitle: { color: COLORS.accent, fontSize: 14, fontWeight: '800' },
  guestSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  statsCard: { paddingVertical: 14, paddingHorizontal: 8 },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  statBox: { alignItems: 'center', flex: 1 },
  statValue: { color: COLORS.text, fontSize: 18, fontWeight: '900' },
  statLabel: { color: COLORS.textMuted, fontSize: 10.5, fontWeight: '600', marginTop: 2 },
  statDivider: { width: 1, height: 28, backgroundColor: COLORS.borderLight },
  promiseHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  promiseHeading: { color: COLORS.text, fontSize: 15, fontWeight: '800', flex: 1 },
  promiseItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  promiseText: { color: COLORS.text, fontSize: 14.5, fontWeight: '600', flex: 1 },
  promiseInputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  promiseInput: {
    flex: 1,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.sm,
    color: COLORS.text,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  shortcutGrid: { flexDirection: 'row', gap: 8, marginBottom: SPACING.md },
  shortcutCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 5,
  },
  shortcutLabel: { color: COLORS.text, fontSize: 11.5, fontWeight: '700' },
  winChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.accentMuted,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  winChipText: { color: COLORS.accent, fontSize: 12.5, fontWeight: '700' },
  mateChip: {
    width: 96,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    alignItems: 'center',
  },
  mateName: { color: COLORS.text, fontSize: 12.5, fontWeight: '700', marginTop: 6 },
  mateGoal: { color: COLORS.textMuted, fontSize: 10.5, marginTop: 2 },
});
