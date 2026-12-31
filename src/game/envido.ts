import { envidoCardValue } from '@/game/deck';
import type { Card, PlayerId } from '@/game/types';

/**
 * Mejor envido posible: si hay dos o más cartas del mismo palo,
 * 20 + valores de las dos más altas (figuras = 0).
 * Si no hay palo repetido, vale la carta de mayor valor.
 */
export function envidoScore(cards: Card[]): number {
  const bySuit = new Map<string, number[]>();

  for (const card of cards) {
    const value = card.value ?? envidoCardValue(card.rank);
    const list = bySuit.get(card.suit) ?? [];
    list.push(value);
    bySuit.set(card.suit, list);
  }

  let best = 0;
  let hasPair = false;

  for (const values of bySuit.values()) {
    if (values.length < 2) continue;
    hasPair = true;
    const sorted = [...values].sort((a, b) => b - a);
    const pairScore = 20 + sorted[0] + sorted[1];
    if (pairScore > best) best = pairScore;
  }

  if (hasPair) return best;

  for (const value of bySuit.values()) {
    if (value[0] > best) best = value[0];
  }
  return best;
}

export function resolveEnvido(
  nosotrosCards: Card[],
  ellosCards: Card[],
  mano: PlayerId,
): PlayerId {
  const nosotrosScore = envidoScore(nosotrosCards);
  const ellosScore = envidoScore(ellosCards);

  if (nosotrosScore > ellosScore) return 'nosotros';
  if (ellosScore > nosotrosScore) return 'ellos';
  return mano;
}
