import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/theme';
import { Button, Card, ChipRow, EmptyState, LoadingView, ScreenContainer } from '../../components/UI';
import UserCard from '../../components/UserCard';

const CONNECTION_TABS = [
  { key: 'followers', label: 'Followers' },
  { key: 'following', label: 'Following' },
  { key: 'rep-mates', label: 'Rep Mates' },
];

export default function ConnectionsScreen() {
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const targetUserId = params.userId || user?.id;
  const paramType = CONNECTION_TABS.some((t) => t.key === params.type) ? params.type : 'followers';
  const [type, setType] = useState(paramType);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setType(paramType);
  }, [paramType]);

  const load = useCallback(async () => {
    if (!targetUserId) {
      setItems([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/users/${targetUserId}/${type}`);
      const list = Array.isArray(res?.data) ? res.data : [];
      setItems(list);
    } catch (e) {
      setItems([]);
      setErrorMsg(
        e.status === 404
          ? 'Could not find this endpoint. Please restart your Spring Boot backend to load the latest updates.'
          : e.message || 'Could not load connections.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [targetUserId, type]);

  useEffect(() => {
    load();
  }, [load]);

  const emptyCopy =
    type === 'followers'
      ? 'No followers yet.'
      : type === 'following'
      ? 'Not following anyone yet.'
      : 'No Rep Mates connected yet.';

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
      {params.name ? <Text style={styles.subtitle}>{params.name}</Text> : null}
      <ChipRow
        items={CONNECTION_TABS}
        selected={type}
        onSelect={setType}
        style={{ marginBottom: 12 }}
      />

      {errorMsg ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{errorMsg}</Text>
          <Button title="Retry" variant="outline" small onPress={load} style={{ marginTop: 10, alignSelf: 'flex-start' }} />
        </Card>
      ) : null}

      {loading && !refreshing ? (
        <LoadingView message={`Loading ${type.replace('-', ' ')}...`} />
      ) : items.length === 0 && !errorMsg ? (
        <EmptyState
          icon={type === 'rep-mates' ? 'heart-half-outline' : 'people-outline'}
          title={emptyCopy}
          message="Discover people who share your goals and stay consistent together."
          actionLabel="Find Rep Mates"
          onAction={() => router.push('/rep-mates')}
        />
      ) : (
        <View>
          {items.map((person) => (
            <UserCard key={person.id} person={person} onRefresh={load} />
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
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
