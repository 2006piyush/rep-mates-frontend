import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Button } from './UI';

export default function AuthModal() {
  const { authModalVisible, authModalMessage, closeAuthModal } = useAuth();

  return (
    <Modal visible={authModalVisible} transparent animationType="fade" onRequestClose={closeAuthModal}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <TouchableOpacity style={styles.closeBtn} onPress={closeAuthModal}>
            <Ionicons name="close" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <View style={styles.iconCircle}>
            <Ionicons name="leaf" size={28} color={COLORS.accent} />
          </View>

          <Text style={styles.title}>{authModalMessage || 'Join REP MATES to be part of the journey.'}</Text>
          <Text style={styles.subtitle}>
            No pressure. No guilt. Just progress. Sign in or create a free account to connect with Rep Mates, join challenges, track streaks, and chat with AI Coach.
          </Text>

          <Button
            title="Sign In"
            icon="log-in-outline"
            onPress={() => {
              closeAuthModal();
              router.push('/auth/login');
            }}
            style={{ width: '100%', marginTop: 18 }}
          />
          <Button
            title="Create Account"
            variant="outline"
            icon="person-add-outline"
            onPress={() => {
              closeAuthModal();
              router.push('/auth/register');
            }}
            style={{ width: '100%', marginTop: 10 }}
          />
          <TouchableOpacity onPress={closeAuthModal} style={styles.continueBtn}>
            <Text style={styles.continueText}>Continue Exploring</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.xxl,
    alignItems: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 6,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 10,
  },
  continueBtn: {
    marginTop: 14,
    paddingVertical: 8,
  },
  continueText: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    fontWeight: '600',
  },
});
