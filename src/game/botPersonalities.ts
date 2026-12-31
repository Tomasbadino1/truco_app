import { cardStrength } from '@/game/deck';
import { envidoScore } from '@/game/envido';
import {
  callEnvido,
  callTruco,
  getLegalEnvidoCalls,
  getLegalTrucoCalls,
  goToMazo,
  playCard,
  respondNoQuiero,
  respondQuiero,
  type EnvidoCallType,
  type GameState,
  type TrucoCallType,
} from '@/game/engine';
import type { Card, PlayerId } from '@/game/types';

export type BotPersonalityId =
  | 'mentiroso'
  | 'calculador'
  | 'actor'
  | 'conservador'
  | 'kamikaze'
  | 'senas'
  | 'psicologo'
  | 'bocon';

export type BotReactionContext =
  | 'greet'
  | 'envido'
  | 'realEnvido'
  | 'faltaEnvido'
  | 'truco'
  | 'retruco'
  | 'valeCuatro'
  | 'quiero'
  | 'noQuiero'
  | 'play'
  | 'mazo'
  | 'win'
  | 'lose';

export type BotPlayStyle = 'smart' | 'aggressive' | 'random' | 'patient';

export interface BotThresholds {
  envidoCall: number;
  envidoRaise: number;
  envidoFalta: number;
  envidoAccept: number;
  trucoCall: number;
  trucoRaise: number;
  trucoAccept: number;
  bluffChance: number;
  patience: number;
  situational: number;
}

export interface BotPersonality {
  id: BotPersonalityId;
  name: string;
  badge: string;
  tagline: string;
  playStyle: BotPlayStyle;
  thresholds: BotThresholds;
  lines: Partial<Record<BotReactionContext, string[]>>;
}

const BASE_LINES: Record<BotReactionContext, string[]> = {
  greet: ['Vamos a ver qué pasa en esta mesa.'],
  envido: ['Envido.'],
  realEnvido: ['Real Envido.'],
  faltaEnvido: ['Falta Envido.'],
  truco: ['Truco.'],
  retruco: ['Retruco.'],
  valeCuatro: ['Vale cuatro.'],
  quiero: ['Quiero.'],
  noQuiero: ['No quiero.'],
  play: ['Juego mi carta.'],
  mazo: ['Me voy al mazo.'],
  win: ['Gané la mano.'],
  lose: ['La próxima será.'],
};

