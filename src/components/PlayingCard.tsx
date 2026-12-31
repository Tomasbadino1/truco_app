import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { cardLabel } from '@/game/deck';
import type { Card, CardSuit } from '@/game/types';
import { Colors } from '@/theme/colors';

type CardSize = 'mini' | 'small' | 'medium' | 'large';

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
    pipIcon: number;
  }
> = {
  mini: { width: 36, height: 54, radius: 4, pad: 2, rankFont: 11, cornerIcon: 7, centerIcon: 15, pipIcon: 7 },
  small: { width: 48, height: 74, radius: 6, pad: 3, rankFont: 15, cornerIcon: 10, centerIcon: 24, pipIcon: 10 },
  medium: { width: 62, height: 94, radius: 8, pad: 4, rankFont: 19, cornerIcon: 12, centerIcon: 30, pipIcon: 13 },
  large: { width: 78, height: 116, radius: 10, pad: 5, rankFont: 24, cornerIcon: 15, centerIcon: 40, pipIcon: 16 },
};

const SUIT_COLORS: Record<CardSuit, string> = {
  espada: '#2C2420',
  basto: '#6B4423',
  oro: '#A97A1C',
  copa: '#A32620',
};

const PIP_ROWS: Record<number, number[]> = {
  2: [1, 1],
  3: [1, 1, 1],
  4: [2, 2],
  5: [2, 1, 2],
  6: [2, 2, 2],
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
            left: size * 0.43,
            top: size * 0.02,
            width: size * 0.14,
            height: size * 0.58,
            backgroundColor: color,
            borderTopLeftRadius: size * 0.08,
            borderTopRightRadius: size * 0.08,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.43,
            top: 0,
            width: size * 0.14,
            height: size * 0.14,
            backgroundColor: color,
            transform: [{ rotate: '45deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.1,
            top: size * 0.56,
            width: size * 0.8,
            height: size * 0.12,
            borderRadius: size * 0.06,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.42,
            top: size * 0.66,
            width: size * 0.16,
            height: size * 0.22,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.32,
            top: size * 0.86,
            width: size * 0.36,
            height: size * 0.1,
            borderRadius: size * 0.05,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.42,
            top: size * 0.92,
            width: size * 0.16,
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
            left: size * 0.43,
            top: size * 0.24,
            width: size * 0.14,
            height: size * 0.68,
            borderRadius: size * 0.07,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.27,
            top: size * 0.02,
            width: size * 0.46,
            height: size * 0.44,
            borderRadius: size * 0.23,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.54,
            top: size * 0.28,
            width: size * 0.34,
            height: size * 0.13,
            borderRadius: size * 0.065,
            backgroundColor: color,
            transform: [{ rotate: '-38deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.08,
            top: size * 0.42,
            width: size * 0.26,
            height: size * 0.12,
            borderRadius: size * 0.06,
            backgroundColor: color,
            transform: [{ rotate: '32deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.38,
            top: size * 0.86,
            width: size * 0.24,
            height: size * 0.12,
            borderRadius: size * 0.06,
            backgroundColor: color,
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
            left: size * 0.12,
            top: size * 0.08,
            width: size * 0.76,
            height: size * 0.1,
            borderRadius: size * 0.05,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.17,
            top: size * 0.12,
            width: size * 0.66,
            height: size * 0.4,
            backgroundColor: color,
            borderBottomLeftRadius: size * 0.33,
            borderBottomRightRadius: size * 0.33,
            borderTopLeftRadius: size * 0.04,
            borderTopRightRadius: size * 0.04,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.44,
            top: size * 0.48,
            width: size * 0.12,
            height: size * 0.26,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.3,
            top: size * 0.52,
            width: size * 0.4,
            height: size * 0.09,
            borderRadius: size * 0.045,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: size * 0.18,
            top: size * 0.76,
            width: size * 0.64,
            height: size * 0.14,
            borderRadius: size * 0.07,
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
          width: size * 0.88,
          height: size * 0.88,
          borderRadius: size * 0.44,
          backgroundColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <View
          style={{
            width: size * 0.68,
            height: size * 0.68,
            borderRadius: size * 0.34,
            borderWidth: Math.max(1, size * 0.05),
            borderColor: '#F8E9C9',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <View
            style={{
              width: size * 0.26,
              height: size * 0.26,
              borderRadius: size * 0.13,
              backgroundColor: '#F8E9C9',
            }}
          />
        </View>
      </View>
      <View
        style={{
          position: 'absolute',
          top: size * 0.08,
          left: size * 0.42,
          width: size * 0.16,
          height: size * 0.08,
          borderRadius: size * 0.04,
          backgroundColor: 'rgba(255, 244, 214, 0.35)',
        }}
      />
    </View>
  );
}

function PipField({
  suit,
  rows,
  pipSize,
  pad,
}: {
  suit: CardSuit;
  rows: number[];
  pipSize: number;
  pad: number;
}) {
  const gap = Math.max(1, Math.round(pipSize * 0.22));
  return (
    <View
      style={[
        styles.pipField,
        { paddingHorizontal: pad + 1, paddingVertical: pad + 4 },
      ]}>
      {rows.map((count, rowIndex) => (
        <View key={rowIndex} style={[styles.pipRow, { gap }]}>
          {Array.from({ length: count }, (_, index) => (
            <SuitIcon key={index} suit={suit} size={pipSize} />
          ))}
        </View>
      ))}
    </View>
  );
}

function CourtFigure({
  suit,
  rank,
  iconSize,
  rankFont,
  pad,
}: {
  suit: CardSuit;
  rank: number;
  iconSize: number;
  rankFont: number;
  pad: number;
}) {
  const color = SUIT_COLORS[suit];
  const marks = Math.max(1, Math.min(3, rank - 9));
  const markSize = Math.max(3, Math.round(iconSize * 0.17));

  return (
    <View style={[styles.courtPanel, { borderColor: color, padding: pad }]}>
      <View style={styles.courtCrown}>
        {Array.from({ length: marks }, (_, index) => (
          <View
            key={index}
            style={{
              width: markSize,
              height: markSize,
              backgroundColor: color,
              transform: [{ rotate: '45deg' }],
            }}
          />
        ))}
      </View>
      <SuitIcon suit={suit} size={Math.round(iconSize * 0.74)} />
      <Text style={[styles.courtRank, { color, fontSize: Math.round(rankFont * 0.68) }]}>
        {rank}
      </Text>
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
            padding: dims.pad,
          },
          disabled && styles.disabled,
          style,
        ]}>
        <View
          style={[
            styles.backInner,
            { borderRadius: Math.max(2, dims.radius - 3) },
          ]}>
          <View style={[styles.backLine, styles.backLineVertical]} />
          <View style={[styles.backLine, styles.backLineHorizontal]} />
          <View style={styles.backDiamond} />
          <View style={[styles.backDiamond, styles.backDiamondInner]} />
          <View style={[styles.backCornerDot, styles.backCornerTopLeft]} />
          <View style={[styles.backCornerDot, styles.backCornerBottomRight]} />
        </View>
      </View>
    );
  }

  const suitColor = SUIT_COLORS[card.suit];
  const isHonor = card.rank === 1 || card.rank === 7;
  const isCourt = card.rank >= 10;
  const isPip = card.rank >= 2 && card.rank <= 6;

  const cornerIndex = (
    <View style={styles.corner}>
      <Text
        style={[
          styles.rank,
          { color: suitColor, fontSize: dims.rankFont, lineHeight: dims.rankFont + 1 },
        ]}>
        {card.rank}
      </Text>
      <SuitIcon suit={card.suit} size={dims.cornerIcon} />
    </View>
  );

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
        isHonor && styles.cardHonor,
        selected && styles.selected,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      <View
        style={[
          styles.faceFrame,
          isHonor && styles.faceFrameHonor,
          { borderRadius: Math.max(2, dims.radius - 3) },
        ]}>
        <View
          pointerEvents="none"
          style={[
            styles.innerLine,
            { borderRadius: Math.max(2, dims.radius - 5) },
          ]}
        />

        {cornerIndex}

        <View style={styles.centerArea}>
          {isPip && (
            <PipField
              suit={card.suit}
              rows={PIP_ROWS[card.rank] ?? []}
              pipSize={dims.pipIcon}
              pad={dims.pad}
            />
          )}

          {isCourt && (
            <CourtFigure
              suit={card.suit}
              rank={card.rank}
              iconSize={dims.centerIcon}
              rankFont={dims.rankFont}
              pad={dims.pad}
            />
          )}

          {isHonor && (
            <View style={styles.honorContent}>
              <View
                style={[
                  styles.honorDiamond,
                  {
                    width: dims.centerIcon * 1.25,
                    height: dims.centerIcon * 1.25,
                    borderColor: suitColor,
                  },
                ]}
              />
              <View
                style={[
                  styles.honorDiamondSmall,
                  {
                    width: dims.centerIcon * 0.92,
                    height: dims.centerIcon * 0.92,
                    borderColor: Colors.gold,
                  },
                ]}
              />
              <SuitIcon suit={card.suit} size={dims.centerIcon} />
              {size !== 'mini' && (
                <View style={styles.honorRibbon}>
                  <Text
                    style={[
                      styles.honorRibbonText,
                      { fontSize: Math.max(6, Math.round(dims.rankFont * 0.32)) },
                    ]}>
                    {card.rank === 1 ? 'ANCHO' : 'SIETE'}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View style={[styles.corner, styles.cornerBottom]}>{cornerIndex}</View>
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
    backgroundColor: '#F4E6C8',
    borderColor: '#9A6B38',
  },
  cardHonor: {
    borderColor: Colors.gold,
    borderWidth: 1.5,
  },
  faceFrame: {
    flex: 1,
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(120, 82, 40, 0.5)',
    backgroundColor: '#F9EFDB',
    overflow: 'hidden',
  },
  faceFrameHonor: {
    borderColor: 'rgba(198, 151, 73, 0.85)',
    backgroundColor: '#F8E7C2',
  },
  innerLine: {
    position: 'absolute',
    top: 2,
    right: 2,
    bottom: 2,
    left: 2,
    borderWidth: 1,
    borderColor: 'rgba(160, 110, 50, 0.28)',
  },
  corner: {
    position: 'absolute',
    top: 2,
    left: 3,
    alignItems: 'center',
    zIndex: 3,
  },
  cornerBottom: {
    top: undefined,
    left: undefined,
    bottom: 2,
    right: 3,
    transform: [{ rotate: '180deg' }],
  },
  rank: {
    fontWeight: '900',
  },
  centerArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pipField: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  pipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  courtPanel: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 246, 224, 0.55)',
    gap: 1,
    paddingHorizontal: 2,
    marginHorizontal: 3,
  },
  courtCrown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginBottom: 1,
  },
  courtRank: {
    fontWeight: '900',
    lineHeight: undefined,
  },
  honorContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  honorDiamond: {
    position: 'absolute',
    borderWidth: 1,
    opacity: 0.32,
    transform: [{ rotate: '45deg' }],
  },
  honorDiamondSmall: {
    position: 'absolute',
    borderWidth: 1,
    opacity: 0.5,
    transform: [{ rotate: '45deg' }],
  },
  honorRibbon: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    backgroundColor: Colors.gold,
  },
  honorRibbonText: {
    color: Colors.woodDark,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  cardBack: {
    backgroundColor: '#3A1410',
    borderColor: Colors.goldDim,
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
  backDiamondInner: {
    position: 'absolute',
    width: 5,
    height: 5,
    backgroundColor: '#3A1410',
    opacity: 0.9,
  },
  backLine: {
    position: 'absolute',
    backgroundColor: Colors.goldDim,
    opacity: 0.45,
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
  backCornerDot: {
    position: 'absolute',
    width: 4,
    height: 4,
    backgroundColor: Colors.gold,
    transform: [{ rotate: '45deg' }],
    opacity: 0.7,
  },
  backCornerTopLeft: {
    top: 4,
    left: 4,
  },
  backCornerBottomRight: {
    bottom: 4,
    right: 4,
  },
  selected: {
    borderColor: Colors.gold,
    borderWidth: 2,
  },
  disabled: {
    opacity: 0.62,
  },
  pressed: {
    opacity: 0.82,
  },
});
