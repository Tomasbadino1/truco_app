import { cardLabel, compareCards, createDeck, dealCards, shuffleDeck } from '@/game/deck';
import { envidoScore, resolveEnvido } from '@/game/envido';
import {
  opponentOf,
  playerName,
  type Card,
  type PlayerId,
  type Target,
  type TrickPlay,
  type TrickWinner,
} from '@/game/types';

export type EnvidoCallType = 'envido' | 'realEnvido' | 'faltaEnvido';
export type TrucoCallType = 'truco' | 'retruco' | 'valeCuatro';
export type CallType = EnvidoCallType | TrucoCallType;

export const ENVIDO_CALL_TYPES: EnvidoCallType[] = ['envido', 'realEnvido', 'faltaEnvido'];
export const TRUCO_CALL_TYPES: TrucoCallType[] = ['truco', 'retruco', 'valeCuatro'];

export type HandStatus = 'playing' | 'handWon' | 'matchWon';
export type HandEndReason = 'cards' | 'noQuiero' | 'mazo' | 'envido';

export interface EnvidoResult {
  id: string;
  scores: Record<PlayerId, number>;
  winner: PlayerId;
  points: number;
  stake: number;
}

export interface Trick {
  plays: TrickPlay[];
  winner: TrickWinner;
}

export interface PendingCall {
  type: CallType;
  caller: PlayerId;
  stake: number;
  noQuieroValue: number;
}

export interface TrucoState {
  level: 0 | 2 | 3 | 4;
  canRaiseBy: PlayerId | null;
}

export interface EnvidoState {
  resolved: boolean;
  calls: EnvidoCallType[];
}

export interface GameEvent {
  kind: 'deal' | 'play' | 'trick' | 'envido' | 'truco' | 'mazo' | 'hand' | 'match';
  message: string;
  points?: number;
  winner?: PlayerId;
}

export interface GameState {
  target: Target;
  scores: Record<PlayerId, number>;
  mano: PlayerId;
  status: HandStatus;
  handWinner: PlayerId | null;
  matchWinner: PlayerId | null;
  handEndReason: HandEndReason | null;
  envidoResult: EnvidoResult | null;
  hands: Record<PlayerId, Card[]>;
  originalHands: Record<PlayerId, Card[]>;
  tricks: Trick[];
  currentTrick: TrickPlay[];
  turn: PlayerId;
  pendingCall: PendingCall | null;
  truco: TrucoState;
  envido: EnvidoState;
  lastEvent: GameEvent | null;
}

export function isEnvidoCall(type: CallType): type is EnvidoCallType {
  return type === 'envido' || type === 'realEnvido' || type === 'faltaEnvido';
}

export function isTrucoCall(type: CallType): type is TrucoCallType {
  return type === 'truco' || type === 'retruco' || type === 'valeCuatro';
}

export function callName(type: CallType): string {
  switch (type) {
    case 'envido':
      return 'Envido';
    case 'realEnvido':
      return 'Real Envido';
    case 'faltaEnvido':
      return 'Falta Envido';
    case 'truco':
      return 'Truco';
    case 'retruco':
      return 'Retruco';
    case 'valeCuatro':
      return 'Vale cuatro';
  }
}

function envidoOrder(type: EnvidoCallType): number {
  if (type === 'envido') return 1;
  if (type === 'realEnvido') return 2;
  return 3;
}

export function trucoPoints(level: TrucoState['level']): number {
  return level === 0 ? 1 : level;
}

function faltaEnvidoPoints(state: GameState): number {
  const leader = Math.max(state.scores.nosotros, state.scores.ellos);
  return Math.max(1, state.target - leader);
}

function dealInitialState(
  mano: PlayerId,
  rng: () => number,
): Pick<
  GameState,
  | 'hands'
  | 'originalHands'
  | 'tricks'
  | 'currentTrick'
  | 'turn'
  | 'pendingCall'
  | 'truco'
  | 'envido'
  | 'envidoResult'
  | 'handEndReason'
  | 'lastEvent'
