import React from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../context/AuthContext';
import AuthModal from '../components/AuthModal';
import { COLORS } from '../constants/theme';
import { APP_NAME, MOBILE_FRAME_MAX_WIDTH, PHILOSOPHY, TAGLINE } from '../constants/config';

function DesktopPhoneFrame({ children }) {
  const { width } = useWindowDimensions();
  const showFrame = Platform.OS === 'web' && width > MOBILE_FRAME_MAX_WIDTH + 40;

  if (!showFrame) {
    return <View style={styles.full}>{children}</View>;
  }

  return (
    <View style={styles.desktopBg}>
      <View style={styles.brandBanner}>
        <Text style={styles.brandTitle}>{APP_NAME}</Text>
        <Text style={styles.brandTagline}>{TAGLINE}</Text>
        <Text style={styles.brandPhil}>{PHILOSOPHY}</Text>
      </View>
      <View style={styles.phoneFrame}>{children}</View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" backgroundColor={COLORS.background} />
        <DesktopPhoneFrame>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: COLORS.background },
              headerTintColor: COLORS.text,
              headerTitleStyle: { fontWeight: '800', fontSize: 16 },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: COLORS.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="auth/login" options={{ title: 'Sign In' }} />
            <Stack.Screen name="auth/register" options={{ title: 'Create Account' }} />
            <Stack.Screen name="auth/forgot-password" options={{ title: 'Reset Password' }} />
            <Stack.Screen name="post/create" options={{ title: 'Create Post' }} />
            <Stack.Screen name="post/[id]" options={{ title: 'Community Post' }} />
            <Stack.Screen name="challenge/create" options={{ title: 'Create Challenge' }} />
            <Stack.Screen name="challenge/[id]" options={{ title: 'Challenge' }} />
            <Stack.Screen name="circles/index" options={{ title: 'Progress Circles' }} />
            <Stack.Screen name="circles/[id]" options={{ title: 'Circle' }} />
            <Stack.Screen name="rep-mates/index" options={{ title: 'Rep Mates' }} />
            <Stack.Screen name="flex-meal/index" options={{ title: 'Flex Meal' }} />
            <Stack.Screen name="profile/[id]" options={{ title: 'Member Profile' }} />
            <Stack.Screen name="profile/edit" options={{ title: 'Edit Profile' }} />
            <Stack.Screen name="profile/workouts" options={{ title: 'Workouts & Journey' }} />
            <Stack.Screen name="profile/connections" options={{ title: 'Connections' }} />
            <Stack.Screen name="profile/badges" options={{ title: 'Badges' }} />
            <Stack.Screen name="gym/[id]" options={{ title: 'Gym Profile' }} />
            <Stack.Screen name="gym/dashboard" options={{ title: 'Gym Dashboard' }} />
            <Stack.Screen name="admin/index" options={{ title: 'Admin Panel' }} />
            <Stack.Screen name="notifications/index" options={{ title: 'Notifications' }} />
          </Stack>
          <AuthModal />
        </DesktopPhoneFrame>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  full: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  desktopBg: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#020403',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 44,
  },
  brandBanner: {
    maxWidth: 300,
    display: 'flex',
  },
  brandTitle: {
    color: COLORS.accent,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  brandTagline: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 10,
    lineHeight: 24,
  },
  brandPhil: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 8,
  },
  phoneFrame: {
    width: MOBILE_FRAME_MAX_WIDTH,
    height: '94%',
    maxHeight: 880,
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.borderLight,
    backgroundColor: COLORS.background,
    shadowColor: '#000',
    shadowOpacity: 0.65,
    shadowRadius: 30,
  },
});
