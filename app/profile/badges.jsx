import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/theme';
import { Button, Card, EmptyState, LoadingView, ScreenContainer } from '../../components/UI';
import BadgesSection from '../../components/BadgesSection';

export default function ProfileBadgesScreen() {
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const targetUserId = params.userId || user?.id;
  const isOwnProfile = Boolean(user && (!params.userId || String(user.id) === String(params.userId)));
  const ownerName = params.name || (isOwnProfile ? user?.fullName : '') || '';

  const [badges, setBadges] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    if (!targetUserId) {
      setBadges([]);
      setSummary(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setErrorMsg('');
    try {
      const endpoint = isOwnProfile ? '/profile/badges' : `/users/${targetUserId}/badges`;
      const res = await api.get(endpoint);
      const data = res?.data;
      setBadges(Array.isArray(data?.badges) ? data.badges : []);
      setSummary(data?.summary || null);
    } catch (e) {
      setBadges([]);
      setSummary(null);
      setErrorMsg(e.message || 'Could not load badges.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isOwnProfile, targetUserId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const screenTitle = isOwnProfile
    ? 'My Badges'
    : ownerName
    ? `${ownerName.split(' ')[0]}'s Badges`
    : 'Badges';

  return (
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
      <Stack.Screen options={{ title: screenTitle }} />

      {ownerName && !isOwnProfile ? (
        <Text style={styles.ownerSubtitle}>{ownerName}</Text>
      ) : null}

      {errorMsg ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{errorMsg}</Text>
          <Button
            title="Retry"
            variant="outline"
            small
            onPress={() => {
              setLoading(true);
              load();
            }}
            style={{ marginTop: 10, alignSelf: 'flex-start' }}
          />
        </Card>
      ) : null}

      {loading && !refreshing ? (
        <LoadingView message="Loading badges..." />
      ) : !errorMsg && badges.length === 0 ? (
        <EmptyState
          icon="ribbon-outline"
          title="No badges available yet"
          message="Check back soon for new milestones to unlock."
        />
      ) : !errorMsg ? (
        <BadgesSection
          badges={badges}
          summary={summary}
          isOwnProfile={isOwnProfile}
          ownerName={ownerName}
          title={isOwnProfile ? 'Your Badges' : `${ownerName ? ownerName.split(' ')[0] + "'s " : ''}Badges`}
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  ownerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  errorCard: {
    borderColor: 'rgba(248,113,113,0.45)',
    backgroundColor: 'rgba(248,113,113,0.1)',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    lineHeight: 19,
  },
});
