import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import {
  Avatar,
  Badge,
  Button,
  Card,
  LoadingView,
  ProgressBar,
  ScreenContainer,
  SectionHeader,
} from '../../components/UI';

export default function ChallengeDetailScreen() {
  const { id } = useLocalSearchParams();
  const { user, requireAuth } = useAuth();
  const [challenge, setChallenge] = useState(null);
  const [progress, setProgress] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState(null);

  const load = useCallback(async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        api.get(`/challenges/${id}`),
        api.get(`/challenges/${id}/participants`),
      ]);
      setChallenge(cRes.data);
      setParticipants(pRes.data || []);
      if (user && cRes.data.joined) {
        try {
          const prog = await api.get(`/challenges/${id}/progress`);
          setProgress(prog.data);
        } catch {}
      } else {
        setProgress(null);
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleJoin = async () => {
    if (!requireAuth(null, 'Sign in to join this challenge and track your streak.')) return;
    setSubmitting(true);
    try {
      await api.post(`/challenges/${id}/join`, {});
      await load();
    } catch (e) {
      Alert.alert('Could not join', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckIn = async () => {
    if (!requireAuth()) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/challenges/${id}/check-ins`, { note: 'Checked in from app!' });
      setProgress(res.data);
      setBanner(res.message || res.data?.statusMessage || 'Checked in!');
      await load();
    } catch (e) {
      Alert.alert('Check-in', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeave = async () => {
    try {
      await api.post(`/challenges/${id}/leave`);
      await load();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  if (loading || !challenge) return <LoadingView message="Loading challenge..." />;

  return (
    <ScreenContainer>
      <Card alt>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          <Badge label={challenge.category} color={COLORS.accent} />
          <Badge label={challenge.difficulty} color={COLORS.textSecondary} />
          {challenge.gymChallenge ? (
            <Badge
              label={challenge.gymName || 'Gym Challenge'}
              icon={challenge.gymVerified ? 'checkmark-circle' : 'business'}
              color={COLORS.info}
            />
          ) : null}
        </View>
        <Text style={styles.title}>{challenge.title}</Text>
        <Text style={styles.desc}>{challenge.description}</Text>

        <View style={styles.infoBox}>
          <Text style={styles.infoRow}>🎯 Target: {challenge.targetDescription}</Text>
          <Text style={styles.infoRow}>📅 {challenge.startDate} → {challenge.endDate} ({challenge.durationDays} days)</Text>
          <Text style={styles.infoRow}>👥 {challenge.participantCount} participants · Organized by {challenge.creatorName}</Text>
          {challenge.rewardDescription ? <Text style={styles.infoRow}>🎁 Reward: {challenge.rewardDescription}</Text> : null}
          {challenge.promoOffer ? <Text style={styles.infoRow}>🏷 Offer: {challenge.promoOffer}</Text> : null}
        </View>

        {!challenge.joined ? (
          <Button title="Join Challenge" icon="flash" loading={submitting} onPress={handleJoin} style={{ marginTop: 12 }} />
        ) : (
          <View style={{ gap: 8, marginTop: 12 }}>
            <Button
              title={progress?.checkedInToday ? 'Checked In Today!' : 'Check In for Today (+5 REP)'}
              icon={progress?.checkedInToday ? 'checkmark-circle' : 'add-circle'}
              disabled={Boolean(progress?.checkedInToday)}
              loading={submitting}
              onPress={handleCheckIn}
            />
            <Button title="Leave Challenge (Progress stays safe)" variant="ghost" small onPress={handleLeave} />
          </View>
        )}
      </Card>

      {banner ? (
        <Card style={styles.bannerCard}>
          <Ionicons name="shield-checkmark" size={20} color={COLORS.accent} />
          <Text style={styles.bannerText}>{banner}</Text>
        </Card>
      ) : null}

      {/* Streak Protection & Permanent Progress */}
      {progress ? (
        <Card>
          <Text style={styles.cardHeading}>Your Progress & Streak Protection</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: COLORS.accent }]}>{progress.currentStreak}</Text>
              <Text style={styles.statLbl}>Current Streak</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statVal}>{progress.longestStreak}</Text>
              <Text style={styles.statLbl}>Longest Streak</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statVal}>{progress.completedChallengeDays}</Text>
              <Text style={styles.statLbl}>Active Days</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: COLORS.info }]}>
                {progress.availableProtectionDays}/{progress.protectionLimit}
              </Text>
              <Text style={styles.statLbl}>Protections Left</Text>
            </View>
          </View>

          <View style={{ marginTop: 12 }}>
            <Text style={styles.meta}>
              Completion: {progress.completionPercent}% · Protected missed days: {progress.protectedMissedDays}
            </Text>
            <ProgressBar percent={progress.completionPercent} style={{ marginTop: 6 }} />
          </View>

          <Text style={styles.ruleNote}>
            Every user gets 4 Streak Protection Days per rolling 30-day window. Protected days preserve your streak but never count as active workout days. Your cumulative progress and badges are permanent!
          </Text>

          <View style={styles.milestoneRow}>
            {(progress.milestones || []).map((m) => (
              <Badge
                key={m.days}
                label={`${m.days}d`}
                icon={m.achieved ? 'checkmark-circle' : 'ellipse-outline'}
                color={m.achieved ? COLORS.accent : COLORS.textMuted}
              />
            ))}
          </View>
        </Card>
      ) : null}

      <SectionHeader title={`Participants (${participants.length})`} />
      {participants.map((p) => (
        <Card key={p.userId} style={styles.partRow} onPress={() => router.push(`/profile/${p.userId}`)}>
          <Avatar name={p.fullName} uri={p.avatarUrl} size={38} />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={styles.partName}>{p.fullName}</Text>
            <Text style={styles.meta}>
              {p.completedDays} active days · {p.currentStreak} streak
            </Text>
          </View>
          <Badge label={`${p.completionPercent}%`} color={COLORS.accent} />
        </Card>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { color: COLORS.text, fontSize: 21, fontWeight: '900', marginTop: 10 },
  desc: { color: COLORS.textSecondary, fontSize: 13.5, lineHeight: 20, marginTop: 6 },
  infoBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryBg,
    gap: 5,
  },
  infoRow: { color: COLORS.text, fontSize: 12.5, lineHeight: 18 },
  bannerCard: { flexDirection: 'row', alignItems: 'center', gap: 10, borderColor: COLORS.accentBorder, backgroundColor: COLORS.accentMuted },
  bannerText: { color: COLORS.accent, fontSize: 13, fontWeight: '700', flex: 1 },
  cardHeading: { color: COLORS.text, fontSize: 15.5, fontWeight: '800', marginBottom: 12 },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  statCell: { alignItems: 'center' },
  statVal: { color: COLORS.text, fontSize: 22, fontWeight: '900' },
  statLbl: { color: COLORS.textMuted, fontSize: 10.5, marginTop: 2 },
  meta: { color: COLORS.textSecondary, fontSize: 12 },
  ruleNote: { color: COLORS.textMuted, fontSize: 11.5, lineHeight: 17, marginTop: 10 },
  milestoneRow: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  partRow: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  partName: { color: COLORS.text, fontSize: 14.5, fontWeight: '700' },
});
