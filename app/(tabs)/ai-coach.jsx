import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Badge, Button, Card } from '../../components/UI';

export default function AICoachScreen() {
  const { user, isGuest, openAuthModal } = useAuth();
  const [preview, setPreview] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState(null);
  const scrollRef = useRef(null);

  const loadPreview = useCallback(async () => {
    try {
      const res = await api.get('/ai/preview');
      setPreview(res.data);
    } catch {}
  }, []);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/ai/conversations');
      setConversations(res.data || []);
    } catch {}
  }, [user]);

  useEffect(() => {
    loadPreview();
    loadConversations();
  }, [loadPreview, loadConversations]);

  const openConversation = async (id) => {
    try {
      const res = await api.get(`/ai/conversations/${id}`);
      setActiveConvId(id);
      setMessages(res.data.messages || []);
      setErrorBanner(null);
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const handleSend = async (customText) => {
    const text = (customText ?? input).trim();
    if (!text) return;
    if (isGuest) {
      openAuthModal('Sign in to start a personal conversation with AI Coach.');
      return;
    }
    setSending(true);
    setErrorBanner(null);
    if (!customText) setInput('');
    try {
      const res = await api.post('/ai/coach', {
        conversationId: activeConvId,
        message: text,
      });
      setActiveConvId(res.data.conversationId);
      setMessages((prev) => [...prev, res.data.userMessage, res.data.assistantMessage]);
      loadConversations();
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e) {
      setErrorBanner(e.message);
    } finally {
      setSending(false);
    }
  };

  const handleRegenerate = async () => {
    if (!activeConvId) return;
    setSending(true);
    setErrorBanner(null);
    try {
      const res = await api.post(`/ai/conversations/${activeConvId}/regenerate`);
      setMessages((prev) => [...prev, res.data.assistantMessage]);
    } catch (e) {
      setErrorBanner(e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 24 }}
      >
        <Card alt style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.sparkCircle}>
              <Ionicons name="sparkles" size={20} color={COLORS.accent} />
            </View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.heroTitle}>REP MATES AI Coach</Text>
              <Text style={styles.heroSub}>Powered by Google Gemini (backend-secured)</Text>
            </View>
            <Badge
              label={preview?.geminiConfigured ? 'Live' : 'Key Needed'}
              color={preview?.geminiConfigured ? COLORS.success : COLORS.warning}
            />
          </View>
          <Text style={styles.disclaimer}>
            {preview?.disclaimer || 'General educational fitness guidance only — not medical advice.'}
          </Text>
        </Card>

        {/* Quick Flex Meal link */}
        <TouchableOpacity style={styles.flexBanner} onPress={() => router.push('/flex-meal')}>
          <Ionicons name="restaurant-outline" size={18} color={COLORS.warning} />
          <Text style={styles.flexBannerText}>Open Flex Meal Planner (Guilt-free weekly meal)</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
        </TouchableOpacity>

        {/* History pills */}
        {user && conversations.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 12 }}>
            <TouchableOpacity
              style={[styles.convPill, !activeConvId && styles.convPillActive]}
              onPress={() => {
                setActiveConvId(null);
                setMessages([]);
                setErrorBanner(null);
              }}
            >
              <Text style={[styles.convPillText, !activeConvId && { color: COLORS.accentText }]}>+ New Chat</Text>
            </TouchableOpacity>
            {conversations.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.convPill, activeConvId === c.id && styles.convPillActive]}
                onPress={() => openConversation(c.id)}
              >
                <Text
                  style={[styles.convPillText, activeConvId === c.id && { color: COLORS.accentText }]}
                  numberOfLines={1}
                >
                  {c.title}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        {errorBanner ? (
          <Card style={styles.errorCard}>
            <Text style={styles.errorText}>{errorBanner}</Text>
          </Card>
        ) : null}

        {/* Suggested prompts when chat is empty */}
        {messages.length === 0 ? (
          <View>
            <Text style={styles.sectionLabel}>Suggested Questions</Text>
            {(preview?.suggestedQuestions || []).map((q) => (
              <TouchableOpacity key={q} style={styles.promptChip} onPress={() => handleSend(q)}>
                <Text style={styles.promptText}>{q}</Text>
                <Ionicons name="arrow-forward" size={15} color={COLORS.accent} />
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {messages.map((m) => (
              <View
                key={m.id}
                style={[styles.bubble, m.role === 'USER' ? styles.userBubble : styles.aiBubble]}
              >
                <Text style={m.role === 'USER' ? styles.userText : styles.aiText}>{m.content}</Text>
              </View>
            ))}
            {activeConvId && !sending ? (
              <Button
                title="Regenerate Response"
                variant="outline"
                icon="refresh"
                small
                onPress={handleRegenerate}
                style={{ alignSelf: 'flex-start' }}
              />
            ) : null}
          </View>
        )}

        {sending ? (
          <View style={styles.thinkingRow}>
            <ActivityIndicator size="small" color={COLORS.accent} />
            <Text style={styles.thinkingText}>AI Coach is thinking...</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          placeholder={isGuest ? 'Sign in to chat with AI Coach...' : 'Ask about workouts, consistency, or Indian meals...'}
          placeholderTextColor={COLORS.textMuted}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => handleSend()}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={() => handleSend()} disabled={sending}>
          <Ionicons name="send" size={18} color={COLORS.accentText} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  heroCard: { padding: SPACING.md },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  sparkCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { color: COLORS.text, fontSize: 15.5, fontWeight: '800' },
  heroSub: { color: COLORS.textSecondary, fontSize: 11.5, marginTop: 1 },
  disclaimer: { color: COLORS.textMuted, fontSize: 11, marginTop: 10, lineHeight: 16 },
  flexBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 12,
  },
  flexBannerText: { color: COLORS.text, fontSize: 12.5, fontWeight: '700', flex: 1 },
  convPill: {
    maxWidth: 150,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    backgroundColor: COLORS.card,
  },
  convPillActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  convPillText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  errorCard: { borderColor: 'rgba(248,113,113,0.45)', backgroundColor: 'rgba(248,113,113,0.1)' },
  errorText: { color: COLORS.danger, fontSize: 13, lineHeight: 19 },
  sectionLabel: { color: COLORS.textSecondary, fontSize: 12.5, fontWeight: '700', marginBottom: 8 },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.md,
    padding: 13,
    marginBottom: 8,
    gap: 10,
  },
  promptText: { color: COLORS.text, fontSize: 13.5, flex: 1 },
  bubble: { borderRadius: RADIUS.lg, padding: 13, maxWidth: '88%' },
  userBubble: { alignSelf: 'flex-end', backgroundColor: COLORS.accent },
  aiBubble: { alignSelf: 'flex-start', backgroundColor: COLORS.cardAlt, borderWidth: 1, borderColor: COLORS.borderLight },
  userText: { color: COLORS.accentText, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  aiText: { color: COLORS.text, fontSize: 14, lineHeight: 21 },
  thinkingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  thinkingText: { color: COLORS.textSecondary, fontSize: 13 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.secondaryBg,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    color: COLORS.text,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
