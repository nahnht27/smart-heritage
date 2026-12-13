import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { Href } from 'expo-router';
import { palette } from '../../constants/palette';

interface QuickNavItem {
  href: Href;
  emoji: string;
  tint: string;
  title: string;
  description: string;
}

const ITEMS: QuickNavItem[] = [
  {
    href: '/artifact_list',
    emoji: '🏛️',
    tint: '#EFF6FF',
    title: 'Hiện vật',
    description: 'Tra cứu bảo vật & cổ vật',
  },
  {
    href: '/map',
    emoji: '🗺️',
    tint: palette.amberSoft,
    title: 'Bản đồ',
    description: 'Địa điểm di sản & chỉ đường',
  },
  {
    href: '/favorite',
    emoji: '⭐',
    tint: '#FDF2F8',
    title: 'Yêu thích & Lịch sử',
    description: 'Mục đã lưu & dấu chân tham quan',
  },
  {
    href: '/feedback',
    emoji: '✍️',
    tint: '#ECFDF5',
    title: 'Đánh giá & Góp ý',
    description: 'Gửi cảm nhận chuyến tham quan',
  },
];

export function QuickNavGrid({ onNavigate }: { onNavigate: (href: Href) => void }) {
  return (
    <View style={styles.grid}>
      {ITEMS.map((item) => (
        <TouchableOpacity
          key={item.title}
          style={styles.card}
          onPress={() => onNavigate(item.href)}
          activeOpacity={0.7}
        >
          <View style={[styles.iconBox, { backgroundColor: item.tint }]}>
            <Text style={styles.emoji}>{item.emoji}</Text>
          </View>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.description}>{item.description}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  card: {
    width: '48%',
    backgroundColor: palette.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.slate100,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  emoji: { fontSize: 22 },
  title: { fontSize: 14, fontWeight: '700', color: palette.slate900, marginBottom: 4 },
  description: { fontSize: 11, color: palette.slate500, lineHeight: 15 },
});
