import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GOOGLE_CLIENT_ID } from '../constants/config';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

const GIS_SCRIPT_ID = 'google-identity-services-sdk';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      reject(new Error('Google web script is only available in browser environments.'));
      return;
    }
    if (window.google?.accounts?.id) {
      resolve(window.google);
      return;
    }
    const existing = document.getElementById(GIS_SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In SDK.')));
      return;
    }
    const script = document.createElement('script');
    script.id = GIS_SCRIPT_ID;
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error('Failed to load Google Sign-In SDK.'));
    document.head.appendChild(script);
  });
}

/**
 * Reusable Google Sign-In / Sign-Up button.
 * - On Expo Web: loads Google Identity Services (GIS) and sends the verified Google ID token
 *   to POST /api/auth/google with the selected accountType & mode.
 * - Automatically reads EXPO_PUBLIC_GOOGLE_CLIENT_ID, or fetches the public Web Client ID
 *   from GET /api/auth/google/config so configuring GOOGLE_CLIENT_ID on the backend is enough.
 */
export default function GoogleAuthButton({
  mode = 'LOGIN', // 'LOGIN' | 'REGISTER'
  accountType = 'FITNESS_USER',
  onSuccess,
  onError,
  style,
}) {
  const { googleSignIn } = useAuth();
  const buttonContainerRef = useRef(null);
  const accountTypeRef = useRef(accountType);
  const modeRef = useRef(mode);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);

  const [clientId, setClientId] = useState(GOOGLE_CLIENT_ID);
  const [configChecked, setConfigChecked] = useState(Boolean(GOOGLE_CLIENT_ID));
  const [sdkReady, setSdkReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    accountTypeRef.current = accountType;
  }, [accountType]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // Fetch public Google OAuth Web Client ID from backend if not set in frontend env
  useEffect(() => {
    if (clientId) {
      setConfigChecked(true);
      return;
    }
    let active = true;
    api
      .get('/auth/google/config')
      .then((res) => {
        if (!active) return;
        if (res?.data?.enabled && res.data.clientId) {
          setClientId(res.data.clientId);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setConfigChecked(true);
      });
    return () => {
      active = false;
    };
  }, [clientId]);

  // Initialize & render the official Google button on Expo Web
  useEffect(() => {
    if (Platform.OS !== 'web' || !clientId || !buttonContainerRef.current) return;
    let cancelled = false;

    loadGoogleScript()
      .then((google) => {
        if (cancelled || !google?.accounts?.id || !buttonContainerRef.current) return;

        google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            const idToken = response?.credential;
            if (!idToken) {
              const msg = 'Google did not return an identity token. Please try again.';
              setInfoMsg(msg);
              onErrorRef.current && onErrorRef.current(msg);
              return;
            }
            setBusy(true);
            setInfoMsg('');
            try {
              const data = await googleSignIn(idToken, accountTypeRef.current, modeRef.current);
              onSuccessRef.current && onSuccessRef.current(data);
            } catch (e) {
              const msg = e.message || 'Google authentication failed.';
              setInfoMsg(msg);
              onErrorRef.current && onErrorRef.current(msg);
            } finally {
              setBusy(false);
            }
          },
        });

        buttonContainerRef.current.innerHTML = '';
        google.accounts.id.renderButton(buttonContainerRef.current, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: mode === 'REGISTER' ? 'signup_with' : 'signin_with',
          width: Math.min(340, buttonContainerRef.current.offsetWidth || 320),
        });
        setSdkReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setInfoMsg(err.message || 'Could not load Google Sign-In.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, mode, googleSignIn]);

  const handleFallbackPress = () => {
    if (!clientId) {
      setInfoMsg(
        'To enable live Google sign-in & sign-up, set GOOGLE_CLIENT_ID in the backend environment (and optionally EXPO_PUBLIC_GOOGLE_CLIENT_ID in frontend/.env), then restart Spring Boot.'
      );
      return;
    }
    if (Platform.OS !== 'web') {
      setInfoMsg(
        'Live Google Sign-In button currently runs in Expo Web via Google Identity Services. For native Android APK builds, configure your Android OAuth SHA-1 client ID in Google Cloud Console.'
      );
    }
  };

  const label = mode === 'REGISTER' ? 'Create Account with Google' : 'Continue with Google';

  return (
    <View style={[styles.wrap, style]}>
      {busy ? (
        <View style={styles.loadingBtn}>
          <ActivityIndicator size="small" color={COLORS.accent} />
          <Text style={styles.loadingText}>Verifying Google account...</Text>
        </View>
      ) : Platform.OS === 'web' && clientId ? (
        <View style={styles.gisWrap}>
          <View ref={buttonContainerRef} style={styles.gisHost} />
          {!sdkReady ? (
            <View style={[styles.loadingBtn, { marginTop: 6 }]}>
              <ActivityIndicator size="small" color={COLORS.accent} />
              <Text style={styles.loadingText}>Loading Google...</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <TouchableOpacity
          style={styles.fallbackBtn}
          onPress={handleFallbackPress}
          activeOpacity={0.82}
          disabled={!configChecked}
        >
          <Ionicons name="logo-google" size={18} color={COLORS.text} style={{ marginRight: 8 }} />
          <Text style={styles.fallbackText}>{label}</Text>
        </TouchableOpacity>
      )}

      {infoMsg ? (
        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={15} color={COLORS.warning} />
          <Text style={styles.infoText}>{infoMsg}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  gisWrap: { width: '100%', alignItems: 'center' },
  gisHost: { width: '100%', minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  fallbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  fallbackText: { color: COLORS.text, fontSize: 14.5, fontWeight: '700' },
  loadingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.cardAlt,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
  },
  loadingText: { color: COLORS.textSecondary, fontSize: 13.5, fontWeight: '600' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 8,
    padding: SPACING.sm + 2,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.35)',
  },
  infoText: { color: COLORS.warning, fontSize: 12, lineHeight: 17, flex: 1 },
});
