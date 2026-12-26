import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { resolveMediaUrl } from '../../constants/config';
import { COLORS, RADIUS } from '../../constants/theme';
import { Avatar, Badge, Button, Card, LoadingView, ScreenContainer, SectionHeader } from '../../components/UI';
import PostVideo from '../../components/PostVideo';

export default function GymDetailScreen() {
  const { id } = useLocalSearchParams();
  const { user, isAdmin } = useAuth();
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

  const coverUrl = resolveMediaUrl(gym.coverImageUrl);
  const canManage = user && (String(user.id) === String(gym.ownerId) || isAdmin);

  return (
    <ScreenContainer>
      <Card alt>
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={styles.coverImg} resizeMode="cover" />
        ) : null}
        <View style={styles.headerRow}>
          <Avatar name={gym.name} uri={gym.logoUrl} size={56} accent={gym.verified} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Badge
              label={gym.verified ? 'Verified Gym' : `Verification: ${gym.verificationStatus}`}
              icon={gym.verified ? 'checkmark-circle' : 'time-outline'}
              color={gym.verified ? COLORS.accent : COLORS.warning}
            />
            <Text style={styles.title}>{gym.name}</Text>
            <Text style={styles.meta}>{gym.gymType} · {gym.city}</Text>
          </View>
        </View>
        {gym.description ? <Text style={styles.desc}>{gym.description}</Text> : null}

        <View style={styles.details}>
          {gym.address ? <Text style={styles.line}>📍 {gym.address}</Text> : null}
          {gym.openingHours ? <Text style={styles.line}>🕐 {gym.openingHours}</Text> : null}
          {gym.contactPhone ? <Text style={styles.line}>📞 {gym.contactPhone}</Text> : null}
          {gym.contactEmail ? <Text style={styles.line}>✉️ {gym.contactEmail}</Text> : null}
          {gym.facilities ? <Text style={styles.line}>🏋️ {gym.facilities}</Text> : null}
          {gym.website ? <Text style={styles.line}>🌐 {gym.website}</Text> : null}
        </View>

        {canManage ? (
          <Button
            title="Edit Gym Profile"
            variant="outline"
            icon="create-outline"
            small
            onPress={() => router.push('/gym/dashboard')}
            style={{ marginTop: 14 }}
          />
        ) : null}
      </Card>

      <SectionHeader title="Promotional Offers" />
      {(gym.offers || []).length === 0 ? (
        <Card><Text style={styles.meta}>No active offers right now.</Text></Card>
      ) : (
        gym.offers.map((o) => {
          const offerImg = resolveMediaUrl(o.imageUrl);
          return (
            <Card key={o.id}>
              <Badge label="Promotional" color={COLORS.warning} icon="pricetag" />
              <Text style={styles.itemTitle}>{o.title}</Text>
              <Text style={styles.desc}>{o.description}</Text>
              {offerImg ? (
                <Image source={{ uri: offerImg }} style={styles.mediaImg} resizeMode="cover" />
              ) : null}
              {o.videoUrl ? <PostVideo url={o.videoUrl} /> : null}
              {o.terms ? <Text style={styles.terms}>Terms: {o.terms}</Text> : null}
              <Text style={styles.terms}>Valid until: {o.validUntil || 'Ongoing'} · {o.viewCount} views</Text>
            </Card>
          );
        })
      )}

      <SectionHeader title="Announcements & Events" />
      {(gym.announcements || []).length === 0 ? (
        <Card><Text style={styles.meta}>No announcements yet.</Text></Card>
      ) : (
        gym.announcements.map((a) => {
          const annImg = resolveMediaUrl(a.imageUrl);
          return (
            <Card key={a.id}>
              <Badge label={a.announcementType} color={COLORS.info} />
              <Text style={styles.itemTitle}>{a.title}</Text>
              <Text style={styles.desc}>{a.content}</Text>
              {annImg ? (
                <Image source={{ uri: annImg }} style={styles.mediaImg} resizeMode="cover" />
              ) : null}
              {a.videoUrl ? <PostVideo url={a.videoUrl} /> : null}
              {a.eventDate ? <Text style={styles.terms}>Date: {a.eventDate}</Text> : null}
            </Card>
          );
        })
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  coverImg: {
    width: '100%',
    height: 160,
    borderRadius: RADIUS.md,
    marginBottom: 12,
    backgroundColor: COLORS.secondaryBg,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  title: { color: COLORS.text, fontSize: 20, fontWeight: '900', marginTop: 6 },
  meta: { color: COLORS.textMuted, fontSize: 12.5, marginTop: 3 },
  desc: { color: COLORS.textSecondary, fontSize: 13.5, marginTop: 10, lineHeight: 20 },
  details: { marginTop: 12, gap: 5 },
  line: { color: COLORS.text, fontSize: 13 },
  itemTitle: { color: COLORS.text, fontSize: 15.5, fontWeight: '800', marginTop: 6 },
  mediaImg: {
    width: '100%',
    height: 190,
    borderRadius: RADIUS.md,
    marginTop: 10,
    backgroundColor: COLORS.secondaryBg,
  },
  terms: { color: COLORS.textMuted, fontSize: 11.5, marginTop: 6 },
});
