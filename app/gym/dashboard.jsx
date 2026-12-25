import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants/theme';
import { Badge, Button, Card, EmptyState, Input, LoadingView, ScreenContainer, SectionHeader } from '../../components/UI';

export default function GymDashboardScreen() {
  const [gyms, setGyms] = useState([]);
  const [selectedGym, setSelectedGym] = useState(null);
  const [dash, setDash] = useState(null);
  const [loading, setLoading] = useState(true);

  const [gymName, setGymName] = useState('');
  const [gymCity, setGymCity] = useState('');
  const [gymDesc, setGymDesc] = useState('');
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/gyms/my');
      const list = res.data || [];
      setGyms(list);
      if (list.length > 0) {
        const g = list[0];
        setSelectedGym(g);
        const dRes = await api.get(`/gyms/${g.id}/dashboard`);
        setDash(dRes.data);
      }
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createGym = async () => {
    if (!gymName.trim()) return Alert.alert('Required', 'Enter your gym name.');
    try {
      await api.post('/gyms', { name: gymName.trim(), city: gymCity.trim(), description: gymDesc.trim(), gymType: 'Community Gym' });
      setGymName(''); setGymCity(''); setGymDesc('');
      await load();
      Alert.alert('Submitted!', 'Gym profile created and queued for Admin verification.');
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const publishOffer = async () => {
    if (!selectedGym || !offerTitle.trim() || !offerDesc.trim()) return;
    try {
      await api.post(`/gyms/${selectedGym.id}/offers`, {
        title: offerTitle.trim(),
        offerType: 'MEMBERSHIP_DEAL',
        description: offerDesc.trim(),
      });
      setOfferTitle(''); setOfferDesc('');
      await load();
      Alert.alert('Published!', 'Your promotional offer is now live in Discover.');
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const publishAnnouncement = async () => {
    if (!selectedGym || !annTitle.trim() || !annContent.trim()) return;
    try {
      await api.post(`/gyms/${selectedGym.id}/announcements`, {
        title: annTitle.trim(),
        announcementType: 'EVENT',
        content: annContent.trim(),
      });
      setAnnTitle(''); setAnnContent('');
      await load();
      Alert.alert('Published!', 'Announcement posted to your gym profile.');
    } catch (e) { Alert.alert('Error', e.message); }
  };

  if (loading) return <LoadingView message="Loading Gym Dashboard..." />;

  if (gyms.length === 0) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="business-outline"
          title="Set up your Gym Profile"
          message="You can participate in the shared community immediately while Admin reviews your gym verification."
        />
        <Card>
          <Input label="Gym Name" value={gymName} onChangeText={setGymName} />
          <Input label="City" value={gymCity} onChangeText={setGymCity} />
          <Input label="Description" multiline value={gymDesc} onChangeText={setGymDesc} />
          <Button title="Create & Submit for Verification" onPress={createGym} />
        </Card>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Card alt>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.title}>{selectedGym.name}</Text>
          <Badge
            label={selectedGym.verificationStatus}
            color={selectedGym.verified ? COLORS.accent : COLORS.warning}
          />
        </View>
        <View style={styles.kpiRow}>
          <View style={styles.kpi}>
            <Text style={styles.kpiVal}>{dash?.challengeParticipants ?? 0}</Text>
            <Text style={styles.kpiLbl}>Participants</Text>
          </View>
          <View style={styles.kpi}>
            <Text style={styles.kpiVal}>{dash?.offerViews ?? 0}</Text>
            <Text style={styles.kpiLbl}>Offer Views</Text>
          </View>
          <View style={styles.kpi}>
            <Text style={styles.kpiVal}>{dash?.postEngagement ?? 0}</Text>
            <Text style={styles.kpiLbl}>Engagement</Text>
          </View>
        </View>
        <Button
          title="View Public Gym Page"
          variant="outline"
          small
          onPress={() => router.push(`/gym/${selectedGym.id}`)}
          style={{ marginTop: 12 }}
        />
        <Button
          title="Create Gym Challenge"
          small
          onPress={() => router.push('/challenge/create')}
          style={{ marginTop: 8 }}
        />
      </Card>

      <SectionHeader title="Publish Promotional Offer" />
      <Card>
        <Input label="Offer Title" placeholder="e.g., 7-Day Free Trial" value={offerTitle} onChangeText={setOfferTitle} />
        <Input label="Offer Details" multiline value={offerDesc} onChangeText={setOfferDesc} />
        <Button title="Publish Offer" small onPress={publishOffer} />
      </Card>

      <SectionHeader title="Publish Announcement / Event" />
      <Card>
        <Input label="Title" placeholder="e.g., Weekend Mobility Workshop" value={annTitle} onChangeText={setAnnTitle} />
        <Input label="Details" multiline value={annContent} onChangeText={setAnnContent} />
        <Button title="Publish Announcement" small onPress={publishAnnouncement} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { color: COLORS.text, fontSize: 19, fontWeight: '900', flex: 1 },
  kpiRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  kpi: { alignItems: 'center' },
  kpiVal: { color: COLORS.accent, fontSize: 22, fontWeight: '900' },
  kpiLbl: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
});
