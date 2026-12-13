import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Multimedia } from '../../services/heritageApi';
import { palette } from '../../constants/palette';
import { MultimediaPlayer } from '../multimedia-player';

interface MediaSectionProps {
  title: string;
  items: Multimedia[];
  /** When set, only the activated player stays active (one plays at a time). */
  activeMediaId?: number | null;
  shouldPause?: boolean;
  onActivate?: (item: Multimedia) => void;
  onAudioPlay?: () => void;
}

/** A titled list of audio / video / other players. */
export function MediaSection({
  title,
  items,
  activeMediaId = null,
  shouldPause,
  onActivate,
  onAudioPlay,
}: MediaSectionProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.list}>
        {items.map((item) =>
          onActivate ? (
            <MultimediaPlayer
              key={item.id}
              item={item}
              onAudioPlay={onAudioPlay}
              onActivate={onActivate}
              isActive={activeMediaId === null || activeMediaId === item.id}
              shouldPause={shouldPause}
            />
          ) : (
            <MultimediaPlayer key={item.id} item={item} />
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: 16, marginVertical: 12 },
  title: { fontSize: 16, fontWeight: '700', color: palette.slate800, marginBottom: 8 },
  list: { gap: 10 },
});
