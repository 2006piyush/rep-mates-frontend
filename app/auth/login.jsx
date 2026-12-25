import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SPACING } from '../../constants/theme';
import { PHILOSOPHY, TAGLINE } from '../../constants/config';
import { Button, Card, Input, ScreenContainer } from '../../components/UI';
import GoogleAuthButton from '../../components/GoogleAuthButton';

export default function LoginScreen() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    if (!identifier.trim() || !password) {
      setError('Enter your email/username and password.');
      return;
    }
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      router.replace('/(tabs)');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer contentStyle={{ justifyContent: 'center', flexGrow: 1 }}>
      <View style={styles.brandBox}>
        <View style={styles.logoCircle}>
          <Ionicons name="leaf" size={30} color={COLORS.accent} />
        </View>
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.sub}>{TAGLINE}</Text>
      </View>

      <Card>
        <Input
          label="Email or Username"
          placeholder="arjun_moves or you@example.com"
          autoCapitalize="none"
          value={identifier}
          onChangeText={setIdentifier}
        />
        <Input
          label="Password"
          placeholder="Enter your password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Sign In" loading={loading} onPress={handleLogin} style={{ marginTop: 6 }} />

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <GoogleAuthButton
          mode="LOGIN"
          onSuccess={() => router.replace('/(tabs)')}
          onError={(msg) => setError(msg)}
        />

        <TouchableOpacity onPress={() => router.push('/auth/forgot-password')} style={styles.linkRow}>
          <Text style={styles.linkText}>Forgot password?</Text>
        </TouchableOpacity>
      </Card>

      <View style={styles.footer}>
        <Text style={styles.footerText}>New to REP MATES?</Text>
        <TouchableOpacity onPress={() => router.push('/auth/register')}>
          <Text style={styles.footerLink}> Create Account</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.phil}>{PHILOSOPHY}</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  brandBox: { alignItems: 'center', marginBottom: SPACING.xl },
  logoCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '900' },
  sub: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4 },
  error: { color: COLORS.danger, fontSize: 13, marginBottom: 8 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.borderLight },
  dividerText: { color: COLORS.textMuted, fontSize: 11.5, fontWeight: '700' },
  linkRow: { alignItems: 'center', marginTop: 14 },
  linkText: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 14 },
  footerText: { color: COLORS.textSecondary, fontSize: 14 },
  footerLink: { color: COLORS.accent, fontSize: 14, fontWeight: '800' },
  phil: { color: COLORS.textMuted, fontSize: 12, textAlign: 'center', marginTop: 16 },
});