export const BOT_PERSONALITIES: BotPersonality[] = [
  {
    id: 'mentiroso',
    name: 'El Mentiroso',
    badge: 'MENTIROSO',
    tagline: 'Bluffea aunque tenga cartas flojas.',
    playStyle: 'random',
    thresholds: {
      envidoCall: 12,
      envidoRaise: 18,
      envidoFalta: 24,
      envidoAccept: 14,
      trucoCall: 55,
      trucoRaise: 65,
      trucoAccept: 55,
      bluffChance: 0.55,
      patience: 0.3,
      situational: 0.2,
    },
    lines: {
      greet: ['Che, tengo un envido bárbaro... creo.', 'Te veo nervioso, ¿eh?'],
      envido: ['Envido, aunque tenga cualquier cosa.', 'Envido, pongo cara de tener 30.'],
      realEnvido: ['Real Envido, total...', 'Dale, Real Envido y vemos.'],
      faltaEnvido: ['Falta Envido, me la juego.', 'Falta Envido, ¿te animás?'],
      truco: ['Truco, mirá cómo tiemblan mis cartas.', 'Truco, que parezco tener todo.'],
      retruco: ['Retruco, sigo mintiendo.', 'Retruco y que sea lo que Dios quiera.'],
      valeCuatro: ['Vale cuatro, ya fue.', 'Vale cuatro, no me voy a achicar.'],
      quiero: ['Quiero, pero no me mires así.', 'Quiero, total...'],
      noQuiero: ['No quiero, esta vez te la dejo pasar.', 'No quiero, andá a saber qué tenías.'],
      play: ['Juego y que el aire decida.', 'Mirá qué carta linda que tiro.', 'Tomo aire y tiro.'],
      win: ['¿Viste? Todo bluff.', 'Gané con cara de nada.'],
      lose: ['Me descubriste, la próxima te miento mejor.', 'Mala mía, eso no lo vi venir.'],
    },
  },
  {
    id: 'calculador',
    name: 'El Calculador',
    badge: 'CALCULADOR',
    tagline: 'Juega con números y no regala nada.',
    playStyle: 'smart',
    thresholds: {
      envidoCall: 25,
      envidoRaise: 29,
      envidoFalta: 32,
      envidoAccept: 27,
      trucoCall: 76,
      trucoRaise: 84,
      trucoAccept: 74,
      bluffChance: 0.02,
      patience: 0.8,
      situational: 0.9,
    },
    lines: {
      greet: ['Tengo los números claros.', 'Vamos a jugar con la cabeza.'],
      envido: ['Envido, el cálculo me da.', 'Envido, tengo con qué.'],
      realEnvido: ['Real Envido, los puntos cierran.', 'Real Envido, es lo correcto.'],
      faltaEnvido: ['Falta Envido, la cuenta da.', 'Falta Envido, conviene.'],
      truco: ['Truco, probabilidad a favor.', 'Truco, es el momento justo.'],
      retruco: ['Retruco, la mano aguanta.', 'Retruco, no hay riesgo.'],
      valeCuatro: ['Vale cuatro, está calculado.', 'Vale cuatro, matemática pura.'],
      quiero: ['Quiero, el número me favorece.', 'Quiero, tengo la ventaja.'],
      noQuiero: ['No quiero, no da la cuenta.', 'No quiero, sería una mala inversión.'],
      play: ['Juego la que corresponde.', 'Esta carta optimiza la baza.', 'Según mis cuentas, esta.'],
      win: ['Como estaba previsto.', 'Los números no fallan.'],
      lose: ['Se me escapó una variable.', 'Error de cálculo, la próxima ajusto.'],
    },
  },
  {
    id: 'actor',
    name: 'El Actor',
    badge: 'ACTOR',
    tagline: 'Actúa mucho y a veces engaña.',
    playStyle: 'random',
    thresholds: {
      envidoCall: 16,
      envidoRaise: 22,
      envidoFalta: 28,
      envidoAccept: 16,
      trucoCall: 62,
      trucoRaise: 72,
      trucoAccept: 58,
      bluffChance: 0.4,
      patience: 0.4,
      situational: 0.5,
    },
    lines: {
      greet: ['A ver qué papel me toca hoy.', 'Luchemos un poco, che.'],
      envido: ['Envido, con voz de tener 30.', 'Envido, actuemos un poco.'],
      realEnvido: ['Real Envido, subo la apuesta teatral.', 'Real Envido, ¿te lo creés?'],
      faltaEnvido: ['Falta Envido, gran escena final.', 'Falta Envido, aplausos.'],
      truco: ['Truco, pongo cara de campeón.', 'Truco, ¿te asusta mi gesto?'],
      retruco: ['Retruco, segunda función.', 'Retruco, sigo en personaje.'],
      valeCuatro: ['Vale cuatro, el gran final.', 'Vale cuatro, me llevo el aplauso.'],
      quiero: ['Quiero, banco la escena.', 'Quiero, me gusta este drama.'],
      noQuiero: ['No quiero, corto la escena acá.', 'No quiero, no me va el papel.'],
      play: ['Tiro mi carta estrella.', 'Ahora viene mi mejor toma.', 'Toma esta carta.'],
      win: ['Bravo, bravo, gran actuación.', 'El público me aplaude.'],
      lose: ['Bueno, era una comedia.', 'Me robaron la escena.'],
    },
  },
  {
    id: 'conservador',
    name: 'El Conservador',
    badge: 'CONSERVADOR',
    tagline: 'Cuida los puntos y espera su momento.',
    playStyle: 'patient',
    thresholds: {
      envidoCall: 28,
      envidoRaise: 31,
      envidoFalta: 33,
      envidoAccept: 30,
      trucoCall: 84,
      trucoRaise: 90,
      trucoAccept: 82,
      bluffChance: 0.02,
      patience: 0.9,
      situational: 0.7,
    },
    lines: {
      greet: ['Despacio y sin apuro.', 'Cuidemos los puntos.'],
      envido: ['Envido, pero tengo cartas.', 'Envido, con lo justo.'],
      realEnvido: ['Real Envido, tengo 30 seguro.', 'Real Envido, no lo hago por gusto.'],
      faltaEnvido: ['Falta Envido, tengo las mejores.', 'Falta Envido, esto es seguro.'],
      truco: ['Truco, tengo mano fuerte.', 'Truco, con cuidado pero truco.'],
      retruco: ['Retruco, tengo dos cartas grandes.', 'Retruco, no es por presumir.'],
      valeCuatro: ['Vale cuatro, es lo único que corresponde.', 'Vale cuatro, tengo todo seguro.'],
      quiero: ['Quiero, si tengo con qué.', 'Quiero, tengo puntos claros.'],
      noQuiero: ['No quiero, no arriesgo.', 'No quiero, guardo para después.'],
      play: ['Juego tranquilo.', 'Voy con la carta segura.', 'Despacito, pero seguro.'],
      win: ['Como debe ser.', 'El orden siempre gana.'],
      lose: ['Se me fue la mano, paciencia.', 'Me apuré, no corresponde.'],
    },
  },
  {
    id: 'kamikaze',
    name: 'El Kamikaze',
    badge: 'KAMIKAZE',
    tagline: 'Le gusta cantar todo y arriesgar.',
    playStyle: 'aggressive',
    thresholds: {
      envidoCall: 5,
      envidoRaise: 10,
      envidoFalta: 14,
      envidoAccept: 4,
      trucoCall: 40,
      trucoRaise: 45,
      trucoAccept: 38,
      bluffChance: 0.6,
      patience: 0.05,
      situational: 0.1,
    },
    lines: {
      greet: ['¡Vamos a romper todo!', '¡No me importa nada!'],
      envido: ['¡Envido!', '¡Envido ya mismo!'],
      realEnvido: ['¡Real Envido, sin dudar!', '¡Real Envido!'],
      faltaEnvido: ['¡Falta Envido, todo!', '¡Falta Envido, dale!'],
      truco: ['¡Truco!', '¡Truco, qué rico!'],
      retruco: ['¡Retruco!', '¡Retruco, sigo!'],
      valeCuatro: ['¡Vale cuatro, vamo!', '¡Vale cuatro!'],
      quiero: ['¡Quiero, obvio!', '¡Quiero, dale que va!'],
      noQuiero: ['No quiero, pero me hierve la sangre.', 'No quiero, la próxima te como.'],
      play: ['¡Tomo la carta más fuerte!', '¡Voy con todo!', '¡Que sea lo que sea!'],
      win: ['¡Gané, golazo!', '¡A la casa!'],
      lose: ['¡No importa, la próxima va!', '¡Estuvo cerca, seguimos!'],
    },
  },
  {
    id: 'senas',
    name: 'El de las Señas',
    badge: 'SEÑAS',
    tagline: 'Lee la mano y juega prolijo.',
    playStyle: 'smart',
    thresholds: {
      envidoCall: 22,
      envidoRaise: 27,
      envidoFalta: 31,
      envidoAccept: 24,
      trucoCall: 72,
      trucoRaise: 80,
      trucoAccept: 68,
      bluffChance: 0.12,
      patience: 0.75,
      situational: 0.8,
    },
    lines: {
      greet: ['Lo que dicen las cartas, nomás.', 'Voy leyendo la mesa.'],
      envido: ['Envido, las cartas hablan.', 'Envido, tengo buenas señas.'],
      realEnvido: ['Real Envido, las cartas acompañan.', 'Real Envido, sé lo que tengo.'],
      faltaEnvido: ['Falta Envido, están todas las señas.', 'Falta Envido, no hace falta más.'],
      truco: ['Truco, la mano está madura.', 'Truco, las cartas me lo piden.'],
      retruco: ['Retruco, las señas son claras.', 'Retruco, esto marcha.'],
      valeCuatro: ['Vale cuatro, no hay dudas.', 'Vale cuatro, el mazo habló.'],
      quiero: ['Quiero, las cartas me acompañan.', 'Quiero, el envido está ahí.'],
      noQuiero: ['No quiero, las cartas no ayudan.', 'No quiero, esta vez no veo señas.'],
      play: ['Eligo la que pide la mano.', 'Esta es la que conviene.', 'Voy con la que marca la mano.'],
      win: ['Las cartas saben.', 'Ya lo decía esta mano.'],
      lose: ['Las cartas no siempre ayudan.', 'Leí mal las señas.'],
    },
  },
  {
    id: 'psicologo',
    name: 'El Psicólogo',
    badge: 'PSICÓLOGO',
    tagline: 'Presiona según el marcador y tus gestos.',
    playStyle: 'smart',
    thresholds: {
      envidoCall: 20,
      envidoRaise: 25,
      envidoFalta: 30,
      envidoAccept: 20,
      trucoCall: 68,
      trucoRaise: 76,
      trucoAccept: 64,
      bluffChance: 0.18,
      patience: 0.6,
      situational: 1,
    },
    lines: {
      greet: ['Primero hay que leer al rival.', 'Vamos a jugar con la cabeza del otro.'],
      envido: ['Envido, a ver cómo reaccionás.', 'Envido, quiero psicopatear.'],
      realEnvido: ['Real Envido, te presiono un poco.', 'Real Envido, ¿qué me contestás?'],
      faltaEnvido: ['Falta Envido, te pongo contra la pared.', 'Falta Envido, jugá con presión.'],
      truco: ['Truco, a ver si te quiebro.', 'Truco, quiero ver tu gesto.'],
      retruco: ['Retruco, apuesto a que aflojás.', 'Retruco, sigo leyéndote.'],
      valeCuatro: ['Vale cuatro, te tengo estudiado.', 'Vale cuatro, caés seguro.'],
      quiero: ['Quiero, te leo y no me asustás.', 'Quiero, sé que no tenés tanto.'],
      noQuiero: ['No quiero, te lo dejo para el próximo round.', 'No quiero, no me sirve la oferta.'],
      play: ['Juego para ver cómo reaccionás.', 'Tiro esta y observo.', 'A ver qué hacés con esta carta.'],
      win: ['Te leí como un libro abierto.', 'Psicología pura.'],
      lose: ['Me leíste vos a mí.', 'Bien jugado, reconocido.'],
    },
  },
  {
    id: 'bocon',
    name: 'El Bocón',
    badge: 'BOCÓN',
    tagline: 'Habla mucho y canta truco a cada rato.',
    playStyle: 'aggressive',
    thresholds: {
      envidoCall: 14,
      envidoRaise: 20,
      envidoFalta: 26,
      envidoAccept: 16,
      trucoCall: 52,
      trucoRaise: 62,
      trucoAccept: 50,
      bluffChance: 0.35,
      patience: 0.2,
      situational: 0.3,
    },
    lines: {
      greet: ['¡Preparate que acá habla el campeón!', '¡Truco, envido y lo que quieras!'],
      envido: ['¡Envido alto, ni lo dudes!', '¡Envido, que tengo 30 seguro!'],
      realEnvido: ['¡Real Envido, así te habla un ganador!', '¡Real Envido y después hablamos!'],
      faltaEnvido: ['¡Falta Envido, la partida es mía!', '¡Falta Envido, acá no hay rival!'],
      truco: ['¡Truco!', '¡Truco, que soy el mejor!'],
      retruco: ['¡Retruco, dale para adelante!', '¡Retruco, no me hagas calentar!'],
      valeCuatro: ['¡Vale cuatro, cerrame la puerta!', '¡Vale cuatro, soy leyenda!'],
      quiero: ['¡Quiero, obvio que quiero!', '¡Quiero, qué pregunta!'],
      noQuiero: ['¡No quiero, pero te tapo la boca después!', '¡No quiero y mirá cómo tiemblo!'],
      play: ['¡Tomá esta carta, campeón!', '¡Juego y te miro!', '¡Ahí va la mía!'],
      win: ['¡Soy el rey del truco!', '¡Gané y lo dije!'],
      lose: ['¡Tuve mala suerte, nada más!', '¡La próxima te toco de las mías!'],
    },
  },
];

