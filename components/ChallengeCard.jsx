import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS, SPACING } from '../constants/theme';
import { Badge, Card, ProgressBar } from './UI';

export default function ChallengeCard({ challenge }) {
  return (
    <Card onPress={() => router.push(`/challenge/${challenge.id}`)} style={styles.card}>
      <View style={styles.topRow}>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
          <Badge label={challenge.category} color={COLORS.accent} />
          <Badge label={challenge.difficulty} color={COLORS.textSecondary} />
          {challenge.gymChallenge ? (
            <Badge
              label={challenge.gymVerified ? 'Verified Gym' : 'Gym Challenge'}
              icon={challenge.gymVerified ? 'checkmark-circle' : 'business'}
              color={COLORS.info}
            />
          ) : null}
        </View>
        {challenge.joined ? <Badge label="Joined" color={COLORS.success} icon="checkmark" /> : null}
      </View>

      <Text style={styles.title}>{challenge.title}</Text>
      <Text style={styles.target} numberOfLines={2}>
        Target: {challenge.targetDescription}
      </Text>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
          <Text style={styles.metaText}>{challenge.durationDays} days</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="people-outline" size={13} color={COLORS.textMuted} />
          <Text style={styles.metaText}>{challenge.participantCount} joined</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="person-outline" size={13} color={COLORS.textMuted} />
          <Text style={styles.metaText}>{challenge.creatorName}</Text>
        </View>
      </View>

      {challenge.joined ? (
        <View style={{ marginTop: 10 }}>
          <View style={styles.progressLabels}>
            <Text style={styles.progressTxt}>
              {challenge.myCompletedDays || 0}/{challenge.durationDays} active days
            </Text>
            <Text style={styles.progressStreak}>
              {challenge.myCurrentStreak || 0} day streak
            </Text>
          </View>
          <ProgressBar percent={challenge.myCompletionPercent || 0} style={{ marginTop: 5 }} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: SPACING.md + 2 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { color: COLORS.text, fontSize: 16.5, fontWeight: '800', marginTop: 10 },
  target: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4, lineHeight: 18 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: COLORS.textMuted, fontSize: 12 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressTxt: { color: COLORS.textSecondary, fontSize: 11.5, fontWeight: '600' },
  progressStreak: { color: COLORS.accent, fontSize: 11.5, fontWeight: '700' },
});