> {
  const deck = shuffleDeck(createDeck(), rng);
  const deal = dealCards(deck);
  return {
    hands: { nosotros: deal.nosotros, ellos: deal.ellos },
    originalHands: { nosotros: [...deal.nosotros], ellos: [...deal.ellos] },
    tricks: [],
    currentTrick: [],
    turn: mano,
    pendingCall: null,
    truco: { level: 0, canRaiseBy: null },
    envido: { resolved: false, calls: [] },
    envidoResult: null,
    handEndReason: null,
    lastEvent: {
      kind: 'deal',
      message: `Nueva mano. Es mano ${playerName(mano)}.`,
    },
  };
}

export function createGameState(target: Target = 15, rng: () => number = Math.random): GameState {
  const mano: PlayerId = 'nosotros';
  return {
    target,
    scores: { nosotros: 0, ellos: 0 },
    mano,
    status: 'playing',
    handWinner: null,
    matchWinner: null,
    ...dealInitialState(mano, rng),
  };
}

export function startNewMatch(target: Target = 15, rng: () => number = Math.random): GameState {
  return createGameState(target, rng);
}

export function startNextHand(state: GameState, rng: () => number = Math.random): GameState {
  if (state.status !== 'handWon') return state;
  const nextMano = opponentOf(state.mano);
  return {
    ...state,
    mano: nextMano,
    status: 'playing',
    handWinner: null,
    matchWinner: null,
    ...dealInitialState(nextMano, rng),
  };
}

export function isEnvidoOpen(state: GameState): boolean {
  return (
    state.status === 'playing' &&
    state.pendingCall === null &&
    !state.envido.resolved &&
    state.tricks.length === 0 &&
    state.currentTrick.length < 2 &&
    state.truco.level === 0
  );
}

function addScore(
  scores: Record<PlayerId, number>,
  player: PlayerId,
  points: number,
  target: Target,
): Record<PlayerId, number> {
  return {
    ...scores,
    [player]: Math.min(target, scores[player] + points),
  };
}

export function callEnvido(
  state: GameState,
  player: PlayerId,
  type: EnvidoCallType,
): GameState {
  if (state.status !== 'playing') return state;

  const pending = state.pendingCall;
  if (pending) {
    if (!isEnvidoCall(pending.type)) return state;
    if (player !== opponentOf(pending.caller)) return state;
    if (envidoOrder(type) <= envidoOrder(pending.type)) return state;

    const stake =
      type === 'realEnvido'
        ? pending.stake + 3
        : type === 'faltaEnvido'
          ? faltaEnvidoPoints(state)
          : 2;

    return {
      ...state,
      pendingCall: {
        type,
        caller: player,
        stake,
        noQuieroValue: pending.stake,
      },
      envido: { ...state.envido, calls: [...state.envido.calls, type] },
      lastEvent: {
        kind: 'envido',
        message: `${playerName(player)} canta ${callName(type)}.`,
      },
    };
  }

  if (!isEnvidoOpen(state)) return state;
  if (state.turn !== player) return state;

  const stake =
    type === 'envido' ? 2 : type === 'realEnvido' ? 3 : faltaEnvidoPoints(state);

  return {
    ...state,
    pendingCall: {
      type,
      caller: player,
      stake,
      noQuieroValue: 1,
    },
    envido: { ...state.envido, calls: [...state.envido.calls, type] },
    lastEvent: {
      kind: 'envido',
      message: `${playerName(player)} canta ${callName(type)}.`,
    },
  };
}

