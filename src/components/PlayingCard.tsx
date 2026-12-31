import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { cardLabel } from '@/game/deck';
import type { Card, CardSuit } from '@/game/types';
import { Colors } from '@/theme/colors';

type CardSize = 'small' | 'medium' | 'large';

const CARD_DIMENSIONS: Record<
  CardSize,
  {
    width: number;
    height: number;
    radius: number;
    pad: number;
    rankFont: number;
    cornerIcon: number;
    centerIcon: number;
  }
> = {
  small: { width: 50, height: 76, radius: 7, pad: 4, rankFont: 15, cornerIcon: 11, centerIcon: 26 },
  medium: { width: 62, height: 94, radius: 8, pad: 5, rankFont: 18, cornerIcon: 14, centerIcon: 34 },
  large: { width: 76, height: 114, radius: 10, pad: 6, rankFont: 22, cornerIcon: 17, centerIcon: 42 },
};

const SUIT_COLORS: Record<CardSuit, string> = {
  espada: '#2C2420',
  basto: '#6B4423',
  oro: '#A97A1C',
  copa: '#A32620',
};

interface SuitIconProps {
  suit: CardSuit;
  size: number;
}

function SuitIcon({ suit, size }: SuitIconProps) {
  const color = SUIT_COLORS[suit];

  if (suit === 'espada') {
    return (
      <View style={{ width: size, height: size }}>
        <View
          style={{
            position: 'absolute',
            left: size * 0.42,
            top: 0,
            width: size * 0.16,
            height: size * 0.64,
            backgroundColor: color,
            borderTopLeftRadius: size * 0.08,
            borderTopRightRadius: size * 0.08,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.14,
            top: size * 0.56,
            width: size * 0.72,
            height: size * 0.13,
            borderRadius: size * 0.05,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.41,
            top: size * 0.67,
            width: size * 0.18,
            height: size * 0.24,
            backgroundColor: color,
            borderBottomLeftRadius: size * 0.06,
            borderBottomRightRadius: size * 0.06,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.34,
            top: size * 0.88,
            width: size * 0.32,
            height: size * 0.1,
            borderRadius: size * 0.05,
            backgroundColor: color,
          }}
        />
      </View>
    );
  }

  if (suit === 'basto') {
    return (
      <View style={{ width: size, height: size }}>
        <View
          style={{
            position: 'absolute',
            left: size * 0.42,
            top: size * 0.1,
            width: size * 0.16,
            height: size * 0.82,
            borderRadius: size * 0.08,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.3,
            top: 0,
            width: size * 0.4,
            height: size * 0.4,
            borderRadius: size * 0.2,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.56,
            top: size * 0.34,
            width: size * 0.3,
            height: size * 0.14,
            borderRadius: size * 0.07,
            backgroundColor: color,
            transform: [{ rotate: '-35deg' }],
          }}
        />
      </View>
    );
  }

  if (suit === 'copa') {
    return (
      <View style={{ width: size, height: size }}>
        <View
          style={{
            position: 'absolute',
            left: size * 0.16,
            top: size * 0.08,
            width: size * 0.68,
            height: size * 0.44,
            backgroundColor: color,
            borderBottomLeftRadius: size * 0.3,
            borderBottomRightRadius: size * 0.3,
            borderTopLeftRadius: size * 0.06,
            borderTopRightRadius: size * 0.06,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.44,
            top: size * 0.48,
            width: size * 0.12,
            height: size * 0.28,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.24,
            top: size * 0.76,
            width: size * 0.52,
            height: size * 0.12,
            borderRadius: size * 0.06,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.14,
            top: size * 0.04,
            width: size * 0.72,
            height: size * 0.1,
            borderRadius: size * 0.05,
            backgroundColor: color,
          }}
        />
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.8,
          height: size * 0.8,
          borderRadius: size * 0.4,
          backgroundColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <View
          style={{
            width: size * 0.56,
            height: size * 0.56,
            borderRadius: size * 0.28,
            borderWidth: Math.max(1, size * 0.05),
            borderColor: '#F6E3BC',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <View
            style={{
              width: size * 0.2,
              height: size * 0.2,
              borderRadius: size * 0.1,
              backgroundColor: '#F6E3BC',
            }}
          />
        </View>
      </View>
    </View>
  );
}

export interface PlayingCardProps {
  card: Card;
  faceDown?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  size?: CardSize;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PlayingCard({
  card,
  faceDown = false,
  disabled = false,
  onPress,
  size = 'medium',
  selected = false,
  style,
}: PlayingCardProps) {
  const dims = CARD_DIMENSIONS[size];

  if (faceDown) {
    return (
      <View
        accessibilityLabel="Carta boca abajo"
        style={[
          styles.card,
          styles.cardBack,
          {
            width: dims.width,
            height: dims.height,
            borderRadius: dims.radius,
          },
          disabled && styles.disabled,
          style,
        ]}>
        <View
          style={[
            styles.backInner,
            { borderRadius: Math.max(2, dims.radius - 3) },
          ]}>
          <View style={styles.backDiamond} />
          <View style={[styles.backLine, styles.backLineVertical]} />
          <View style={[styles.backLine, styles.backLineHorizontal]} />
        </View>
      </View>
    );
  }

  const suitColor = SUIT_COLORS[card.suit];

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={cardLabel(card)}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        styles.cardFace,
        {
          width: dims.width,
          height: dims.height,
          borderRadius: dims.radius,
          padding: dims.pad,
        },
        selected && styles.selected,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      <View style={styles.faceFrame}>
        <View style={styles.corner}>
          <Text
            style={[
              styles.rank,
              { color: suitColor, fontSize: dims.rankFont, lineHeight: dims.rankFont + 2 },
            ]}>
            {card.rank}
          </Text>
          <SuitIcon suit={card.suit} size={dims.cornerIcon} />
        </View>

        <View style={styles.centerIcon}>
          <SuitIcon suit={card.suit} size={dims.centerIcon} />
        </View>

        <View style={[styles.corner, styles.cornerBottom]}>
          <Text
            style={[
              styles.rank,
              { color: suitColor, fontSize: dims.rankFont, lineHeight: dims.rankFont + 2 },
            ]}>
            {card.rank}
          </Text>
          <SuitIcon suit={card.suit} size={dims.cornerIcon} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardFace: {
    backgroundColor: '#F1E3C7',
    borderColor: Colors.goldDim,
  },
  faceFrame: {
    flex: 1,
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(140, 98, 57, 0.45)',
    borderRadius: 4,
  },
  corner: {
    position: 'absolute',
    top: 2,
    left: 3,
    alignItems: 'center',
  },
  cornerBottom: {
    top: undefined,
    left: undefined,
    bottom: 2,
    right: 3,
    transform: [{ rotate: '180deg' }],
  },
  rank: {
    fontWeight: '800',
  },
  centerIcon: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBack: {
    backgroundColor: '#1E140D',
    borderColor: Colors.goldDim,
    padding: 4,
  },
  backInner: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  backDiamond: {
    width: 14,
    height: 14,
    backgroundColor: Colors.gold,
    transform: [{ rotate: '45deg' }],
    opacity: 0.85,
  },
  backLine: {
    position: 'absolute',
    backgroundColor: Colors.goldDim,
    opacity: 0.5,
  },
  backLineVertical: {
    top: 0,
    bottom: 0,
    left: '50%',
    width: 1,
  },
  backLineHorizontal: {
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
  },
  selected: {
    borderColor: Colors.gold,
    borderWidth: 2,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ translateY: -4 }],
  },
});
