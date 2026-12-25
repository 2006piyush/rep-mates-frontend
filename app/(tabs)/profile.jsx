import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingView,
  ScreenContainer,
  SectionHeader,
} from '../../components/UI';

function MenuRow({ icon, label, sub, onPress, color = COLORS.accent }) {
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.menuIcon, { backgroundColor: color + '1A' }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.menuLabel}>{label}</Text>
        {sub ? <Text style={styles.menuSub}>{sub}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
}

export default function ProfileTabScreen() {
  const { user, isGuest, isGymOwner, isAdmin, logout, refreshMe } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.get('/profile');
      setProfile(res.data);
    } catch {}
    finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (isGuest) {
    return (
      <ScreenContainer contentStyle={{ justifyContent: 'center', flexGrow: 1 }}>
        <EmptyState
          icon="person-circle-outline"
          title="Your Fitness. Your People. Your Progress."
          message="Create a free REP MATES account to save workouts, build streaks with 4 rolling protection days, earn permanent badges, and connect with Rep Mates."
          actionLabel="Sign In"
          onAction={() => router.push('/auth/login')}
        />
        <Button
          title="Create Account"
          variant="outline"
          onPress={() => router.push('/auth/register')}
          style={{ marginTop: 8 }}
        />
      </ScreenContainer>
    );
  }

  if (loading && !profile) {
    return <LoadingView message="Loading your profile..." />;
  }

  const p = profile || user;

  return (
    <ScreenContainer
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            refreshMe();
            load();
          }}
          tintColor={COLORS.accent}
        />
      }
    >
      <Card alt style={styles.heroCard}>
        <View style={styles.heroTop}>
          <Avatar name={p.fullName} size={64} accent />
          <View style={{ marginLeft: 14, flex: 1 }}>
            <Text style={styles.name}>{p.fullName}</Text>
            <Text style={styles.username}>@{p.username}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
              <Badge label={String(p.role || 'FITNESS_USER').replace('_', ' ')} color={COLORS.accent} />
              <Badge label={`REP ${p.repScore || 0}`} icon="flash" color={COLORS.warning} />
            </View>
          </View>
        </View>
        {p.bio ? <Text style={styles.bio}>{p.bio}</Text> : null}

        <View style={styles.statsRow}>
          <TouchableOpacity
            style={styles.statItem}
            activeOpacity={0.7}
            onPress={() =>
              router.push(`/profile/connections?userId=${p.id}&type=followers&name=${encodeURIComponent(p.fullName || '')}`)
            }
          >
            <Text style={styles.statVal}>{p.followersCount ?? 0}</Text>
            <Text style={styles.statLbl}>Followers</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.statItem}
            activeOpacity={0.7}
            onPress={() =>
              router.push(`/profile/connections?userId=${p.id}&type=following&name=${encodeURIComponent(p.fullName || '')}`)
            }
          >
            <Text style={styles.statVal}>{p.followingCount ?? 0}</Text>
            <Text style={styles.statLbl}>Following</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.statItem}
            activeOpacity={0.7}
            onPress={() => router.push('/rep-mates?tab=MATES')}
          >
            <Text style={styles.statVal}>{p.repMatesCount ?? 0}</Text>
            <Text style={styles.statLbl}>Rep Mates</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.statItem}
            activeOpacity={0.7}
            onPress={() => router.push('/profile/workouts')}
          >
            <Text style={styles.statVal}>{p.totalWorkouts ?? 0}</Text>
            <Text style={styles.statLbl}>Workouts</Text>
          </TouchableOpacity>
        </View>

        <Button
          title="Edit Profile & Preferences"
          variant="outline"
          icon="create-outline"
          small
          onPress={() => router.push('/profile/edit')}
          style={{ marginTop: 14 }}
        />
      </Card>

      {/* Role Dashboards */}
      {(isGymOwner || isAdmin) ? (
        <Card>
          {isGymOwner || isAdmin ? (
            <MenuRow
              icon="business"
              label="Gym Owner Dashboard"
              sub="Manage gym profile, offers, announcements & analytics"
              onPress={() => router.push('/gym/dashboard')}
              color={COLORS.info}
            />
          ) : null}
          {isAdmin ? (
            <MenuRow
              icon="shield-checkmark"
              label="Admin Moderation Panel"
              sub="Verify gyms, review reports & manage accounts"
              onPress={() => router.push('/admin')}
              color={COLORS.warning}
            />
          ) : null}
        </Card>
      ) : null}

      {/* Core Tools */}
      <Card>
        <MenuRow
          icon="barbell"
          label="Workouts & Fitness Journey"
          sub="Log workouts & record permanent milestones"
          onPress={() => router.push('/profile/workouts')}
        />
        <MenuRow
          icon="restaurant"
          label="Flex Meal Planner"
          sub="One guilt-free planned meal per rolling 7 days"
          onPress={() => router.push('/flex-meal')}
          color={COLORS.warning}
        />
        <MenuRow
          icon="people"
          label="Rep Mates & Requests"
          sub="Manage mutual accountability connections"
          onPress={() => router.push('/rep-mates')}
          color={COLORS.success}
        />
        <MenuRow
          icon="people-circle"
          label="Progress Circles"
          sub="Small 4–8 member accountability groups"
          onPress={() => router.push('/circles')}
          color={COLORS.info}
        />
      </Card>

      {/* Permanent Badges */}
      <SectionHeader
        title="Permanent Badges"
        subtitle="Earned badges are never lost"
      />
      {(p.achievements || []).length === 0 ? (
        <EmptyState
          icon="ribbon-outline"
          title="Your badge shelf is waiting"
          message="Log your first workout or check in to a challenge to earn First Rep!"
        />
      ) : (
        <View style={styles.badgeGrid}>
          {p.achievements.map((a) => (
            <Card key={a.code} style={styles.badgeCard}>
              <Ionicons name="trophy" size={22} color={COLORS.accent} />
              <Text style={styles.badgeName}>{a.name}</Text>
              <Text style={styles.badgeDesc} numberOfLines={2}>{a.description}</Text>
            </Card>
          ))}
        </View>
      )}

      <Button
        title="Sign Out"
        variant="danger"
        icon="log-out-outline"
        onPress={async () => {
          await logout();
          router.replace('/(tabs)');
        }}
        style={{ marginTop: 18 }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroCard: { padding: SPACING.lg },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  name: { color: COLORS.text, fontSize: 19, fontWeight: '900' },
  username: { color: COLORS.textSecondary, fontSize: 13, marginTop: 1 },
  bio: { color: COLORS.textSecondary, fontSize: 13.5, marginTop: 12, lineHeight: 19 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  statItem: { alignItems: 'center', paddingVertical: 4, paddingHorizontal: 8 },
  statVal: { color: COLORS.text, fontSize: 17, fontWeight: '900' },
  statLbl: { color: COLORS.accent, fontSize: 11, fontWeight: '600', marginTop: 2 },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  menuIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { color: COLORS.text, fontSize: 14.5, fontWeight: '700' },
  menuSub: { color: COLORS.textMuted, fontSize: 11.5, marginTop: 1 },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badgeCard: { width: '48%', padding: 12, marginBottom: 4 },
  badgeName: { color: COLORS.text, fontSize: 13.5, fontWeight: '800', marginTop: 6 },
  badgeDesc: { color: COLORS.textMuted, fontSize: 11, marginTop: 3 },
});