export function callTruco(
  state: GameState,
  player: PlayerId,
  type: TrucoCallType,
): GameState {
  if (state.status !== 'playing') return state;

  const pending = state.pendingCall;
  if (pending) {
    if (!isTrucoCall(pending.type)) return state;
    if (player !== opponentOf(pending.caller)) return state;

    if (pending.type === 'truco' && type === 'retruco') {
      return {
        ...state,
        pendingCall: {
          type: 'retruco',
          caller: player,
          stake: 3,
          noQuieroValue: pending.stake,
        },
        lastEvent: {
          kind: 'truco',
          message: `${playerName(player)} canta Retruco.`,
        },
      };
    }

    if (pending.type === 'retruco' && type === 'valeCuatro') {
      return {
        ...state,
        pendingCall: {
          type: 'valeCuatro',
          caller: player,
          stake: 4,
          noQuieroValue: pending.stake,
        },
        lastEvent: {
          kind: 'truco',
          message: `${playerName(player)} canta Vale cuatro.`,
        },
      };
    }

    return state;
  }

  if (state.turn !== player) return state;

  if (type === 'truco') {
    if (state.truco.level !== 0) return state;
    return {
      ...state,
      pendingCall: {
        type: 'truco',
        caller: player,
        stake: 2,
        noQuieroValue: 1,
      },
      lastEvent: {
        kind: 'truco',
        message: `${playerName(player)} canta Truco.`,
      },
    };
  }

  if (type === 'retruco') {
    if (state.truco.level !== 2 || state.truco.canRaiseBy !== player) return state;
    return {
      ...state,
      pendingCall: {
        type: 'retruco',
        caller: player,
        stake: 3,
        noQuieroValue: 2,
      },
      lastEvent: {
        kind: 'truco',
        message: `${playerName(player)} canta Retruco.`,
      },
    };
  }

  if (state.truco.level !== 3 || state.truco.canRaiseBy !== player) return state;
  return {
    ...state,
    pendingCall: {
      type: 'valeCuatro',
      caller: player,
      stake: 4,
      noQuieroValue: 3,
    },
    lastEvent: {
      kind: 'truco',
      message: `${playerName(player)} canta Vale cuatro.`,
    },
  };
}

export function respondQuiero(state: GameState, player: PlayerId): GameState {
  if (state.status !== 'playing') return state;
  const pending = state.pendingCall;
  if (!pending) return state;
  if (player !== opponentOf(pending.caller)) return state;

  if (isEnvidoCall(pending.type)) {
    const nosotrosScore = envidoScore(state.originalHands.nosotros);
    const ellosScore = envidoScore(state.originalHands.ellos);
    const envidoScores: Record<PlayerId, number> = {
      nosotros: nosotrosScore,
      ellos: ellosScore,
    };
    const winner = resolveEnvido(
      state.originalHands.nosotros,
      state.originalHands.ellos,
      state.mano,
    );
    const scores = addScore(state.scores, winner, pending.stake, state.target);
    const points = scores[winner] - state.scores[winner];
    const matchWon = scores[winner] >= state.target;
    const envidoResult: EnvidoResult = {
      id: `envido-${state.mano}-${state.originalHands.nosotros
        .map((card) => card.id)
        .join('_')}`,
      scores: envidoScores,
      winner,
      points,
      stake: pending.stake,
    };
    return {
      ...state,
      scores,
      pendingCall: null,
      currentTrick: matchWon ? [] : state.currentTrick,
      envido: { ...state.envido, resolved: true },
      envidoResult,
      handEndReason: matchWon ? 'envido' : null,
      status: matchWon ? 'matchWon' : 'playing',
      matchWinner: matchWon ? winner : null,
      handWinner: matchWon ? winner : null,
      turn: matchWon ? winner : state.turn,
      lastEvent: {
        kind: matchWon ? 'match' : 'envido',
        message: `${playerName(player)} dice Quiero. ${playerName(winner)} suma ${points} de envido.${
          matchWon ? ' Gana la partida.' : ''
        }`,
        points,
        winner,
      },
    };
  }

  const level: 2 | 3 | 4 =
    pending.type === 'truco' ? 2 : pending.type === 'retruco' ? 3 : 4;
  return {
    ...state,
    pendingCall: null,
    truco: {
      level,
      canRaiseBy: level === 4 ? null : player,
    },
    lastEvent: {
      kind: 'truco',
      message: `${playerName(player)} dice Quiero.`,
    },
  };
}

