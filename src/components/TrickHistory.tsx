import { StyleSheet, Text, View } from 'react-native';

import { PlayingCard } from '@/components/PlayingCard';
import type { Trick } from '@/game/engine';
import type { TrickWinner } from '@/game/types';
import { Colors } from '@/theme/colors';

function winnerLabel(winner: TrickWinner): string {
  if (winner === 'parda') return 'Parda';
  return winner === 'nosotros' ? 'Gana Yo' : 'Gana Él';
}

function orderedPlays(trick: Trick) {
  const nosotros = trick.plays.find((play) => play.player === 'nosotros');
  const ellos = trick.plays.find((play) => play.player === 'ellos');
  return [nosotros, ellos].filter(
    (play): play is NonNullable<typeof play> => play !== undefined,
  );
}

export function TrickHistory({ tricks }: { tricks: Trick[] }) {
  if (tricks.length === 0) return null;

  return (
    <View style={styles.container}>
      {tricks.map((trick, index) => (
        <View key={index} style={styles.item}>
          <Text style={styles.label}>Baza {index + 1}</Text>
          <View style={styles.cardsRow}>
            {orderedPlays(trick).map((play) => (
              <View
                key={`${play.player}-${play.card.id}`}
                style={[
                  styles.cardWrap,
                  trick.winner === play.player && styles.winnerCard,
                ]}>
                <PlayingCard card={play.card} size="mini" />
              </View>
            ))}
          </View>
          <Text
            style={[
              styles.winner,
              trick.winner === 'parda' && styles.winnerParda,
            ]}>
            {winnerLabel(trick.winner)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 10,
  },
  item: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(198, 151, 73, 0.28)',
    backgroundColor: 'rgba(8, 5, 3, 0.55)',
  },
  label: {
    color: Colors.goldDim,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  cardsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  cardWrap: {
    padding: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  winnerCard: {
    borderColor: Colors.gold,
  },
  winner: {
    color: Colors.gold,
    fontSize: 8.5,
    fontWeight: '800',
  },
  winnerParda: {
    color: Colors.textSecondary,
  },
});
