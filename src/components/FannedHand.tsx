import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { PlayingCard } from '@/components/PlayingCard';
import type { Card } from '@/game/types';

const CONTAINER_WIDTH = 170;
const CONTAINER_HEIGHT = 142;
const CARD_WIDTH = 78;
const BASE_LEFT = (CONTAINER_WIDTH - CARD_WIDTH) / 2;
const BASE_TOP = 12;

interface FanSlot {
  rotate: string;
  x: number;
  y: number;
}

const FAN_LAYOUTS: Record<number, FanSlot[]> = {
  3: [
    { rotate: '-11deg', x: -46, y: 10 },
    { rotate: '0deg', x: 0, y: -3 },
    { rotate: '11deg', x: 46, y: 10 },
  ],
  2: [
    { rotate: '-8deg', x: -28, y: 6 },
    { rotate: '8deg', x: 28, y: 6 },
  ],
  1: [{ rotate: '0deg', x: 0, y: 0 }],
};

export function FannedHand({
  cards,
  disabled,
  onPlay,
}: {
  cards: Card[];
  disabled: boolean;
  onPlay: (cardId: string) => void;
}) {
  if (cards.length === 0) {
    return (
      <View style={[styles.container, styles.emptyContainer]}>
        <Text style={styles.emptyText}>Sin cartas en mano</Text>
      </View>
    );
  }

  const layout = FAN_LAYOUTS[Math.min(cards.length, 3)] ?? FAN_LAYOUTS[1];

  return (
    <View style={styles.container}>
      {cards.map((card, index) => {
        const slot = layout[Math.min(index, layout.length - 1)];
        const slotStyle: ViewStyle = {
          left: BASE_LEFT + slot.x,
          top: BASE_TOP + slot.y,
          zIndex: index + 1,
        };
        return (
          <View key={card.id} style={[styles.slot, slotStyle]}>
            <PlayingCard
              card={card}
              disabled={disabled}
              onPress={() => onPlay(card.id)}
              size="large"
              style={{ transform: [{ rotate: slot.rotate }] }}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: CONTAINER_WIDTH,
    height: CONTAINER_HEIGHT,
    position: 'relative',
    alignSelf: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: 'rgba(232, 211, 181, 0.45)',
    fontSize: 12,
    fontWeight: '600',
  },
  slot: {
    position: 'absolute',
  },
});
