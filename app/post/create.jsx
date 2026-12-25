import React, { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { COLORS, POST_CATEGORIES } from '../../constants/theme';
import { Button, Card, ChipRow, Input, ScreenContainer } from '../../components/UI';

const CREATE_CATS = POST_CATEGORIES.filter((c) => c.key !== 'ALL');

export default function CreatePostScreen() {
  const [category, setCategory] = useState('SMALL_WINS');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePublish = async () => {
    if (!content.trim()) {
      Alert.alert('Add content', 'Share a small win, question, or workout update!');
      return;
    }
    setLoading(true);
    try {
      await api.post('/posts', {
        category,
        content: content.trim(),
        imageUrl: imageUrl.trim() || null,
      });
      router.back();
    } catch (e) {
      Alert.alert('Could not post', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <Card>
        <Text style={styles.label}>Post Category</Text>
        <ChipRow items={CREATE_CATS} selected={category} onSelect={setCategory} style={{ marginBottom: 14 }} />

        <Input
          label="What's your progress today?"
          placeholder="No pressure, share whatever feels real..."
          multiline
          value={content}
          onChangeText={setContent}
          inputStyle={{ minHeight: 130 }}
        />

        <Input
          label="Image URL (optional)"
          placeholder="https://..."
          autoCapitalize="none"
          value={imageUrl}
          onChangeText={setImageUrl}
        />

        <Button title="Share with Community" icon="send" loading={loading} onPress={handlePublish} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  label: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 6 },
});