export function respondNoQuiero(state: GameState, player: PlayerId): GameState {
  if (state.status !== 'playing') return state;
  const pending = state.pendingCall;
  if (!pending) return state;
  if (player !== opponentOf(pending.caller)) return state;

  const caller = pending.caller;
  const points = pending.noQuieroValue;

  if (isEnvidoCall(pending.type)) {
    const scores = addScore(state.scores, caller, points, state.target);
    const matchWon = scores[caller] >= state.target;
    return {
      ...state,
      scores,
      pendingCall: null,
      currentTrick: matchWon ? [] : state.currentTrick,
      envido: { ...state.envido, resolved: true },
      envidoResult: null,
      handEndReason: matchWon ? 'envido' : null,
      status: matchWon ? 'matchWon' : 'playing',
      matchWinner: matchWon ? caller : null,
      handWinner: matchWon ? caller : null,
      turn: matchWon ? caller : state.turn,
      lastEvent: {
        kind: matchWon ? 'match' : 'envido',
        message: `${playerName(player)} dice No quiero. ${playerName(caller)} suma ${points} de envido.${
          matchWon ? ' Gana la partida.' : ''
        }`,
        points,
        winner: caller,
      },
    };
  }

  const scores = addScore(state.scores, caller, points, state.target);
  const matchWon = scores[caller] >= state.target;
  return {
    ...state,
    scores,
    pendingCall: null,
    currentTrick: [],
    envidoResult: null,
    handEndReason: 'noQuiero',
    status: matchWon ? 'matchWon' : 'handWon',
    handWinner: caller,
    matchWinner: matchWon ? caller : null,
    turn: caller,
    lastEvent: {
      kind: matchWon ? 'match' : 'hand',
      message: `${playerName(player)} dice No quiero. ${playerName(caller)} suma ${points}.${
        matchWon ? ' Gana la partida.' : ''
      }`,
      points,
      winner: caller,
    },
  };
}

export function goToMazo(state: GameState, player: PlayerId): GameState {
  if (state.status !== 'playing') return state;

  const pending = state.pendingCall;
  if (pending) {
    if (player !== opponentOf(pending.caller)) return state;
    const caller = pending.caller;

    if (isTrucoCall(pending.type)) {
      const extraEnvido =
        state.tricks.length === 0 && !state.envido.resolved ? 1 : 0;
      return endHandWithPoints(
        state,
        caller,
        pending.noQuieroValue + extraEnvido,
        `${playerName(player)} se va al mazo.`,
      );
    }

    const envidoPoints = pending.noQuieroValue;
    const handPoints = trucoPoints(state.truco.level);
    const total = envidoPoints + handPoints;
    return endHandWithPoints(
      { ...state, envido: { ...state.envido, resolved: true }, pendingCall: null },
      caller,
      total,
      `${playerName(player)} se va al mazo.`,
    );
  }

  const firstTrick = state.tricks.length === 0;
  const extraEnvido = firstTrick && !state.envido.resolved ? 1 : 0;
  const total = trucoPoints(state.truco.level) + extraEnvido;

  return endHandWithPoints(
    state,
    opponentOf(player),
    total,
    `${playerName(player)} se va al mazo.`,
  );
}

function endHandWithPoints(
  state: GameState,
  winner: PlayerId,
  points: number,
  detail: string,
): GameState {
  const scores = addScore(state.scores, winner, points, state.target);
  const matchWon = scores[winner] >= state.target;
  return {
    ...state,
    scores,
    pendingCall: null,
    currentTrick: [],
    envidoResult: null,
    handEndReason: 'mazo',
    status: matchWon ? 'matchWon' : 'handWon',
    handWinner: winner,
    matchWinner: matchWon ? winner : null,
    turn: winner,
    lastEvent: {
      kind: matchWon ? 'match' : 'hand',
      message: `${detail} ${playerName(winner)} suma ${points}.${
        matchWon ? ' Gana la partida.' : ''
      }`,
      points,
      winner,
    },
  };
}

