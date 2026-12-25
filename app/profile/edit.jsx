import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../constants/theme';
import { Badge, Button, Card, Input, ScreenContainer } from '../../components/UI';

export default function EditProfileScreen() {
  const { user, refreshMe } = useAuth();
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

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    if (!user) return;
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

  return (
    <ScreenContainer>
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

        <Button title="Save Changes" loading={saving} onPress={handleSave} style={{ marginTop: 12 }} />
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
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  sectionHeading: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginBottom: 12 },
  helperText: { color: COLORS.textSecondary, fontSize: 12.5, lineHeight: 18, marginBottom: 12 },
  statusRow: { marginTop: -8, marginBottom: 10 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  toggleLbl: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  errorText: { color: COLORS.danger, fontSize: 13, marginTop: 6 },
  successText: { color: COLORS.success, fontSize: 13, fontWeight: '700', marginTop: 6 },
});
