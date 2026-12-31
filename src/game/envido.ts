import { envidoCardValue, SUIT_NAMES } from '@/game/deck';
import type { Card, CardSuit, PlayerId } from '@/game/types';

export interface EnvidoBreakdown {
  score: number;
  cards: Card[];
  detail: string;
}

function cardValue(card: Card): number {
  return card.value ?? envidoCardValue(card.rank);
}

/**
 * Mejor envido posible: si hay dos o más cartas del mismo palo,
 * 20 + valores de las dos más altas (figuras = 0).
 * Si no hay palo repetido, vale la carta de mayor valor.
 */
export function getEnvidoBreakdown(cards: Card[]): EnvidoBreakdown {
  if (cards.length === 0) {
    return { score: 0, cards: [], detail: 'Sin cartas' };
  }

  const bySuit = new Map<CardSuit, Card[]>();
  for (const card of cards) {
    const list = bySuit.get(card.suit) ?? [];
    list.push(card);
    bySuit.set(card.suit, list);
  }

  let bestPair: { score: number; cards: Card[]; suit: CardSuit } | null = null;

  for (const [suit, suitCards] of bySuit) {
    if (suitCards.length < 2) continue;
    const sorted = [...suitCards].sort((a, b) => cardValue(b) - cardValue(a));
    const pair = sorted.slice(0, 2);
    const score = 20 + cardValue(pair[0]) + cardValue(pair[1]);
    if (!bestPair || score > bestPair.score) {
      bestPair = { score, cards: pair, suit };
    }
  }

  if (bestPair) {
    const [first, second] = bestPair.cards;
    return {
      score: bestPair.score,
      cards: bestPair.cards,
      detail: `20 + ${cardValue(first)} + ${cardValue(second)} (${SUIT_NAMES[bestPair.suit]})`,
    };
  }

  const sortedAll = [...cards].sort((a, b) => cardValue(b) - cardValue(a));
  const top = sortedAll[0];
  return {
    score: cardValue(top),
    cards: [top],
    detail: `Carta más alta: ${top.rank} de ${SUIT_NAMES[top.suit]} (${cardValue(top)})`,
  };
}

export function envidoScore(cards: Card[]): number {
  return getEnvidoBreakdown(cards).score;
}

export function envidoRelevantCardIds(cards: Card[]): string[] {
  return getEnvidoBreakdown(cards).cards.map((card) => card.id);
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
