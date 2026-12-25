import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { api } from '../../services/api';
import { COLORS } from '../../constants/theme';
import { Badge, Button, Card, ChipRow, LoadingView, ScreenContainer } from '../../components/UI';

export default function AdminPanelScreen() {
  const [tab, setTab] = useState('STATS');
  const [stats, setStats] = useState(null);
  const [verifications, setVerifications] = useState([]);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, vRes, rRes, uRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/verifications'),
        api.get('/admin/reports'),
        api.get('/admin/users'),
      ]);
      setStats(sRes.data);
      setVerifications(vRes.data || []);
      setReports(rRes.data || []);
      setUsers(uRes.data || []);
    } catch (e) {
      Alert.alert('Admin Access Required', e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const reviewGym = async (id, decision) => {
    try {
      await api.post(`/admin/verifications/${id}/review`, { decision, notes: `Reviewed as ${decision}` });
      await load();
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const resolveReport = async (id, hideTarget) => {
    try {
      await api.post(`/admin/reports/${id}/resolve?hideTarget=${hideTarget}`, {
        decision: 'RESOLVED',
        notes: hideTarget ? 'Content hidden by admin' : 'Reviewed and kept',
      });
      await load();
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const toggleSuspend = async (u) => {
    try {
      await api.patch(`/admin/users/${u.id}/suspend`, { suspended: !u.suspended, reason: 'Admin moderation action' });
      await load();
    } catch (e) { Alert.alert('Error', e.message); }
  };

  if (loading) return <LoadingView message="Loading Admin Panel..." />;

  return (
    <ScreenContainer>
      <ChipRow
        items={[
          { key: 'STATS', label: 'Overview' },
          { key: 'GYMS', label: `Gyms (${stats?.pendingGyms ?? 0})` },
          { key: 'REPORTS', label: `Reports (${stats?.openReports ?? 0})` },
          { key: 'USERS', label: 'Users' },
        ]}
        selected={tab}
        onSelect={setTab}
        style={{ marginBottom: 12 }}
      />

      {tab === 'STATS' && stats ? (
        <View style={styles.grid}>
          {[
            ['Users', stats.totalUsers],
            ['Fitness Users', stats.fitnessUsers],
            ['Gym Owners', stats.gymOwners],
            ['Posts', stats.totalPosts],
            ['Challenges', stats.totalChallenges],
            ['Verified Gyms', stats.verifiedGyms],
            ['Pending Gyms', stats.pendingGyms],
            ['Open Reports', stats.openReports],
          ].map(([k, v]) => (
            <Card key={k} style={styles.statCard}>
              <Text style={styles.statVal}>{v}</Text>
              <Text style={styles.statLbl}>{k}</Text>
            </Card>
          ))}
        </View>
      ) : tab === 'GYMS' ? (
        verifications.map((v) => (
          <Card key={v.id}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{v.gymName}</Text>
              <Badge label={v.status} color={v.status === 'APPROVED' ? COLORS.accent : v.status === 'REJECTED' ? COLORS.danger : COLORS.warning} />
            </View>
            <Text style={styles.meta}>Owner: {v.ownerName} · {v.gymCity || 'City N/A'}</Text>
            {v.status === 'PENDING' ? (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <Button title="Approve" small onPress={() => reviewGym(v.id, 'APPROVED')} style={{ flex: 1 }} />
                <Button title="Reject" variant="danger" small onPress={() => reviewGym(v.id, 'REJECTED')} style={{ flex: 1 }} />
              </View>
            ) : null}
          </Card>
        ))
      ) : tab === 'REPORTS' ? (
        reports.map((r) => (
          <Card key={r.id}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{r.targetType} #{r.targetId}</Text>
              <Badge label={r.status} color={r.status === 'OPEN' ? COLORS.warning : COLORS.success} />
            </View>
            <Text style={styles.meta}>Reported by @{r.reporterUsername} · {r.reason}</Text>
            {r.status === 'OPEN' ? (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <Button title="Dismiss" variant="secondary" small onPress={() => resolveReport(r.id, false)} style={{ flex: 1 }} />
                <Button title="Hide Content" variant="danger" small onPress={() => resolveReport(r.id, true)} style={{ flex: 1 }} />
              </View>
            ) : null}
          </Card>
        ))
      ) : (
        users.map((u) => (
          <Card key={u.id} style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{u.fullName}</Text>
              <Text style={styles.meta}>@{u.username} · {u.role}</Text>
            </View>
            {u.role !== 'ADMIN' ? (
              <Button
                title={u.suspended ? 'Restore' : 'Suspend'}
                variant={u.suspended ? 'outline' : 'danger'}
                small
                onPress={() => toggleSuspend(u)}
              />
            ) : (
              <Badge label="ADMIN" color={COLORS.accent} />
            )}
          </Card>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '48%', alignItems: 'center', marginBottom: 2 },
  statVal: { color: COLORS.accent, fontSize: 24, fontWeight: '900' },
  statLbl: { color: COLORS.textSecondary, fontSize: 12, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { color: COLORS.text, fontSize: 15, fontWeight: '800' },
  meta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 3 },
});
