import type { Card, CardSuit } from '@/game/types';

export const SUITS: CardSuit[] = ['espada', 'basto', 'oro', 'copa'];

export const RANKS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] as const;

export const SUIT_NAMES: Record<CardSuit, string> = {
  espada: 'espada',
  basto: 'basto',
  oro: 'oro',
  copa: 'copa',
};

export function envidoCardValue(rank: number): number {
  return rank >= 10 ? 0 : rank;
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        value: envidoCardValue(rank),
      });
    }
  }
  return deck;
}

export function shuffleDeck(deck: Card[], rng: () => number = Math.random): Card[] {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export interface Deal {
  nosotros: Card[];
  ellos: Card[];
  rest: Card[];
}

export function dealCards(deck: Card[]): Deal {
  return {
    nosotros: deck.slice(0, 3),
    ellos: deck.slice(3, 6),
    rest: deck.slice(6),
  };
}

/**
 * Fuerza de la carta según la jerarquía del Truco argentino.
 * Mayor número = mayor jerarquía.
 */
export function cardStrength(card: Card): number {
  const { rank, suit } = card;

  if (rank === 1 && suit === 'espada') return 100;
  if (rank === 1 && suit === 'basto') return 99;
  if (rank === 7 && suit === 'espada') return 98;
  if (rank === 7 && suit === 'oro') return 97;
  if (rank === 3) return 90;
  if (rank === 2) return 80;
  if (rank === 1 && (suit === 'copa' || suit === 'oro')) return 70;
  if (rank === 12 || rank === 11 || rank === 10) return 60;
  if (rank === 7 && (suit === 'copa' || suit === 'basto')) return 50;
  if (rank === 6 || rank === 5 || rank === 4) return 40;
  return 0;
}

export function compareCards(a: Card, b: Card): -1 | 0 | 1 {
  const strengthA = cardStrength(a);
  const strengthB = cardStrength(b);
  if (strengthA > strengthB) return 1;
  if (strengthA < strengthB) return -1;
  return 0;
}

export function cardLabel(card: Card): string {
  return `${card.rank} de ${SUIT_NAMES[card.suit]}`;
}
