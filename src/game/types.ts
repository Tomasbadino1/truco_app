export type PlayerId = 'nosotros' | 'ellos';

export type Target = 15 | 30;

export type CardSuit = 'espada' | 'basto' | 'oro' | 'copa';

export interface Card {
  id: string;
  suit: CardSuit;
  rank: number;
  value: number;
}

export type TrickWinner = PlayerId | 'parda';

export interface TrickPlay {
  player: PlayerId;
  card: Card;
}

export function opponentOf(player: PlayerId): PlayerId {
  return player === 'nosotros' ? 'ellos' : 'nosotros';
}

export function playerName(player: PlayerId): string {
  return player === 'nosotros' ? 'Nosotros' : 'Ellos';
}
