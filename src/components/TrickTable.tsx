import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { PlayingCard } from '@/components/PlayingCard';
import type { TrickPlay } from '@/game/types';
import { Colors } from '@/theme/colors';

function sideLabel(player: TrickPlay['player']): string {
  return player === 'nosotros' ? 'Yo' : 'Él';
}

export function TrickTable({ plays }: { plays: TrickPlay[] }) {
  const anims = useRef<Animated.Value[]>([
    new Animated.Value(1),
    new Animated.Value(1),
  ]).current;

  useEffect(() => {
    if (plays.length === 0) return;
    anims.forEach((value) => value.setValue(0));
    const animations = plays.slice(0, anims.length).map((_, index) =>
      Animated.timing(anims[index], {
        toValue: 1,
        duration: 280,
        delay: index * 110,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );
    Animated.parallel(animations).start();
  }, [plays, anims]);

  if (plays.length === 0) {
    return (
      <View style={styles.emptyTable}>
        <Text style={styles.emptyTableText}>Mesa</Text>
      </View>
    );
  }

  return (
    <View style={styles.playedCards}>
      {plays.map((play, index) => {
        const anim = anims[Math.min(index, anims.length - 1)];
        return (
          <Animated.View
            key={`${play.player}-${play.card.id}-${index}`}
            style={[
              styles.playedSlot,
              {
                opacity: anim,
                transform: [
                  {
                    translateY: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [14, 0],
                    }),
                  },
                ],
              },
            ]}>
            <PlayingCard card={play.card} size="medium" />
            <Text style={styles.playedOwner}>{sideLabel(play.player)}</Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  playedCards: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    minHeight: 112,
  },
  playedSlot: {
    alignItems: 'center',
    gap: 4,
  },
  playedOwner: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  emptyTable: {
    width: 168,
    height: 100,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(198, 151, 73, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTableText: {
    color: 'rgba(168, 159, 145, 0.7)',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
});