export const BOT_PERSONALITY_IDS: BotPersonalityId[] = BOT_PERSONALITIES.map(
  (personality) => personality.id,
);

export function getPersonalityById(id: BotPersonalityId): BotPersonality {
  return BOT_PERSONALITIES.find((personality) => personality.id === id) ?? BOT_PERSONALITIES[0];
}

export function getRandomPersonality(rng: () => number = Math.random): BotPersonality {
  const index = Math.floor(rng() * BOT_PERSONALITIES.length);
  return BOT_PERSONALITIES[Math.min(BOT_PERSONALITIES.length - 1, index)];
}

export function pickReaction(
  personality: BotPersonality,
  context: BotReactionContext,
  rng: () => number = Math.random,
): string {
  const pool = personality.lines[context] ?? BASE_LINES[context];
  if (!pool || pool.length === 0) return BASE_LINES.greet[0];
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

export interface BotDecision {
  action: BotAction;
  reaction: string;
}

export type BotAction =
  | { type: 'play'; cardId: string }
  | { type: 'envido'; call: EnvidoCallType }
  | { type: 'truco'; call: TrucoCallType }
  | { type: 'quiero' }
  | { type: 'noQuiero' }
  | { type: 'mazo' };

const BOT: PlayerId = 'ellos';

export function handStrength(cards: Card[]): number {
  if (cards.length === 0) return 0;
  const strengths = cards.map(cardStrength).sort((a, b) => b - a);
  const top = strengths[0];
  const average = strengths.reduce((sum, value) => sum + value, 0) / strengths.length;
  return Math.round(top * 0.6 + average * 0.4);
}

function adjustEnvidoThreshold(
  base: number,
  state: GameState,
  personality: BotPersonality,
): number {
  const situational = personality.thresholds.situational;
  if (situational <= 0) return base;
  const diff = state.scores.ellos - state.scores.nosotros;
  const adjustment = Math.max(-5, Math.min(5, diff * 0.5 * situational));
  return Math.max(0, Math.min(33, base + adjustment));
}

function adjustHandThreshold(
  base: number,
  state: GameState,
  personality: BotPersonality,
): number {
  const situational = personality.thresholds.situational;
  if (situational <= 0) return base;
  const diff = state.scores.ellos - state.scores.nosotros;
  const adjustment = Math.max(-5, Math.min(5, diff * 0.8 * situational));
  return Math.max(40, Math.min(100, base + adjustment));
}

function envidoContext(type: EnvidoCallType): BotReactionContext {
  if (type === 'realEnvido') return 'realEnvido';
  if (type === 'faltaEnvido') return 'faltaEnvido';
  return 'envido';
}

function trucoContext(type: TrucoCallType): BotReactionContext {
  if (type === 'retruco') return 'retruco';
  if (type === 'valeCuatro') return 'valeCuatro';
  return 'truco';
}

function decideEnvidoResponse(
  state: GameState,
  personality: BotPersonality,
  pendingType: EnvidoCallType,
  rng: () => number,
): BotDecision {
  const score = envidoScore(state.originalHands.ellos);
  const penalty = pendingType === 'realEnvido' ? 2 : pendingType === 'faltaEnvido' ? 4 : 0;
  const acceptThreshold =
    adjustEnvidoThreshold(personality.thresholds.envidoAccept, state, personality) + penalty;
  const wants = score >= acceptThreshold || rng() < personality.thresholds.bluffChance;

  if (!wants) {
    return {
      action: { type: 'noQuiero' },
      reaction: pickReaction(personality, 'noQuiero', rng),
    };
  }

  const raiseOptions = getLegalEnvidoCalls(state, BOT);
  const faltaThreshold = adjustEnvidoThreshold(
    personality.thresholds.envidoFalta,
    state,
    personality,
  );
  const raiseThreshold = adjustEnvidoThreshold(
    personality.thresholds.envidoRaise,
    state,
    personality,
  );

  if (
    pendingType === 'envido' &&
    raiseOptions.includes('faltaEnvido') &&
    score >= faltaThreshold
  ) {
    return {
      action: { type: 'envido', call: 'faltaEnvido' },
      reaction: pickReaction(personality, 'faltaEnvido', rng),
    };
  }

  if (raiseOptions.includes('realEnvido') && score >= raiseThreshold) {
    return {
      action: { type: 'envido', call: 'realEnvido' },
      reaction: pickReaction(personality, 'realEnvido', rng),
    };
  }

  if (
    pendingType === 'realEnvido' &&
    raiseOptions.includes('faltaEnvido') &&
    score >= faltaThreshold
  ) {
    return {
      action: { type: 'envido', call: 'faltaEnvido' },
      reaction: pickReaction(personality, 'faltaEnvido', rng),
    };
  }

  return {
    action: { type: 'quiero' },
    reaction: pickReaction(personality, 'quiero', rng),
  };
}

function decideTrucoResponse(
  state: GameState,
  personality: BotPersonality,
  pendingType: TrucoCallType,
  rng: () => number,
): BotDecision {
  const power = handStrength(state.hands.ellos);
  const penalty = pendingType === 'retruco' ? 4 : pendingType === 'valeCuatro' ? 8 : 0;
  const acceptThreshold =
    adjustHandThreshold(personality.thresholds.trucoAccept, state, personality) + penalty;
  const wants = power >= acceptThreshold || rng() < personality.thresholds.bluffChance;

  if (!wants) {
    return {
      action: { type: 'noQuiero' },
      reaction: pickReaction(personality, 'noQuiero', rng),
    };
  }

  const raiseOptions = getLegalTrucoCalls(state, BOT);
  const raiseThreshold = adjustHandThreshold(
    personality.thresholds.trucoRaise,
    state,
    personality,
  );

  if (raiseOptions.includes('valeCuatro') && power >= raiseThreshold + 4) {
    return {
      action: { type: 'truco', call: 'valeCuatro' },
      reaction: pickReaction(personality, 'valeCuatro', rng),
    };
  }

  if (raiseOptions.includes('retruco') && power >= raiseThreshold) {
    return {
      action: { type: 'truco', call: 'retruco' },
      reaction: pickReaction(personality, 'retruco', rng),
    };
  }

  return {
    action: { type: 'quiero' },
    reaction: pickReaction(personality, 'quiero', rng),
  };
}

function decideEnvidoInitiation(
  state: GameState,
  personality: BotPersonality,
  rng: () => number,
): BotDecision | null {
  const options = getLegalEnvidoCalls(state, BOT);
  if (options.length === 0) return null;

  const score = envidoScore(state.originalHands.ellos);
  const callThreshold = adjustEnvidoThreshold(
    personality.thresholds.envidoCall,
    state,
    personality,
  );
  const raiseThreshold = adjustEnvidoThreshold(
    personality.thresholds.envidoRaise,
    state,
    personality,
  );
  const faltaThreshold = adjustEnvidoThreshold(
    personality.thresholds.envidoFalta,
    state,
    personality,
  );

  let chosen: EnvidoCallType | null = null;

  if (options.includes('faltaEnvido') && score >= faltaThreshold) {
    chosen = 'faltaEnvido';
  } else if (options.includes('realEnvido') && score >= raiseThreshold) {
    chosen = 'realEnvido';
  } else if (options.includes('envido') && score >= callThreshold) {
    chosen = 'envido';
  } else if (rng() < personality.thresholds.bluffChance) {
    chosen = options.includes('envido') ? 'envido' : options[0];
  }

  if (!chosen) return null;

  return {
    action: { type: 'envido', call: chosen },
    reaction: pickReaction(personality, envidoContext(chosen), rng),
  };
}

function decideTrucoCalling(
  state: GameState,
  personality: BotPersonality,
  rng: () => number,
): BotDecision | null {
  const options = getLegalTrucoCalls(state, BOT);
  if (options.length === 0) return null;

  const power = handStrength(state.hands.ellos);
  const callThreshold = adjustHandThreshold(
    personality.thresholds.trucoCall,
    state,
    personality,
  );
  const raiseThreshold = adjustHandThreshold(
    personality.thresholds.trucoRaise,
    state,
    personality,
  );

  let chosen: TrucoCallType | null = null;

  if (options.includes('valeCuatro') && power >= raiseThreshold + 4) {
    chosen = 'valeCuatro';
  } else if (options.includes('retruco') && power >= raiseThreshold) {
    chosen = 'retruco';
  } else if (
    options.includes('truco') &&
    (power >= callThreshold || rng() < personality.thresholds.bluffChance)
  ) {
    chosen = 'truco';
  } else if (rng() < personality.thresholds.bluffChance * 0.5) {
    chosen = options[0];
  }

  if (!chosen) return null;

  return {
    action: { type: 'truco', call: chosen },
    reaction: pickReaction(personality, trucoContext(chosen), rng),
  };
}

function chooseCard(
  state: GameState,
  personality: BotPersonality,
  rng: () => number,
): Card | null {
  const cards = state.hands.ellos;
  if (cards.length === 0) return null;

  const sorted = [...cards].sort((a, b) => cardStrength(a) - cardStrength(b));
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];
  const style = personality.playStyle;

  if (state.currentTrick.length === 0) {
    if (style === 'aggressive') return highest;
    if (style === 'random') return cards[Math.min(cards.length - 1, Math.floor(rng() * cards.length))];
    if (style === 'patient') {
      const power = handStrength(cards);
      return power >= personality.thresholds.trucoCall ? highest : lowest;
    }
    const power = handStrength(cards);
    return power >= 68 ? highest : lowest;
  }

  const opponentPlay = state.currentTrick[0];
  const winning = sorted.filter((card) => cardStrength(card) > cardStrength(opponentPlay.card));

  if (winning.length === 0) {
    if (style === 'aggressive') return highest;
    if (style === 'random') return cards[Math.min(cards.length - 1, Math.floor(rng() * cards.length))];
    return lowest;
  }

  if (style === 'aggressive') return winning[winning.length - 1];
  if (style === 'random') {
    return winning[Math.min(winning.length - 1, Math.floor(rng() * winning.length))];
  }
  return winning[0];
}