export function determineHandWinner(
  tricks: Trick[],
  mano: PlayerId,
): PlayerId | null {
  if (tricks.length < 2) return null;

  const firstWinner = tricks[0].winner;
  const secondWinner = tricks[1].winner;

  if (firstWinner !== 'parda' && secondWinner !== 'parda') {
    if (firstWinner === secondWinner) return firstWinner;
  } else if (firstWinner === 'parda' && secondWinner !== 'parda') {
    return secondWinner;
  } else if (firstWinner !== 'parda' && secondWinner === 'parda') {
    return firstWinner;
  }

  if (tricks.length < 3) return null;

  const thirdWinner = tricks[2].winner;
  if (thirdWinner !== 'parda') return thirdWinner;
  if (firstWinner !== 'parda') return firstWinner;
  if (secondWinner !== 'parda') return secondWinner;
  return mano;
}

export function playCard(state: GameState, player: PlayerId, cardId: string): GameState {
  if (state.status !== 'playing') return state;
  if (state.pendingCall !== null) return state;
  if (state.turn !== player) return state;

  const card = state.hands[player].find((item) => item.id === cardId);
  if (!card) return state;

  const hands: Record<PlayerId, Card[]> = {
    ...state.hands,
    [player]: state.hands[player].filter((item) => item.id !== cardId),
  };

  const currentTrick: TrickPlay[] = [...state.currentTrick, { player, card }];

  if (currentTrick.length < 2) {
    return {
      ...state,
      hands,
      currentTrick,
      turn: opponentOf(player),
      lastEvent: {
        kind: 'play',
        message: `${playerName(player)} juega ${cardLabel(card)}.`,
      },
    };
  }

  const [firstPlay, secondPlay] = currentTrick;
  const comparison = compareCards(firstPlay.card, secondPlay.card);
  const trickWinner: TrickWinner =
    comparison > 0 ? firstPlay.player : comparison < 0 ? secondPlay.player : 'parda';

  const trick: Trick = { plays: currentTrick, winner: trickWinner };
  const tricks = [...state.tricks, trick];
  const trickMessage =
    trickWinner === 'parda'
      ? `Baza ${tricks.length}: parda.`
      : `Baza ${tricks.length}: gana ${playerName(trickWinner)}.`;

  const handWinner = determineHandWinner(tricks, state.mano);

  if (handWinner !== null) {
    const points = trucoPoints(state.truco.level);
    const scores = addScore(state.scores, handWinner, points, state.target);
    const matchWon = scores[handWinner] >= state.target;
    return {
      ...state,
      scores,
      hands,
      tricks,
      currentTrick: [],
      pendingCall: null,
      envidoResult: null,
      handEndReason: 'cards',
      status: matchWon ? 'matchWon' : 'handWon',
      handWinner,
      matchWinner: matchWon ? handWinner : null,
      turn: handWinner,
      lastEvent: {
        kind: matchWon ? 'match' : 'hand',
        message: `${trickMessage} ${playerName(handWinner)} gana la mano y suma ${points}.${
          matchWon ? ' Gana la partida.' : ''
        }`,
        points,
        winner: handWinner,
      },
    };
  }

  const nextTurn: PlayerId = trickWinner === 'parda' ? state.mano : trickWinner;

  return {
    ...state,
    hands,
    tricks,
    currentTrick: [],
    turn: nextTurn,
    lastEvent: {
      kind: 'trick',
      message: `${trickMessage} Próximo turno: ${playerName(nextTurn)}.`,
    },
  };
}

export function getLegalEnvidoCalls(state: GameState, player: PlayerId): EnvidoCallType[] {
  return ENVIDO_CALL_TYPES.filter((type) => callEnvido(state, player, type) !== state);
}

export function getLegalTrucoCalls(state: GameState, player: PlayerId): TrucoCallType[] {
  return TRUCO_CALL_TYPES.filter((type) => callTruco(state, player, type) !== state);
}

export function canGoToMazo(state: GameState, player: PlayerId): boolean {
  return goToMazo(state, player) !== state;
}
