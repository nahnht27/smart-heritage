import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { palette } from '../../constants/palette';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  size?: number;
}

/** 1–5 stars; read-only when `onChange` is omitted. */
export function StarRating({ value, onChange, size = 32 }: StarRatingProps) {
  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        const glyph = (
          <Text style={{ fontSize: size, color: filled ? palette.amber : palette.slate300 }}>
            {filled ? '★' : '☆'}
          </Text>
        );
        return onChange ? (
          <TouchableOpacity
            key={star}
            onPress={() => onChange(star)}
            accessibilityRole="button"
            accessibilityLabel={`${star} sao`}
          >
            {glyph}
          </TouchableOpacity>
        ) : (
          <View key={star}>{glyph}</View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
});
