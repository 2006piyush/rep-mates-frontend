import React, { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../constants/theme';
import { Button, Card, Input, ScreenContainer } from '../../components/UI';

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const requestReset = async () => {
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      setInfo(res.data?.message || 'Reset instructions prepared.');
      if (res.data?.resetTokenPreview) {
        setToken(res.data.resetTokenPreview);
      }
      setStep(2);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const confirmReset = async () => {
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token: token.trim(), newPassword, confirmPassword });
      Alert.alert('Password Updated', 'You can now sign in with your new password.');
      router.replace('/auth/login');
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <Card>
        <Text style={styles.title}>{step === 1 ? 'Forgot Password' : 'Set New Password'}</Text>
        {step === 1 ? (
          <>
            <Input
              label="Account Email"
              placeholder="you@example.com"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <Button title="Send Reset Token" loading={loading} onPress={requestReset} />
          </>
        ) : (
          <>
            {info ? <Text style={styles.info}>{info}</Text> : null}
            <Input label="Reset Token" value={token} onChangeText={setToken} autoCapitalize="none" />
            <Input label="New Password" secureTextEntry value={newPassword} onChangeText={setNewPassword} />
            <Input label="Confirm Password" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />
            <Button title="Reset Password" loading={loading} onPress={confirmReset} />
          </>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { color: COLORS.text, fontSize: 19, fontWeight: '800', marginBottom: 14 },
  info: { color: COLORS.success, fontSize: 13, marginBottom: 12, lineHeight: 19 },
});
