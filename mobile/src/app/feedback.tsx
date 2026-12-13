import React from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StarRating } from '../components/feedback/star-rating';
import { AppButton } from '../components/ui/app-button';
import { palette } from '../constants/palette';
import { useFeedback } from '../hooks/use-feedback';
import { MAX_COMMENT_LENGTH } from '../services/feedbackStorage';
import { formatDateTime } from '../utils/formatDate';

export default function FeedbackScreen() {
  const feedback = useFeedback();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Đánh giá chuyến tham quan</Text>
      <Text style={styles.note}>
        Góp ý được lưu trên thiết bị này; hệ thống chưa gửi về máy chủ.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Bạn hài lòng đến mức nào?</Text>
        <StarRating value={feedback.rating} onChange={feedback.setRating} />

        <Text style={[styles.label, styles.commentLabel]}>Góp ý (không bắt buộc)</Text>
        <TextInput
          style={styles.input}
          value={feedback.comment}
          onChangeText={feedback.setComment}
          placeholder="Chia sẻ cảm nhận của bạn..."
          placeholderTextColor={palette.slate400}
          multiline
          maxLength={MAX_COMMENT_LENGTH}
          textAlignVertical="top"
          accessibilityLabel="Nội dung góp ý"
        />
        <Text style={styles.counter}>
          {feedback.comment.length}/{MAX_COMMENT_LENGTH}
        </Text>

        {feedback.error ? <Text style={styles.error}>{feedback.error}</Text> : null}
        {feedback.justSent ? <Text style={styles.success}>Cảm ơn bạn đã góp ý!</Text> : null}

        <AppButton
          label="Gửi đánh giá"
          onPress={feedback.submit}
          loading={feedback.isSubmitting}
          style={styles.submit}
        />
      </View>

      {feedback.entries.length > 0 ? (
        <View style={styles.history}>
          <Text style={styles.historyTitle}>Đánh giá đã gửi ({feedback.entries.length})</Text>
          {feedback.entries.map((entry) => (
            <View key={entry.id} style={styles.entry}>
              <StarRating value={entry.rating} size={16} />
              {entry.comment ? <Text style={styles.entryComment}>{entry.comment}</Text> : null}
              <Text style={styles.entryDate}>{formatDateTime(entry.createdAt)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.slate50 },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: palette.slate800 },
  note: { fontSize: 12, color: palette.slate500, marginTop: 4, marginBottom: 16 },
  card: {
    backgroundColor: palette.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.slate200,
  },
  label: { fontSize: 14, fontWeight: '600', color: palette.slate700, marginBottom: 8 },
  commentLabel: { marginTop: 18 },
  input: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: palette.slate300,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: palette.slate900,
    backgroundColor: palette.slate50,
  },
  counter: { alignSelf: 'flex-end', fontSize: 11, color: palette.slate400, marginTop: 4 },
  error: { color: palette.redBright, fontSize: 13, fontWeight: '500', marginTop: 8 },
  success: { color: '#15803D', fontSize: 13, fontWeight: '600', marginTop: 8 },
  submit: { marginTop: 14 },
  history: { marginTop: 24 },
  historyTitle: { fontSize: 16, fontWeight: '700', color: palette.slate800, marginBottom: 10 },
  entry: {
    backgroundColor: palette.white,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: palette.slate200,
    gap: 6,
  },
  entryComment: { fontSize: 14, color: palette.slate700, lineHeight: 20 },
  entryDate: { fontSize: 11, color: palette.slate400 },
});
