import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Badge, Button, Card, Input, ScreenContainer } from '../../components/UI';
import GoogleAuthButton from '../../components/GoogleAuthButton';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [accountType, setAccountType] = useState('FITNESS_USER');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed) {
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
  }, [username]);

  const handleRegister = async () => {
    setError('');
    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
        accountType,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      });
      router.replace('/(tabs)');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <Text style={styles.title}>Join REP MATES</Text>
      <Text style={styles.sub}>Choose your account type — both share the same supportive community.</Text>

      <View style={styles.roleRow}>
        <TouchableOpacity
          style={[styles.roleCard, accountType === 'FITNESS_USER' && styles.roleActive]}
          onPress={() => setAccountType('FITNESS_USER')}
        >
          <Ionicons name="fitness" size={22} color={accountType === 'FITNESS_USER' ? COLORS.accent : COLORS.textSecondary} />
          <Text style={styles.roleTitle}>Fitness User</Text>
          <Text style={styles.roleDesc}>Find Rep Mates, join challenges & track progress</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.roleCard, accountType === 'GYM_OWNER' && styles.roleActive]}
          onPress={() => setAccountType('GYM_OWNER')}
        >
          <Ionicons name="business" size={22} color={accountType === 'GYM_OWNER' ? COLORS.accent : COLORS.textSecondary} />
          <Text style={styles.roleTitle}>Gym Owner</Text>
          <Text style={styles.roleDesc}>Plus manage gym profile, offers & events</Text>
        </TouchableOpacity>
      </View>

      <Card>
        <Text style={styles.googleHint}>
          Quick sign up as {accountType === 'GYM_OWNER' ? 'Gym Owner' : 'Fitness User'}:
        </Text>
        <GoogleAuthButton
          mode="REGISTER"
          accountType={accountType}
          onSuccess={() => router.replace('/(tabs)')}
          onError={(msg) => setError(msg)}
        />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR USE EMAIL</Text>
          <View style={styles.dividerLine} />
        </View>

        <Input label="Full Name" placeholder="Your full name" value={fullName} onChangeText={setFullName} />
        <Input
          label="Unique Username"
          placeholder="e.g., maya_moves"
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
        />
        {usernameStatus ? (
          <View style={{ marginTop: -8, marginBottom: 10 }}>
            <Badge
              label={usernameStatus.message}
              color={usernameStatus.available && usernameStatus.valid ? COLORS.success : COLORS.danger}
              icon={usernameStatus.available && usernameStatus.valid ? 'checkmark-circle' : 'alert-circle'}
            />
          </View>
        ) : null}
        <Input
          label="Email"
          placeholder="you@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Input
          label="Password"
          placeholder="At least 6 characters"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Input
          label="Confirm Password"
          placeholder="Repeat your password"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title="Create Account" loading={loading} onPress={handleRegister} />
      </Card>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account?</Text>
        <TouchableOpacity onPress={() => router.replace('/auth/login')}>
          <Text style={styles.footerLink}> Sign In</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { color: COLORS.text, fontSize: 24, fontWeight: '900' },
  sub: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4, marginBottom: SPACING.md },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  roleCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 14,
  },
  roleActive: { borderColor: COLORS.accent, backgroundColor: COLORS.accentMuted },
  roleTitle: { color: COLORS.text, fontSize: 14.5, fontWeight: '800', marginTop: 8 },
  roleDesc: { color: COLORS.textSecondary, fontSize: 11.5, marginTop: 3, lineHeight: 16 },
  error: { color: COLORS.danger, fontSize: 13, marginBottom: 10 },
  googleHint: { color: COLORS.textSecondary, fontSize: 12.5, fontWeight: '600', marginBottom: 8 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.borderLight },
  dividerText: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 10, marginBottom: 20 },
  footerText: { color: COLORS.textSecondary, fontSize: 14 },
  footerLink: { color: COLORS.accent, fontSize: 14, fontWeight: '800' },
});
