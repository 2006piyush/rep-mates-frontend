import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../services/api';
import { resolveMediaUrl } from '../../constants/config';
import { useAuth } from '../../context/AuthContext';
import { COLORS, POST_CATEGORIES, RADIUS, SPACING } from '../../constants/theme';
import { Avatar, Badge, Card, ChipRow, EmptyState, LoadingView, ScreenContainer } from '../../components/UI';
import PostCard from '../../components/PostCard';
import PostVideo from '../../components/PostVideo';
import UserCard from '../../components/UserCard';
import ChallengeCard from '../../components/ChallengeCard';

const DISCOVER_TABS = [
  { key: 'COMMUNITY', label: 'Community' },
  { key: 'PEOPLE', label: 'People' },
  { key: 'GYMS', label: 'Gyms' },
  { key: 'OFFERS', label: 'Offers' },
  { key: 'CHALLENGES', label: 'Challenges' },
];

export default function DiscoverScreen() {
  const { requireAuth } = useAuth();
  const [tab, setTab] = useState('COMMUNITY');
  const [query, setQuery] = useState('');
  const [postCat, setPostCat] = useState('ALL');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const qEnc = encodeURIComponent(query.trim());
      if (tab === 'COMMUNITY') {
        const res = await api.get(`/posts?category=${postCat}&q=${qEnc}&size=25`);
        setItems(res.data.items || []);
      } else if (tab === 'PEOPLE') {
        const res = await api.get(`/users/discover?q=${qEnc}&size=25`);
        setItems(res.data.items || []);
      } else if (tab === 'GYMS') {
        const res = await api.get(`/gyms?q=${qEnc}&size=25`);
        setItems(res.data.items || []);
      } else if (tab === 'OFFERS') {
        const res = await api.get(`/offers?q=${qEnc}&size=25`);
        setItems(res.data.items || []);
      } else {
        const res = await api.get(`/challenges?tab=ALL&q=${qEnc}&size=25`);
        setItems(res.data.items || []);
      }
    } catch {
      if (!silent) setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tab, query, postCat]);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load(true);
    }, [load])
  );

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
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search ${tab.toLowerCase()}...`}
            placeholderTextColor={COLORS.textMuted}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={load}
            returnKeyType="search"
          />
          {query ? (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ChipRow items={DISCOVER_TABS} selected={tab} onSelect={setTab} style={{ marginBottom: 8 }} />

        {tab === 'COMMUNITY' ? (
          <ChipRow items={POST_CATEGORIES} selected={postCat} onSelect={setPostCat} style={{ marginBottom: 10 }} />
        ) : null}

        {loading && !refreshing ? (
          <LoadingView message={`Exploring ${tab.toLowerCase()}...`} />
        ) : items.length === 0 ? (
          <EmptyState icon="compass-outline" title="Nothing found yet" message="Try another search or category." />
        ) : tab === 'COMMUNITY' ? (
          items.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onUpdated={(u) => setItems((prev) => prev.map((x) => (x.id === u.id ? u : x)))}
              onDeleted={(id) => setItems((prev) => prev.filter((x) => x.id !== id))}
            />
          ))
        ) : tab === 'PEOPLE' ? (
          items.map((p) => <UserCard key={p.id} person={p} onRefresh={load} />)
        ) : tab === 'GYMS' ? (
          items.map((g) => {
            const cover = resolveMediaUrl(g.coverImageUrl);
            return (
              <Card key={g.id} onPress={() => router.push(`/gym/${g.id}`)}>
                {cover ? (
                  <Image source={{ uri: cover }} style={styles.mediaThumb} resizeMode="cover" />
                ) : null}
                <View style={styles.gymRow}>
                  <Avatar name={g.name} uri={g.logoUrl} size={42} accent={g.verified} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.gymName}>{g.name}</Text>
                      <Badge
                        label={g.verified ? 'Verified' : g.verificationStatus}
                        icon={g.verified ? 'checkmark-circle' : 'time-outline'}
                        color={g.verified ? COLORS.accent : COLORS.warning}
                      />
                    </View>
                    <Text style={styles.meta}>
                      {g.gymType || 'Fitness Studio'}
                      {g.city ? ` · ${g.city}` : ''}
                    </Text>
                  </View>
                </View>
                <Text style={styles.desc} numberOfLines={2}>{g.description}</Text>
              </Card>
            );
          })
        ) : tab === 'OFFERS' ? (
          items.map((o) => {
            const offerImg = resolveMediaUrl(o.imageUrl);
            return (
              <Card
                key={o.id}
                onPress={async () => {
                  try { await api.post(`/offers/${o.id}/view`); } catch {}
                  router.push(`/gym/${o.gymId}`);
                }}
              >
                <View style={styles.rowBetween}>
                  <Badge label="Promotional Offer" color={COLORS.warning} icon="pricetag" />
                  <Text style={styles.meta}>{o.viewCount || 0} views</Text>
                </View>
                <Text style={styles.gymName}>{o.title}</Text>
                <Text style={styles.meta}>
                  {o.gymName}
                  {o.gymVerified ? ' ✓' : ''}
                  {o.validUntil ? ` · Valid till ${o.validUntil}` : ''}
                </Text>
                <Text style={styles.desc}>{o.description}</Text>
                {offerImg ? (
                  <Image source={{ uri: offerImg }} style={styles.mediaThumbBottom} resizeMode="cover" />
                ) : null}
                {o.videoUrl ? <PostVideo url={o.videoUrl} /> : null}
              </Card>
            );
          })
        ) : (
          items.map((c) => <ChallengeCard key={c.id} challenge={c} />)
        )}
      </ScreenContainer>

      {tab === 'COMMUNITY' ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => requireAuth(() => router.push('/post/create'), 'Sign in to share a post with the community.')}
        >
          <Ionicons name="add" size={26} color={COLORS.accentText} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryBg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  searchInput: { flex: 1, color: COLORS.text, paddingVertical: 10, paddingHorizontal: 8, fontSize: 14.5 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  gymRow: { flexDirection: 'row', alignItems: 'center' },
  mediaThumb: {
    width: '100%',
    height: 140,
    borderRadius: RADIUS.md,
    marginBottom: 10,
    backgroundColor: COLORS.secondaryBg,
  },
  mediaThumbBottom: {
    width: '100%',
    height: 160,
    borderRadius: RADIUS.md,
    marginTop: 10,
    backgroundColor: COLORS.secondaryBg,
  },
  gymName: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginTop: 6, flex: 1 },
  meta: { color: COLORS.textMuted, fontSize: 12, marginTop: 3 },
  desc: { color: COLORS.textSecondary, fontSize: 13, marginTop: 6, lineHeight: 19 },
  fab: {
    position: 'absolute',
    bottom: 18,
    right: 18,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
});
