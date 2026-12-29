export type Team = 'nosotros' | 'ellos';

export type Target = 15 | 30;

export type Winner = Team | null;

export interface ScoreState {
  nosotros: number;
  ellos: number;
  target: Target;
  history: HistoryEntry[];
  winner: Winner;
}

export interface HistoryEntry {
  nosotros: number;
  ellos: number;
}

export function createMatch(target: Target): ScoreState {
  return {
    nosotros: 0,
    ellos: 0,
    target,
    history: [],
    winner: null,
  };
}

export function resetMatch(target: Target): ScoreState {
  return createMatch(target);
}

function normalize(target: Target, nosotros: number, ellos: number, history: HistoryEntry[]): ScoreState {
  const safeNosotros = Math.max(0, Math.min(target, nosotros));
  const safeEllos = Math.max(0, Math.min(target, ellos));
  let winner: Winner = null;
  if (safeNosotros >= target) {
    winner = 'nosotros';
  } else if (safeEllos >= target) {
    winner = 'ellos';
  }
  return {
    nosotros: safeNosotros,
    ellos: safeEllos,
    target,
    history,
    winner,
  };
}

function clampScore(value: number, target: Target): number {
  return Math.max(0, Math.min(target, value));
}

export function addPoint(state: ScoreState, team: Team): ScoreState {
  if (state.winner !== null) {
    return state;
  }
  const previous: HistoryEntry = {
    nosotros: state.nosotros,
    ellos: state.ellos,
  };
  const current = state[team];
  const next = clampScore(current + 1, state.target);
  if (next === current) {
    return state;
  }
  const history = [...state.history, previous];
  return team === 'nosotros'
    ? normalize(state.target, next, state.ellos, history)
    : normalize(state.target, state.nosotros, next, history);
}

export function removePoint(state: ScoreState, team: Team): ScoreState {
  const current = state[team];
  const next = clampScore(current - 1, state.target);
  if (next === current) {
    return state;
  }
  return team === 'nosotros'
    ? normalize(state.target, next, state.ellos, state.history)
    : normalize(state.target, state.nosotros, next, state.history);
}

export function undoLast(state: ScoreState): ScoreState {
  if (state.history.length === 0) {
    return state;
  }
  const previous = state.history[state.history.length - 1];
  return normalize(state.target, previous.nosotros, previous.ellos, state.history.slice(0, -1));
}

export function setTarget(state: ScoreState, target: Target): ScoreState {
  if (state.target === target) {
    return state;
  }
  return normalize(target, state.nosotros, state.ellos, state.history);
}
