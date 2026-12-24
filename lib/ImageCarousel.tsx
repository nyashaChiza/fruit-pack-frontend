import React, { useState } from 'react';
import { FlatList, Image, Text, View, StyleSheet, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { colors, radius } from './theme';

type Props = { images: string[]; height?: number };

/** Swipeable photo gallery with dots and an "n / total" pill. Falls back to a
 *  plain placeholder when a product has no photos. */
export default function ImageCarousel({ images, height = 300 }: Props) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  if (!images.length) {
    return (
      <View style={[styles.frame, { height, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.inkSoft }}>Image not available</Text>
      </View>
    );
  }

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View style={[styles.frame, { height }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <FlatList
          data={images}
          keyExtractor={(url) => url}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          renderItem={({ item }) => <Image source={{ uri: item }} style={{ width, height }} resizeMode="cover" />}
        />
      )}
      {images.length > 1 && (
        <>
          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {index + 1} / {images.length}
            </Text>
          </View>
          <View style={styles.dots} pointerEvents="none">
            {images.map((url, i) => (
              <View key={url} style={[styles.dot, i === index && styles.dotActive]} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.primaryFaint,
  },
  counter: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(14,59,39,0.7)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  counterText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  dots: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)' },
  dotActive: { width: 20, backgroundColor: '#fff' },
});
