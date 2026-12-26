import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { resolveMediaUrl } from '../../constants/config';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SPACING } from '../../constants/theme';
import { Avatar, Badge, Button, Card, LoadingView, ScreenContainer, SectionHeader } from '../../components/UI';
import PostCard from '../../components/PostCard';
import ChallengeCard from '../../components/ChallengeCard';
import OfferCard from '../../components/OfferCard';
import { BadgesLinkCard } from '../../components/BadgesSection';

export default function PublicProfileScreen() {
  const { id } = useLocalSearchParams();
  const { user, requireAuth } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/users/${id}`);
      setProfile(res.data);
    } catch (e) {
      Alert.alert('Profile', e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading || !profile) return <LoadingView message="Loading profile..." />;

  const isMe = user && String(user.id) === String(profile.id);
  const coverUrl = resolveMediaUrl(profile.coverImageUrl || profile.gyms?.[0]?.coverImageUrl);
  const isGymOwner = profile.role === 'GYM_OWNER' || (profile.gyms || []).length > 0;
  const challenges = profile.challenges || [];
  const offers = profile.offers || [];

  return (
    <ScreenContainer>
      <Card alt style={styles.heroCard}>
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={styles.coverImg} resizeMode="cover" />
        ) : null}
        <View style={styles.heroBody}>
          <View style={[styles.heroTop, coverUrl && { marginTop: -26 }]}>
            <Avatar name={profile.fullName} uri={profile.avatarUrl} size={coverUrl ? 70 : 60} accent />
            <View style={{ marginLeft: 14, flex: 1, paddingTop: coverUrl ? 18 : 0 }}>
              <Text style={styles.name}>{profile.fullName}</Text>
              <Text style={styles.username}>@{profile.username}</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                <Badge label={String(profile.role).replace('_', ' ')} color={COLORS.accent} />
                <Badge label={`REP ${profile.repScore || 0}`} color={COLORS.warning} />
              </View>
            </View>
          </View>
          {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

          <View style={styles.statsRow}>
            <TouchableOpacity
              style={styles.statBtn}
              activeOpacity={0.7}
              onPress={() =>
                router.push(`/profile/connections?userId=${profile.id}&type=followers&name=${encodeURIComponent(profile.fullName || '')}`)
              }
            >
              <Text style={styles.statVal}>{profile.followersCount || 0}</Text>
              <Text style={styles.statLbl}>Followers</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.statBtn}
              activeOpacity={0.7}
              onPress={() =>
                router.push(`/profile/connections?userId=${profile.id}&type=following&name=${encodeURIComponent(profile.fullName || '')}`)
              }
            >
              <Text style={styles.statVal}>{profile.followingCount || 0}</Text>
              <Text style={styles.statLbl}>Following</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.statBtn}
              activeOpacity={0.7}
              onPress={() =>
                router.push(`/profile/connections?userId=${profile.id}&type=rep-mates&name=${encodeURIComponent(profile.fullName || '')}`)
              }
            >
              <Text style={styles.statVal}>{profile.repMatesCount || 0}</Text>
              <Text style={styles.statLbl}>Rep Mates</Text>
            </TouchableOpacity>
          </View>

          {!isMe ? (
            <View style={{ gap: 8, marginTop: 12 }}>
              {profile.pendingRequestReceived && profile.incomingRequestId ? (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button
                    title="Accept Rep Mate"
                    icon="checkmark"
                    small
                    style={{ flex: 1 }}
                    onPress={() =>
                      requireAuth(async () => {
                        try {
                          await api.post(`/rep-mates/requests/${profile.incomingRequestId}/accept`);
                          load();
                        } catch (e) { Alert.alert('Error', e.message); }
                      })
                    }
                  />
                  <Button
                    title="Decline"
                    variant="secondary"
                    icon="close"
                    small
                    style={{ flex: 1 }}
                    onPress={() =>
                      requireAuth(async () => {
                        try {
                          await api.post(`/rep-mates/requests/${profile.incomingRequestId}/reject`);
                          load();
                        } catch (e) { Alert.alert('Error', e.message); }
                      })
                    }
                  />
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button
                  title={profile.isFollowing ? 'Following' : 'Follow'}
                  variant={profile.isFollowing ? 'secondary' : 'outline'}
                  small
                  style={{ flex: 1 }}
                  onPress={() =>
                    requireAuth(async () => {
                      await api.post(`/users/${profile.id}/follow`);
                      load();
                    })
                  }
                />
                {profile.isRepMate ? (
                  <Button title="Rep Mates ✓" variant="secondary" disabled small style={{ flex: 1 }} />
                ) : profile.pendingRequestSent ? (
                  <Button title="Requested" variant="secondary" disabled small style={{ flex: 1 }} />
                ) : !profile.pendingRequestReceived ? (
                  <Button
                    title="Add Rep Mate"
                    small
                    style={{ flex: 1 }}
                    onPress={() =>
                      requireAuth(async () => {
                        try {
                          await api.post('/rep-mates/requests', { receiverId: profile.id });
                          load();
                        } catch (e) { Alert.alert('Notice', e.message); }
                      })
                    }
                  />
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </Card>

      {/* Badges Entry Button (tapping opens dedicated badges screen) */}
      <BadgesLinkCard
        badges={profile.badges || []}
        summary={profile.badgesSummary}
        subtitle={`Tap to view ${profile.fullName ? profile.fullName.split(' ')[0] + "'s" : 'member'} unlocked & locked badges`}
        onPress={() =>
          router.push(`/profile/badges?userId=${profile.id}&name=${encodeURIComponent(profile.fullName || '')}`)
        }
      />

      {profile.progressPrivate ? (
        <Card><Text style={styles.meta}>This member keeps their detailed workout & journey timeline private.</Text></Card>
      ) : profile.journey?.length > 0 ? (
        <>
          <SectionHeader title="Fitness Journey" />
          <Card>
            {profile.journey.map((j) => (
              <View key={j.id} style={styles.jRow}>
                <Text style={styles.jDate}>{j.milestoneDate}</Text>
                <Text style={styles.jTitle}>{j.title}</Text>
                {j.description ? <Text style={styles.meta}>{j.description}</Text> : null}
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {challenges.length > 0 ? (
        <>
          <SectionHeader
            title="Challenges"
            subtitle={`Created by ${profile.fullName}`}
          />
          {challenges.map((ch) => (
            <ChallengeCard key={ch.id} challenge={ch} />
          ))}
        </>
      ) : null}

      {isGymOwner && offers.length > 0 ? (
        <>
          <SectionHeader
            title="Gym Offers"
            subtitle={profile.gyms?.[0]?.name || 'Promotional deals'}
            actionLabel={profile.gyms?.[0]?.id ? 'View Gym' : undefined}
            onAction={profile.gyms?.[0]?.id ? () => router.push(`/gym/${profile.gyms[0].id}`) : undefined}
          />
          {offers.map((o) => (
            <OfferCard key={o.id} offer={o} />
          ))}
        </>
      ) : null}

      <SectionHeader title="Community Posts" />
      {(profile.posts || []).map((p) => (
        <PostCard key={p.id} post={p} onUpdated={load} />
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroCard: { padding: 0, overflow: 'hidden' },
  coverImg: { width: '100%', height: 132, backgroundColor: COLORS.secondaryBg },
  heroBody: { padding: SPACING.lg },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start' },
  name: { color: COLORS.text, fontSize: 19, fontWeight: '900' },
  username: { color: COLORS.textSecondary, fontSize: 13 },
  bio: { color: COLORS.textSecondary, fontSize: 13.5, marginTop: 12, lineHeight: 19 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  statBtn: { alignItems: 'center', paddingVertical: 4, paddingHorizontal: 10 },
  statVal: { color: COLORS.text, fontSize: 16, fontWeight: '900' },
  statLbl: { color: COLORS.accent, fontSize: 11, fontWeight: '600', marginTop: 2 },
  meta: { color: COLORS.textMuted, fontSize: 12.5 },
  jRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  jDate: { color: COLORS.accent, fontSize: 11, fontWeight: '700' },
  jTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700', marginTop: 2 },
});