function decidePlay(
  state: GameState,
  personality: BotPersonality,
  rng: () => number,
): BotDecision | null {
  const card = chooseCard(state, personality, rng);
  if (!card) return null;
  return {
    action: { type: 'play', cardId: card.id },
    reaction: pickReaction(personality, 'play', rng),
  };
}

export function decideBotAction(
  state: GameState,
  personality: BotPersonality,
  rng: () => number = Math.random,
): BotDecision | null {
  if (state.status !== 'playing') return null;

  const pending = state.pendingCall;
  if (pending) {
    if (pending.caller === BOT) return null;
    if (pending.type === 'envido' || pending.type === 'realEnvido' || pending.type === 'faltaEnvido') {
      return decideEnvidoResponse(state, personality, pending.type, rng);
    }
    return decideTrucoResponse(state, personality, pending.type, rng);
  }

  if (state.turn !== BOT) return null;

  const envidoDecision = decideEnvidoInitiation(state, personality, rng);
  if (envidoDecision) return envidoDecision;

  const trucoDecision = decideTrucoCalling(state, personality, rng);
  if (trucoDecision) return trucoDecision;

  return decidePlay(state, personality, rng);
}

export function applyBotAction(state: GameState, action: BotAction): GameState {
  switch (action.type) {
    case 'play':
      return playCard(state, BOT, action.cardId);
    case 'envido':
      return callEnvido(state, BOT, action.call);
    case 'truco':
      return callTruco(state, BOT, action.call);
    case 'quiero':
      return respondQuiero(state, BOT);
    case 'noQuiero':
      return respondNoQuiero(state, BOT);
    case 'mazo':
      return goToMazo(state, BOT);
  }
}
