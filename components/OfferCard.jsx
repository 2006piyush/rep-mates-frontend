import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../services/api';
import { resolveMediaUrl } from '../constants/config';
import { COLORS, RADIUS } from '../constants/theme';
import { Badge, Card } from './UI';
import PostVideo from './PostVideo';

export default function OfferCard({ offer }) {
  const offerImg = resolveMediaUrl(offer.imageUrl);

  const handleOpen = async () => {
    try {
      await api.post(`/offers/${offer.id}/view`);
    } catch {}
    if (offer.gymId) {
      router.push(`/gym/${offer.gymId}`);
    }
  };

  return (
    <Card onPress={handleOpen}>
      <View style={styles.rowBetween}>
        <Badge label="Promotional Offer" color={COLORS.warning} icon="pricetag" />
        <Text style={styles.meta}>{offer.viewCount || 0} views</Text>
      </View>
      <Text style={styles.title}>{offer.title}</Text>
      <Text style={styles.meta}>
        {offer.gymName}
        {offer.gymVerified ? ' ✓' : ''}
        {offer.validUntil ? ` · Valid till ${offer.validUntil}` : ''}
      </Text>
      {offer.description ? <Text style={styles.desc}>{offer.description}</Text> : null}
      {offerImg ? (
        <Image source={{ uri: offerImg }} style={styles.mediaImg} resizeMode="cover" />
      ) : null}
      {offer.videoUrl ? <PostVideo url={offer.videoUrl} /> : null}
      {offer.terms ? <Text style={styles.terms}>Terms: {offer.terms}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginTop: 6 },
  meta: { color: COLORS.textMuted, fontSize: 12, marginTop: 3 },
  desc: { color: COLORS.textSecondary, fontSize: 13.5, marginTop: 6, lineHeight: 19 },
  mediaImg: {
    width: '100%',
    height: 170,
    borderRadius: RADIUS.md,
    marginTop: 10,
    backgroundColor: COLORS.secondaryBg,
  },
  terms: { color: COLORS.textMuted, fontSize: 11.5, marginTop: 6 },
});
