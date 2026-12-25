import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants/theme';
import { Badge, Card, LoadingView, ScreenContainer, SectionHeader } from '../../components/UI';

export default function GymDetailScreen() {
  const { id } = useLocalSearchParams();
  const [gym, setGym] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/gyms/${id}`);
      setGym(res.data);
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading || !gym) return <LoadingView message="Loading gym..." />;

  return (
    <ScreenContainer>
      <Card alt>
        <Badge
          label={gym.verified ? 'Verified Gym' : `Verification: ${gym.verificationStatus}`}
          icon={gym.verified ? 'checkmark-circle' : 'time-outline'}
          color={gym.verified ? COLORS.accent : COLORS.warning}
        />
        <Text style={styles.title}>{gym.name}</Text>
        <Text style={styles.meta}>{gym.gymType} · {gym.city}</Text>
        <Text style={styles.desc}>{gym.description}</Text>

        <View style={styles.details}>
          {gym.address ? <Text style={styles.line}>📍 {gym.address}</Text> : null}
          {gym.openingHours ? <Text style={styles.line}>🕐 {gym.openingHours}</Text> : null}
          {gym.contactPhone ? <Text style={styles.line}>📞 {gym.contactPhone}</Text> : null}
          {gym.contactEmail ? <Text style={styles.line}>✉️ {gym.contactEmail}</Text> : null}
          {gym.facilities ? <Text style={styles.line}>🏋️ {gym.facilities}</Text> : null}
        </View>
      </Card>

      <SectionHeader title="Promotional Offers" />
      {(gym.offers || []).length === 0 ? (
        <Card><Text style={styles.meta}>No active offers right now.</Text></Card>
      ) : (
        gym.offers.map((o) => (
          <Card key={o.id}>
            <Badge label="Promotional" color={COLORS.warning} icon="pricetag" />
            <Text style={styles.itemTitle}>{o.title}</Text>
            <Text style={styles.desc}>{o.description}</Text>
            {o.terms ? <Text style={styles.terms}>Terms: {o.terms}</Text> : null}
            <Text style={styles.terms}>Valid until: {o.validUntil || 'Ongoing'} · {o.viewCount} views</Text>
          </Card>
        ))
      )}

      <SectionHeader title="Announcements & Events" />
      {(gym.announcements || []).length === 0 ? (
        <Card><Text style={styles.meta}>No announcements yet.</Text></Card>
      ) : (
        gym.announcements.map((a) => (
          <Card key={a.id}>
            <Badge label={a.announcementType} color={COLORS.info} />
            <Text style={styles.itemTitle}>{a.title}</Text>
            <Text style={styles.desc}>{a.content}</Text>
            {a.eventDate ? <Text style={styles.terms}>Date: {a.eventDate}</Text> : null}
          </Card>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { color: COLORS.text, fontSize: 21, fontWeight: '900', marginTop: 8 },
  meta: { color: COLORS.textMuted, fontSize: 12.5, marginTop: 3 },
  desc: { color: COLORS.textSecondary, fontSize: 13.5, marginTop: 8, lineHeight: 20 },
  details: { marginTop: 12, gap: 5 },
  line: { color: COLORS.text, fontSize: 13 },
  itemTitle: { color: COLORS.text, fontSize: 15.5, fontWeight: '800', marginTop: 6 },
  terms: { color: COLORS.textMuted, fontSize: 11.5, marginTop: 6 },
});
