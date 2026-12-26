import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import { pickAndUploadImage } from '../../services/media';
import { resolveMediaUrl } from '../../constants/config';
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
import ChallengeCard from '../../components/ChallengeCard';
import OfferCard from '../../components/OfferCard';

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
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const handleChangeCover = async () => {
    if (uploadingCover) return;
    setUploadingCover(true);
    try {
      const { canceled, media } = await pickAndUploadImage({ quality: 0.8 });
      if (!canceled && media?.url) {
        await api.put('/profile', { coverImageUrl: media.url });
        setProfile((prev) => (prev ? { ...prev, coverImageUrl: media.url } : prev));
        await refreshMe();
      }
    } catch (e) {
      Alert.alert('Cover Photo', e.message || 'Could not update cover photo.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleRemoveCover = async () => {
    if (uploadingCover) return;
    setUploadingCover(true);
    try {
      await api.put('/profile', { coverImageUrl: '' });
      setProfile((prev) => (prev ? { ...prev, coverImageUrl: null } : prev));
      await refreshMe();
    } catch (e) {
      Alert.alert('Cover Photo', e.message || 'Could not remove cover photo.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleChangeAvatar = async () => {
    if (uploadingAvatar) return;
    setUploadingAvatar(true);
    try {
      const { canceled, media } = await pickAndUploadImage({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.78,
      });
      if (!canceled && media?.url) {
        await api.put('/profile', { avatarUrl: media.url });
        setProfile((prev) => (prev ? { ...prev, avatarUrl: media.url } : prev));
        await refreshMe();
      }
    } catch (e) {
      Alert.alert('Profile Photo', e.message || 'Could not update profile photo.');
    } finally {
      setUploadingAvatar(false);
    }
  };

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
  const coverUrl = resolveMediaUrl(p.coverImageUrl || p.gyms?.[0]?.coverImageUrl);
  const myChallenges = p.challenges || [];
  const myOffers = p.offers || [];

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
        <View style={[styles.coverWrap, !coverUrl && styles.coverPlaceholder]}>
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={styles.coverImg} resizeMode="cover" />
          ) : null}
          <View style={styles.coverActions}>
            <TouchableOpacity
              style={styles.coverActionBtn}
              onPress={handleChangeCover}
              disabled={uploadingCover}
              activeOpacity={0.82}
            >
              {uploadingCover ? (
                <ActivityIndicator size="small" color={COLORS.text} />
              ) : (
                <>
                  <Ionicons name="image-outline" size={13} color={COLORS.text} />
                  <Text style={styles.coverActionText}>{coverUrl ? 'Edit Cover' : 'Add Cover'}</Text>
                </>
              )}
            </TouchableOpacity>
            {coverUrl ? (
              <TouchableOpacity
                style={styles.coverIconBtn}
                onPress={handleRemoveCover}
                disabled={uploadingCover}
                activeOpacity={0.82}
              >
                <Ionicons name="close" size={14} color={COLORS.text} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.heroBody}>
          <View style={styles.heroTop}>
            <TouchableOpacity
              style={styles.avatarWrap}
              activeOpacity={0.82}
              onPress={handleChangeAvatar}
              disabled={uploadingAvatar}
            >
              <Avatar name={p.fullName} uri={p.avatarUrl} size={74} accent />
              <View style={styles.cameraBadge}>
                {uploadingAvatar ? (
                  <ActivityIndicator size="small" color={COLORS.accentText} />
                ) : (
                  <Ionicons name="camera" size={13} color={COLORS.accentText} />
                )}
              </View>
            </TouchableOpacity>
            <View style={{ marginLeft: 14, flex: 1, paddingTop: 18 }}>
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
        </View>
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

      {myChallenges.length > 0 ? (
        <>
          <SectionHeader
            title="My Challenges"
            subtitle="Challenges you created"
            actionLabel="Create"
            onAction={() => router.push('/challenge/create')}
          />
          {myChallenges.map((ch) => (
            <ChallengeCard key={ch.id} challenge={ch} />
          ))}
        </>
      ) : null}

      {(isGymOwner || myOffers.length > 0) && myOffers.length > 0 ? (
        <>
          <SectionHeader
            title="My Gym Offers"
            subtitle={p.gyms?.[0]?.name || 'Promotional offers'}
            actionLabel="Manage"
            onAction={() => router.push('/gym/dashboard')}
          />
          {myOffers.map((o) => (
            <OfferCard key={o.id} offer={o} />
          ))}
        </>
      ) : null}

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
        title="Deactivate or Delete Account"
        variant="secondary"
        icon="settings-outline"
        onPress={() => router.push('/profile/edit')}
        style={{ marginTop: 18 }}
      />

      <Button
        title="Sign Out"
        variant="danger"
        icon="log-out-outline"
        onPress={async () => {
          await logout();
          router.replace('/(tabs)');
        }}
        style={{ marginTop: 10 }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroCard: { padding: 0, overflow: 'hidden' },
  coverWrap: {
    width: '100%',
    height: 128,
    position: 'relative',
    backgroundColor: COLORS.secondaryBg,
  },
  coverPlaceholder: {
    backgroundColor: '#0E1611',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  coverActions: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  coverActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(5,7,6,0.78)',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  coverActionText: { color: COLORS.text, fontSize: 11.5, fontWeight: '700' },
  coverIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(5,7,6,0.78)',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBody: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
  },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', marginTop: -26 },
  avatarWrap: { position: 'relative' },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    borderWidth: 2,
    borderColor: COLORS.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
