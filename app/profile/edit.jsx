import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { pickAndUploadImage } from '../../services/media';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS } from '../../constants/theme';
import { Avatar, Badge, Button, Card, Input, ScreenContainer } from '../../components/UI';
import MediaPickerField from '../../components/MediaPickerField';

export default function EditProfileScreen() {
  const { user, refreshMe, clearSession } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [coverImageUrl, setCoverImageUrl] = useState(user?.coverImageUrl || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [showAvatarUrl, setShowAvatarUrl] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [usernameStatus, setUsernameStatus] = useState(null);
  const [bio, setBio] = useState(user?.bio || '');
  const [fitnessGoal, setFitnessGoal] = useState(user?.fitnessGoal || '');
  const [experienceLevel, setExperienceLevel] = useState(user?.experienceLevel || '');
  const [workoutPreference, setWorkoutPreference] = useState(user?.workoutPreference || '');
  const [preferredWorkoutTime, setPreferredWorkoutTime] = useState(user?.preferredWorkoutTime || '');
  const [trainingStyle, setTrainingStyle] = useState(user?.trainingStyle || '');
  const [generalLocation, setGeneralLocation] = useState(user?.generalLocation || '');
  const [dietaryPreference, setDietaryPreference] = useState(user?.dietaryPreference || '');
  const [availableEquipment, setAvailableEquipment] = useState(user?.availableEquipment || '');
  const [budgetPreference, setBudgetPreference] = useState(user?.budgetPreference || '');
  const [profilePublic, setProfilePublic] = useState(user?.profilePublic ?? true);
  const [showProgressPublicly, setShowProgressPublicly] = useState(user?.showProgressPublicly ?? true);
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Change / Create Password state
  // Google accounts without a password yet see "Create Password" (no Current Password field).
  const hasPassword =
    user?.hasPassword === true ||
    (user?.hasPassword !== false && user?.authProvider !== 'GOOGLE');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');

  // Deactivate / Delete account state
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteTextConfirm, setDeleteTextConfirm] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [accountErr, setAccountErr] = useState('');

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    if (!user) return;
    setAvatarUrl(user.avatarUrl || '');
    setCoverImageUrl(user.coverImageUrl || '');
    setFullName(user.fullName || '');
    setUsername(user.username || '');
    setBio(user.bio || '');
    setFitnessGoal(user.fitnessGoal || '');
    setExperienceLevel(user.experienceLevel || '');
    setWorkoutPreference(user.workoutPreference || '');
    setPreferredWorkoutTime(user.preferredWorkoutTime || '');
    setTrainingStyle(user.trainingStyle || '');
    setGeneralLocation(user.generalLocation || '');
    setDietaryPreference(user.dietaryPreference || '');
    setAvailableEquipment(user.availableEquipment || '');
    setBudgetPreference(user.budgetPreference || '');
    setProfilePublic(user.profilePublic ?? true);
    setShowProgressPublicly(user.showProgressPublicly ?? true);
  }, [user?.id]);

  // Debounced live username availability check
  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed || trimmed === (user?.username || '').toLowerCase()) {
      setUsernameStatus(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .get(`/auth/check-username?username=${encodeURIComponent(trimmed)}`)
        .then((res) => setUsernameStatus(res.data))
        .catch(() => setUsernameStatus(null));
    }, 350);
    return () => clearTimeout(timer);
  }, [username, user?.username]);

  const handleUploadAvatar = async () => {
    setProfileMsg('');
    setProfileErr('');
    setUploadingAvatar(true);
    try {
      const { canceled, media } = await pickAndUploadImage({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.78,
      });
      if (!canceled && media?.url) {
        setAvatarUrl(media.url);
        setProfileMsg('Photo ready! Tap Save Changes to keep it on your profile.');
      }
    } catch (e) {
      const msg = e.message || 'Could not upload profile photo.';
      setProfileErr(msg);
      Alert.alert('Profile Photo', msg);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    setProfileMsg('');
    setProfileErr('');
    if (usernameStatus && (!usernameStatus.valid || !usernameStatus.available)) {
      setProfileErr(usernameStatus.message || 'Choose a valid, unique username.');
      return;
    }
    setSaving(true);
    try {
      await api.put('/profile', {
        avatarUrl: avatarUrl.trim(),
        coverImageUrl: coverImageUrl.trim(),
        fullName,
        username: username.trim().toLowerCase(),
        bio,
        fitnessGoal,
        experienceLevel,
        workoutPreference,
        preferredWorkoutTime,
        trainingStyle,
        generalLocation,
        dietaryPreference,
        availableEquipment,
        budgetPreference,
        profilePublic,
        showProgressPublicly,
      });
      await refreshMe();
      setProfileMsg('Profile and username saved!');
      setUsernameStatus(null);
      setTimeout(() => router.back(), 450);
    } catch (e) {
      setProfileErr(e.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async () => {
    setPasswordMsg('');
    setPasswordErr('');
    if (hasPassword && !currentPassword) {
      setPasswordErr('Please enter your current password.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setPasswordErr('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordErr('New password and confirm password do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/profile/password', {
        currentPassword: hasPassword ? currentPassword : null,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await refreshMe();
      setPasswordMsg(
        hasPassword
          ? 'Password changed successfully!'
          : 'Password created! You can now sign in with your email or username too.'
      );
    } catch (e) {
      setPasswordErr(e.message || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeactivateAccount = async () => {
    setAccountErr('');
    setDeactivating(true);
    try {
      await api.post('/profile/deactivate');
      await clearSession();
      Alert.alert('Account Deactivated', 'Your profile and posts are now hidden. Sign back in anytime to reactivate.');
      router.replace('/(tabs)');
    } catch (e) {
      setAccountErr(e.message || 'Could not deactivate account.');
    } finally {
      setDeactivating(false);
    }
  };

  const handleDeleteAccount = async () => {
    setAccountErr('');
    if (hasPassword && !deletePassword) {
      setAccountErr('Please enter your password to permanently delete your account.');
      return;
    }
    if (!hasPassword && deleteTextConfirm.trim().toUpperCase() !== 'DELETE') {
      setAccountErr('Type DELETE in the box below to confirm.');
      return;
    }
    setDeletingAccount(true);
    try {
      await api.post('/profile/delete', {
        password: hasPassword ? deletePassword : null,
        confirmation: hasPassword ? null : deleteTextConfirm.trim(),
      });
      await clearSession();
      Alert.alert('Account Deleted', 'Your profile and all associated data have been permanently deleted.');
      router.replace('/(tabs)');
    } catch (e) {
      setAccountErr(e.message || 'Could not delete account.');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <ScreenContainer>
      <Card>
        <Text style={styles.sectionHeading}>Profile Photo</Text>
        <View style={styles.photoRow}>
          <TouchableOpacity
            style={styles.photoAvatarWrap}
            onPress={handleUploadAvatar}
            disabled={uploadingAvatar}
            activeOpacity={0.82}
          >
            <Avatar name={fullName || user?.fullName} uri={avatarUrl} size={78} accent />
            <View style={styles.photoBadge}>
              {uploadingAvatar ? (
                <ActivityIndicator size="small" color={COLORS.accentText} />
              ) : (
                <Ionicons name="camera" size={14} color={COLORS.accentText} />
              )}
            </View>
          </TouchableOpacity>
          <View style={styles.photoControls}>
            <Button
              title={uploadingAvatar ? 'Uploading...' : avatarUrl ? 'Change Photo' : 'Upload Photo'}
              icon="image-outline"
              small
              loading={uploadingAvatar}
              onPress={handleUploadAvatar}
            />
            {avatarUrl ? (
              <Button
                title="Remove Photo"
                variant="ghost"
                icon="trash-outline"
                small
                onPress={() => setAvatarUrl('')}
                style={{ alignSelf: 'flex-start', paddingHorizontal: 4 }}
              />
            ) : null}
            <Text style={styles.photoHint}>JPG, PNG, WebP or GIF · Max 5 MB</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.urlToggle}
          onPress={() => setShowAvatarUrl((v) => !v)}
          activeOpacity={0.75}
        >
          <Ionicons name="link-outline" size={14} color={COLORS.textSecondary} />
          <Text style={styles.urlToggleText}>
            {showAvatarUrl ? 'Hide image URL input' : 'Or paste profile image URL'}
          </Text>
        </TouchableOpacity>
        {showAvatarUrl ? (
          <Input
            label="Profile Image URL"
            placeholder="https://..."
            autoCapitalize="none"
            value={avatarUrl}
            onChangeText={setAvatarUrl}
            style={{ marginBottom: 4 }}
          />
        ) : null}
      </Card>

      <Card>
        <Text style={styles.sectionHeading}>Cover Photo</Text>
        <MediaPickerField
          label={null}
          imageUrl={coverImageUrl}
          onChangeImage={(url) => {
            setCoverImageUrl(url);
            if (url) setProfileMsg('Cover photo ready! Tap Save Changes to keep it on your profile.');
          }}
          allowVideo={false}
          imageLabel="Upload Cover Photo"
          imageChangeLabel="Change Cover Photo"
          onBusyChange={setUploadingCover}
        />
        <Text style={styles.photoHint}>Appears at the top of your profile and when others visit your page · Max 5 MB</Text>
      </Card>

      <Card>
        <Text style={styles.sectionHeading}>Profile & Username</Text>
        <Input label="Full Name" value={fullName} onChangeText={setFullName} />
        <Input
          label="Username (unique)"
          autoCapitalize="none"
          placeholder="e.g., maya_moves"
          value={username}
          onChangeText={setUsername}
        />
        {usernameStatus ? (
          <View style={styles.statusRow}>
            <Badge
              label={usernameStatus.message}
              color={usernameStatus.available && usernameStatus.valid ? COLORS.success : COLORS.danger}
              icon={usernameStatus.available && usernameStatus.valid ? 'checkmark-circle' : 'alert-circle'}
            />
          </View>
        ) : null}

        <Input label="Bio" multiline value={bio} onChangeText={setBio} />
        <Input label="Fitness Goal" placeholder="e.g., Muscle building, Running" value={fitnessGoal} onChangeText={setFitnessGoal} />
        <Input label="Experience Level" placeholder="Beginner / Intermediate / Advanced" value={experienceLevel} onChangeText={setExperienceLevel} />
        <Input label="Workout Preference" placeholder="Strength, Running, Yoga..." value={workoutPreference} onChangeText={setWorkoutPreference} />
        <Input label="Preferred Workout Time" placeholder="Morning / Evening" value={preferredWorkoutTime} onChangeText={setPreferredWorkoutTime} />
        <Input label="Training Style" value={trainingStyle} onChangeText={setTrainingStyle} />
        <Input label="General Location (City)" value={generalLocation} onChangeText={setGeneralLocation} />
        <Input label="Dietary Preference (for AI Coach)" placeholder="Vegetarian / Non-Vegetarian / Vegan" value={dietaryPreference} onChangeText={setDietaryPreference} />
        <Input label="Available Equipment (optional)" placeholder="Dumbbells, Bodyweight, Gym" value={availableEquipment} onChangeText={setAvailableEquipment} />
        <Input label="Meal Budget (optional)" placeholder="Budget-friendly / Moderate" value={budgetPreference} onChangeText={setBudgetPreference} />

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLbl}>Public Profile</Text>
          <Switch value={profilePublic} onValueChange={setProfilePublic} trackColor={{ true: COLORS.accent, false: COLORS.borderLight }} />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLbl}>Show Progress Publicly</Text>
          <Switch value={showProgressPublicly} onValueChange={setShowProgressPublicly} trackColor={{ true: COLORS.accent, false: COLORS.borderLight }} />
        </View>

        {profileErr ? <Text style={styles.errorText}>{profileErr}</Text> : null}
        {profileMsg ? <Text style={styles.successText}>{profileMsg}</Text> : null}

        <Button title="Save Changes" loading={saving} disabled={uploadingAvatar || uploadingCover} onPress={handleSave} style={{ marginTop: 12 }} />
      </Card>

      <Card>
        <Text style={styles.sectionHeading}>{hasPassword ? 'Change Password' : 'Create Password'}</Text>
        {!hasPassword ? (
          <Text style={styles.helperText}>
            You created your account with Google. Create a password if you also want to sign in with your email or username.
          </Text>
        ) : (
          <Input
            label="Current Password"
            secureTextEntry
            placeholder="Enter your current password"
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
        )}
        <Input
          label="New Password"
          secureTextEntry
          placeholder="At least 6 characters"
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <Input
          label="Confirm New Password"
          secureTextEntry
          placeholder="Repeat your new password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        {passwordErr ? <Text style={styles.errorText}>{passwordErr}</Text> : null}
        {passwordMsg ? <Text style={styles.successText}>{passwordMsg}</Text> : null}

        <Button
          title={hasPassword ? 'Update Password' : 'Create Password'}
          variant="outline"
          loading={savingPassword}
          onPress={handleSavePassword}
          style={{ marginTop: 6 }}
        />
      </Card>

      <Card style={styles.dangerCard}>
        <Text style={styles.sectionHeading}>Deactivate or Delete Account</Text>

        {/* Deactivate Account */}
        <View style={styles.accountBlock}>
          <Text style={styles.accountSubHeading}>Deactivate Account</Text>
          <Text style={styles.helperText}>
            Temporarily hide your profile, posts, and visibility in Discover. Your data stays safe — simply sign back in anytime to reactivate your account.
          </Text>
          {!showDeactivateConfirm ? (
            <Button
              title="Deactivate Account"
              variant="secondary"
              icon="pause-circle-outline"
              onPress={() => {
                setAccountErr('');
                setShowDeleteConfirm(false);
                setShowDeactivateConfirm(true);
              }}
            />
          ) : (
            <View style={styles.confirmBoxWarn}>
              <Text style={styles.confirmWarnText}>
                You will be signed out immediately and your profile will be hidden until you log back in.
              </Text>
              <View style={styles.confirmRow}>
                <Button
                  title="Cancel"
                  variant="secondary"
                  small
                  disabled={deactivating}
                  onPress={() => setShowDeactivateConfirm(false)}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Confirm Deactivate"
                  variant="outline"
                  small
                  loading={deactivating}
                  onPress={handleDeactivateAccount}
                  style={{ flex: 1, borderColor: COLORS.warning }}
                  textStyle={{ color: COLORS.warning }}
                />
              </View>
            </View>
          )}
        </View>

        <View style={styles.divider} />

        {/* Permanently Delete Account */}
        <View style={styles.accountBlock}>
          <Text style={[styles.accountSubHeading, { color: COLORS.danger }]}>Delete Account Permanently</Text>
          <Text style={styles.helperText}>
            Permanently removes your profile, posts, comments, likes & reactions, Rep Mates, follows, workouts, challenges, gym data, uploaded photos/videos, and all activity. This cannot be undone.
          </Text>
          {!showDeleteConfirm ? (
            <Button
              title="Delete Profile Permanently"
              variant="danger"
              icon="trash-outline"
              onPress={() => {
                setAccountErr('');
                setShowDeactivateConfirm(false);
                setShowDeleteConfirm(true);
              }}
            />
          ) : (
            <View style={styles.confirmBoxDanger}>
              {hasPassword ? (
                <Input
                  label="Enter your password to confirm deletion"
                  secureTextEntry
                  placeholder="Current password"
                  value={deletePassword}
                  onChangeText={setDeletePassword}
                  style={{ marginBottom: 10 }}
                />
              ) : (
                <Input
                  label='Type "DELETE" to confirm permanent deletion'
                  autoCapitalize="characters"
                  placeholder="DELETE"
                  value={deleteTextConfirm}
                  onChangeText={setDeleteTextConfirm}
                  style={{ marginBottom: 10 }}
                />
              )}
              <View style={styles.confirmRow}>
                <Button
                  title="Cancel"
                  variant="secondary"
                  small
                  disabled={deletingAccount}
                  onPress={() => {
                    setShowDeleteConfirm(false);
                    setDeletePassword('');
                    setDeleteTextConfirm('');
                    setAccountErr('');
                  }}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Permanently Delete"
                  variant="danger"
                  small
                  loading={deletingAccount}
                  onPress={handleDeleteAccount}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          )}
        </View>

        {accountErr ? <Text style={styles.errorText}>{accountErr}</Text> : null}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  sectionHeading: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginBottom: 12 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 8 },
  photoAvatarWrap: { position: 'relative' },
  photoBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    borderWidth: 2,
    borderColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoControls: { flex: 1, gap: 6 },
  photoHint: { color: COLORS.textMuted, fontSize: 11.5 },
  urlToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  urlToggleText: { color: COLORS.textSecondary, fontSize: 12.5, fontWeight: '600' },
  helperText: { color: COLORS.textSecondary, fontSize: 12.5, lineHeight: 18, marginBottom: 12 },
  statusRow: { marginTop: -8, marginBottom: 10 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  toggleLbl: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  errorText: { color: COLORS.danger, fontSize: 13, marginTop: 6 },
  successText: { color: COLORS.success, fontSize: 13, fontWeight: '700', marginTop: 6 },
  dangerCard: { borderColor: 'rgba(248,113,113,0.35)' },
  accountBlock: { gap: 4 },
  accountSubHeading: { color: COLORS.warning, fontSize: 14.5, fontWeight: '800', marginBottom: 2 },
  divider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: 16 },
  confirmBoxWarn: {
    padding: 12,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(251,191,36,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.35)',
    gap: 10,
  },
  confirmWarnText: { color: COLORS.warning, fontSize: 12.5, lineHeight: 18 },
  confirmBoxDanger: {
    padding: 12,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(248,113,113,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.35)',
  },
  confirmRow: { flexDirection: 'row', gap: 8 },
});
