import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { pickAndUploadImage } from '../../services/media';
import { resolveMediaUrl } from '../../constants/config';
import { COLORS, RADIUS } from '../../constants/theme';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingView,
  ScreenContainer,
  SectionHeader,
} from '../../components/UI';
import MediaPickerField from '../../components/MediaPickerField';

export default function GymDashboardScreen() {
  const [gyms, setGyms] = useState([]);
  const [selectedGym, setSelectedGym] = useState(null);
  const [dash, setDash] = useState(null);
  const [loading, setLoading] = useState(true);

  // New gym form
  const [gymName, setGymName] = useState('');
  const [gymCity, setGymCity] = useState('');
  const [gymDesc, setGymDesc] = useState('');
  const [gymLogoUrl, setGymLogoUrl] = useState('');
  const [gymCoverUrl, setGymCoverUrl] = useState('');
  const [createBusy, setCreateBusy] = useState(false);

  // Existing gym media upload state
  const [updatingLogo, setUpdatingLogo] = useState(false);
  const [updatingCover, setUpdatingCover] = useState(false);

  // Edit gym profile state
  const [showEditGym, setShowEditGym] = useState(false);
  const [editName, setEditName] = useState('');
  const [editGymType, setEditGymType] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editHours, setEditHours] = useState('');
  const [editFacilities, setEditFacilities] = useState('');
  const [savingGym, setSavingGym] = useState(false);
  const [gymEditMsg, setGymEditMsg] = useState('');
  const [gymEditErr, setGymEditErr] = useState('');

  // Promotional offer form
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerImageUrl, setOfferImageUrl] = useState('');
  const [offerVideoUrl, setOfferVideoUrl] = useState('');
  const [offerBusy, setOfferBusy] = useState(false);
  const [publishingOffer, setPublishingOffer] = useState(false);

  // Announcement / event form
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annImageUrl, setAnnImageUrl] = useState('');
  const [annVideoUrl, setAnnVideoUrl] = useState('');
  const [annBusy, setAnnBusy] = useState(false);
  const [publishingAnn, setPublishingAnn] = useState(false);

  const syncEditFields = (g) => {
    if (!g) return;
    setEditName(g.name || '');
    setEditGymType(g.gymType || '');
    setEditDescription(g.description || '');
    setEditAddress(g.address || '');
    setEditCity(g.city || '');
    setEditPhone(g.contactPhone || '');
    setEditEmail(g.contactEmail || '');
    setEditWebsite(g.website || '');
    setEditHours(g.openingHours || '');
    setEditFacilities(g.facilities || '');
  };

  const load = useCallback(async () => {
    try {
      const res = await api.get('/gyms/my');
      const list = res.data || [];
      setGyms(list);
      if (list.length > 0) {
        const g = list[0];
        setSelectedGym(g);
        syncEditFields(g);
        const dRes = await api.get(`/gyms/${g.id}/dashboard`);
        setDash(dRes.data);
      }
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateGymMedia = async (overrides) => {
    if (!selectedGym) return;
    const payload = {
      name: selectedGym.name,
      logoUrl: selectedGym.logoUrl || null,
      coverImageUrl: selectedGym.coverImageUrl || null,
      description: selectedGym.description || null,
      address: selectedGym.address || null,
      city: selectedGym.city || null,
      contactEmail: selectedGym.contactEmail || null,
      contactPhone: selectedGym.contactPhone || null,
      website: selectedGym.website || null,
      openingHours: selectedGym.openingHours || null,
      facilities: selectedGym.facilities || null,
      gymType: selectedGym.gymType || null,
      ...overrides,
    };
    const res = await api.put(`/gyms/${selectedGym.id}`, payload);
    if (res?.data) {
      setSelectedGym(res.data);
      syncEditFields(res.data);
    }
  };

  const handleSaveGymProfile = async () => {
    setGymEditMsg('');
    setGymEditErr('');
    if (!editName.trim()) {
      setGymEditErr('Gym name is required.');
      return;
    }
    setSavingGym(true);
    try {
      const res = await api.put(`/gyms/${selectedGym.id}`, {
        name: editName.trim(),
        logoUrl: selectedGym.logoUrl || null,
        coverImageUrl: selectedGym.coverImageUrl || null,
        gymType: editGymType.trim() || null,
        description: editDescription.trim() || null,
        address: editAddress.trim() || null,
        city: editCity.trim() || null,
        contactPhone: editPhone.trim() || null,
        contactEmail: editEmail.trim() || null,
        website: editWebsite.trim() || null,
        openingHours: editHours.trim() || null,
        facilities: editFacilities.trim() || null,
      });
      if (res?.data) {
        setSelectedGym(res.data);
        setGyms((prev) => prev.map((g) => (g.id === res.data.id ? res.data : g)));
        syncEditFields(res.data);
      }
      setGymEditMsg('Gym profile updated!');
      setTimeout(() => setShowEditGym(false), 600);
    } catch (e) {
      setGymEditErr(e.message || 'Could not update gym profile.');
    } finally {
      setSavingGym(false);
    }
  };

  const handleUploadGymLogo = async () => {
    if (updatingLogo) return;
    setUpdatingLogo(true);
    try {
      const { canceled, media } = await pickAndUploadImage({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.78,
      });
      if (!canceled && media?.url) {
        await updateGymMedia({ logoUrl: media.url });
      }
    } catch (e) {
      Alert.alert('Gym Logo', e.message || 'Could not update gym logo.');
    } finally {
      setUpdatingLogo(false);
    }
  };

  const handleUploadGymCover = async () => {
    if (updatingCover) return;
    setUpdatingCover(true);
    try {
      const { canceled, media } = await pickAndUploadImage({ quality: 0.8 });
      if (!canceled && media?.url) {
        await updateGymMedia({ coverImageUrl: media.url });
      }
    } catch (e) {
      Alert.alert('Cover Photo', e.message || 'Could not update cover photo.');
    } finally {
      setUpdatingCover(false);
    }
  };

  const handleRemoveGymCover = async () => {
    if (updatingCover) return;
    setUpdatingCover(true);
    try {
      await updateGymMedia({ coverImageUrl: null });
    } catch (e) {
      Alert.alert('Cover Photo', e.message || 'Could not remove cover photo.');
    } finally {
      setUpdatingCover(false);
    }
  };

  const createGym = async () => {
    if (!gymName.trim()) return Alert.alert('Required', 'Enter your gym name.');
    try {
      await api.post('/gyms', {
        name: gymName.trim(),
        city: gymCity.trim(),
        description: gymDesc.trim(),
        logoUrl: gymLogoUrl || null,
        coverImageUrl: gymCoverUrl || null,
        gymType: 'Community Gym',
      });
      setGymName('');
      setGymCity('');
      setGymDesc('');
      setGymLogoUrl('');
      setGymCoverUrl('');
      await load();
      Alert.alert('Submitted!', 'Gym profile created and queued for Admin verification.');
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const publishOffer = async () => {
    if (!selectedGym || !offerTitle.trim() || !offerDesc.trim()) {
      Alert.alert('Required', 'Add an offer title and details.');
      return;
    }
    setPublishingOffer(true);
    try {
      await api.post(`/gyms/${selectedGym.id}/offers`, {
        title: offerTitle.trim(),
        offerType: 'MEMBERSHIP_DEAL',
        description: offerDesc.trim(),
        imageUrl: offerImageUrl || null,
        videoUrl: offerVideoUrl || null,
      });
      setOfferTitle('');
      setOfferDesc('');
      setOfferImageUrl('');
      setOfferVideoUrl('');
      await load();
      Alert.alert('Published!', 'Your promotional offer is now live in Discover.');
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setPublishingOffer(false); }
  };

  const publishAnnouncement = async () => {
    if (!selectedGym || !annTitle.trim() || !annContent.trim()) {
      Alert.alert('Required', 'Add an announcement title and details.');
      return;
    }
    setPublishingAnn(true);
    try {
      await api.post(`/gyms/${selectedGym.id}/announcements`, {
        title: annTitle.trim(),
        announcementType: 'EVENT',
        content: annContent.trim(),
        imageUrl: annImageUrl || null,
        videoUrl: annVideoUrl || null,
      });
      setAnnTitle('');
      setAnnContent('');
      setAnnImageUrl('');
      setAnnVideoUrl('');
      await load();
      Alert.alert('Published!', 'Announcement posted to your gym profile.');
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setPublishingAnn(false); }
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
          <MediaPickerField
            label="Gym Logo (optional)"
            imageUrl={gymLogoUrl}
            onChangeImage={setGymLogoUrl}
            allowVideo={false}
            imageLabel="Upload Logo"
            imageChangeLabel="Change Logo"
            onBusyChange={setCreateBusy}
          />
          <MediaPickerField
            label="Cover Photo (optional)"
            imageUrl={gymCoverUrl}
            onChangeImage={setGymCoverUrl}
            allowVideo={false}
            imageLabel="Upload Cover Photo"
            imageChangeLabel="Change Cover Photo"
            onBusyChange={setCreateBusy}
          />
          <Button
            title="Create & Submit for Verification"
            disabled={createBusy}
            onPress={createGym}
          />
        </Card>
      </ScreenContainer>
    );
  }

  const resolvedCover = resolveMediaUrl(selectedGym.coverImageUrl);

  return (
    <ScreenContainer>
      <Card alt style={{ overflow: 'hidden' }}>
        {resolvedCover ? (
          <View style={styles.coverWrap}>
            <Image source={{ uri: resolvedCover }} style={styles.coverImg} resizeMode="cover" />
            <TouchableOpacity
              style={styles.coverRemoveBtn}
              onPress={handleRemoveGymCover}
              disabled={updatingCover}
            >
              <Ionicons name="close" size={15} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.logoWrap}
            onPress={handleUploadGymLogo}
            disabled={updatingLogo}
            activeOpacity={0.82}
          >
            <Avatar name={selectedGym.name} uri={selectedGym.logoUrl} size={58} accent />
            <View style={styles.logoBadge}>
              {updatingLogo ? (
                <ActivityIndicator size="small" color={COLORS.accentText} />
              ) : (
                <Ionicons name="camera" size={12} color={COLORS.accentText} />
              )}
            </View>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.title}>{selectedGym.name}</Text>
            <View style={{ marginTop: 4 }}>
              <Badge
                label={selectedGym.verificationStatus}
                color={selectedGym.verified ? COLORS.accent : COLORS.warning}
              />
            </View>
          </View>
        </View>

        <View style={styles.mediaBtnRow}>
          <Button
            title={updatingLogo ? 'Uploading...' : selectedGym.logoUrl ? 'Change Logo' : 'Upload Logo'}
            variant="outline"
            icon="image-outline"
            small
            loading={updatingLogo}
            onPress={handleUploadGymLogo}
            style={{ flex: 1 }}
          />
          <Button
            title={updatingCover ? 'Uploading...' : selectedGym.coverImageUrl ? 'Change Cover' : 'Upload Cover'}
            variant="outline"
            icon="images-outline"
            small
            loading={updatingCover}
            onPress={handleUploadGymCover}
            style={{ flex: 1 }}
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
          title={showEditGym ? 'Close Edit Gym Profile' : 'Edit Gym Profile'}
          variant="outline"
          icon={showEditGym ? 'chevron-up-outline' : 'create-outline'}
          small
          onPress={() => {
            setGymEditMsg('');
            setGymEditErr('');
            if (!showEditGym) syncEditFields(selectedGym);
            setShowEditGym((v) => !v);
          }}
          style={{ marginTop: 12 }}
        />
        <Button
          title="View Public Gym Page"
          variant="secondary"
          small
          onPress={() => router.push(`/gym/${selectedGym.id}`)}
          style={{ marginTop: 8 }}
        />
        <Button
          title="Create Gym Challenge"
          small
          onPress={() => router.push('/challenge/create')}
          style={{ marginTop: 8 }}
        />
      </Card>

      {showEditGym ? (
        <>
          <SectionHeader title="Edit Gym Details" />
          <Card>
            <Input label="Gym Name *" value={editName} onChangeText={setEditName} />
            <Input
              label="Gym Type"
              placeholder="e.g., Strength, CrossFit, Yoga, Community Gym"
              value={editGymType}
              onChangeText={setEditGymType}
            />
            <Input
              label="Description"
              multiline
              placeholder="Tell members about your gym and vibe..."
              value={editDescription}
              onChangeText={setEditDescription}
            />
            <Input label="Address" value={editAddress} onChangeText={setEditAddress} />
            <Input label="City" value={editCity} onChangeText={setEditCity} />
            <Input
              label="Opening Hours"
              placeholder="e.g., Mon–Sun, 6:00 AM – 10:00 PM"
              value={editHours}
              onChangeText={setEditHours}
            />
            <Input
              label="Facilities"
              placeholder="e.g., Squat racks, Turf, Cardio, Sauna"
              value={editFacilities}
              onChangeText={setEditFacilities}
            />
            <Input
              label="Contact Phone"
              keyboardType="phone-pad"
              value={editPhone}
              onChangeText={setEditPhone}
            />
            <Input
              label="Contact Email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={editEmail}
              onChangeText={setEditEmail}
            />
            <Input
              label="Website"
              placeholder="https://..."
              autoCapitalize="none"
              value={editWebsite}
              onChangeText={setEditWebsite}
            />
            {gymEditErr ? <Text style={styles.errText}>{gymEditErr}</Text> : null}
            {gymEditMsg ? <Text style={styles.okText}>{gymEditMsg}</Text> : null}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              <Button
                title="Cancel"
                variant="secondary"
                small
                disabled={savingGym}
                onPress={() => setShowEditGym(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Gym Profile"
                small
                loading={savingGym}
                onPress={handleSaveGymProfile}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </>
      ) : null}

      <SectionHeader title="Publish Promotional Offer" />
      <Card>
        <Input label="Offer Title" placeholder="e.g., 7-Day Free Trial" value={offerTitle} onChangeText={setOfferTitle} />
        <Input label="Offer Details" multiline value={offerDesc} onChangeText={setOfferDesc} />
        <MediaPickerField
          label="Offer Photo or Video (optional)"
          imageUrl={offerImageUrl}
          videoUrl={offerVideoUrl}
          onChangeImage={setOfferImageUrl}
          onChangeVideo={setOfferVideoUrl}
          disabled={publishingOffer}
          onBusyChange={setOfferBusy}
        />
        <Button
          title={offerBusy ? 'Uploading media...' : 'Publish Offer'}
          small
          loading={publishingOffer}
          disabled={offerBusy}
          onPress={publishOffer}
        />
      </Card>

      <SectionHeader title="Publish Announcement / Event" />
      <Card>
        <Input label="Title" placeholder="e.g., Weekend Mobility Workshop" value={annTitle} onChangeText={setAnnTitle} />
        <Input label="Details" multiline value={annContent} onChangeText={setAnnContent} />
        <MediaPickerField
          label="Announcement Photo or Video (optional)"
          imageUrl={annImageUrl}
          videoUrl={annVideoUrl}
          onChangeImage={setAnnImageUrl}
          onChangeVideo={setAnnVideoUrl}
          disabled={publishingAnn}
          onBusyChange={setAnnBusy}
        />
        <Button
          title={annBusy ? 'Uploading media...' : 'Publish Announcement'}
          small
          loading={publishingAnn}
          disabled={annBusy}
          onPress={publishAnnouncement}
        />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  coverWrap: {
    position: 'relative',
    marginBottom: 12,
  },
  coverImg: {
    width: '100%',
    height: 140,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryBg,
  },
  coverRemoveBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(5,7,6,0.82)',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  logoWrap: { position: 'relative' },
  logoBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.accent,
    borderWidth: 2,
    borderColor: COLORS.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaBtnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  title: { color: COLORS.text, fontSize: 19, fontWeight: '900' },
  kpiRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  kpi: { alignItems: 'center' },
  kpiVal: { color: COLORS.accent, fontSize: 22, fontWeight: '900' },
  kpiLbl: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  errText: { color: COLORS.danger, fontSize: 13, marginBottom: 6 },
  okText: { color: COLORS.success, fontSize: 13, fontWeight: '700', marginBottom: 6 },
});
