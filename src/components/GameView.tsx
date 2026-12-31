import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isMuted, playCue, setMuted, type SoundCue } from '@/audio/soundEvents';
import { FannedHand } from '@/components/FannedHand';
import { GameCallBar } from '@/components/GameCallBar';
import { MatchstickHud } from '@/components/MatchstickHud';
import { MateProp } from '@/components/MateProp';
import { PlayingCard } from '@/components/PlayingCard';
import { TrickHistory } from '@/components/TrickHistory';
import { TrickTable } from '@/components/TrickTable';
import { WoodBackground } from '@/components/WoodBackground';
import {
  applyBotAction,
  decideBotAction,
  getRandomPersonality,
  pickReaction,
  type BotAction,
  type BotPersonality,
} from '@/game/botPersonalities';
import {
  callEnvido,
  callName,
  callTruco,
  canGoToMazo,
  createGameState,
  getLegalEnvidoCalls,
  getLegalTrucoCalls,
  goToMazo,
  playCard,
  respondNoQuiero,
  respondQuiero,
  startNextHand,
  type CallType,
  type EnvidoCallType,
  type GameState,
  type TrucoCallType,
} from '@/game/engine';
import { getEnvidoBreakdown } from '@/game/envido';
import {
  opponentOf,
  type Card,
  type PlayerId,
  type Target,
  type TrickPlay,
} from '@/game/types';
import { Colors } from '@/theme/colors';

const PRESENTATION_TIMING = {
  botMoveMinMs: 800,
  botMoveSpreadMs: 350,
  trickReadMs: 900,
  handCloseMs: 1200,
} as const;

const TEAM_ORDER: PlayerId[] = ['nosotros', 'ellos'];

const DECK_CARD: Card = { id: 'deck-card', suit: 'espada', rank: 1, value: 1 };

interface Remate {
  text: string;
  detail: string;
}

function sideName(player: PlayerId): string {
  return player === 'nosotros' ? 'Yo' : 'Él';
}

function cueForCall(type: CallType): SoundCue {
  if (type === 'envido' || type === 'realEnvido' || type === 'faltaEnvido') return 'envido';
  return 'truco';
}

function cueForBotAction(action: BotAction): SoundCue {
  switch (action.type) {
    case 'play':
      return 'card';
    case 'envido':
      return 'envido';
    case 'truco':
      return 'truco';
    case 'quiero':
    case 'noQuiero':
    case 'mazo':
      return 'call';
  }
}

function getRemate(game: GameState): Remate | null {
  if (!game.handWinner || (game.status !== 'handWon' && game.status !== 'matchWon')) {
    return null;
  }

  const winner = sideName(game.handWinner);
  const points = game.lastEvent?.points ?? 0;
  const unit = points === 1 ? 'punto' : 'puntos';
  const matchWon = game.status === 'matchWon';

  if (game.handEndReason === 'cards') {
    const wonFirstTwo =
      game.tricks.length >= 2 &&
      game.tricks[0].winner === game.handWinner &&
      game.tricks[1].winner === game.handWinner;

    if (matchWon || wonFirstTwo) {
      return {
        text: '¡Son buenas!',
        detail: `${winner} ${matchWon ? 'gana la partida' : 'gana la mano'} · +${points} ${unit}`,
      };
    }

    return {
      text: 'Mano ganada',
      detail: `${winner} se lleva la mano · +${points} ${unit}`,
    };
  }

  if (game.handEndReason === 'envido') {
    return {
      text: '¡Son buenas!',
      detail: `${winner} cierra la partida con el envido · +${points} ${unit}`,
    };
  }

  if (game.handEndReason === 'mazo') {
    return {
      text: matchWon ? 'Partida ganada' : 'Cierre de mano',
      detail: `${winner} suma ${points} ${unit} · rival al mazo`,
    };
  }

  return {
    text: matchWon ? 'Partida ganada' : 'Cierre de mano',
    detail: `${winner} suma ${points} ${unit} · rival no quiso`,
  };
}

function ActionButton({
  label,
  onPress,
  tone = 'default',
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  tone?: 'default' | 'gold' | 'danger';
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        tone === 'gold' && styles.actionButtonGold,
        tone === 'danger' && styles.actionButtonDanger,
        disabled && styles.actionButtonDisabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <Text
        style={[
          styles.actionButtonText,
          tone === 'gold' && styles.actionButtonTextGold,
          tone === 'danger' && styles.actionButtonTextDanger,
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function GameView() {
  const [personality, setPersonality] = useState<BotPersonality>(() => getRandomPersonality());
  const [game, setGame] = useState<GameState>(() => createGameState(15));
  const [botReaction, setBotReaction] = useState<string>(() => pickReaction(personality, 'greet'));
  const [muted, setMutedState] = useState<boolean>(() => isMuted());
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [dismissedEnvidoId, setDismissedEnvidoId] = useState<string | null>(null);
  const [handCloseReady, setHandCloseReady] = useState(false);
  const [readingPause, setReadingPause] = useState(false);

  const pending = game.pendingCall;
  const responder = pending ? opponentOf(pending.caller) : null;
  const actor: PlayerId | null =
    game.status === 'playing' ? (pending ? responder : game.turn) : null;
  const envidoResult = game.envidoResult;
  const envidoModalVisible = envidoResult !== null && envidoResult.id !== dismissedEnvidoId;
  const remate = getRemate(game);

  const humanActor = actor === 'nosotros';
  const humanResponder = pending !== null && responder === 'nosotros';
  const humanTurnNoPending =
    game.status === 'playing' && pending === null && game.turn === 'nosotros';
  const controlsLocked = envidoModalVisible || settingsVisible || readingPause;
  const humanCanPlay = humanTurnNoPending && !controlsLocked;

  const beginNewMatch = (target: Target) => {
    const nextPersonality = getRandomPersonality();
    setPersonality(nextPersonality);
    setGame(createGameState(target));
    setBotReaction(pickReaction(nextPersonality, 'greet'));
    setDismissedEnvidoId(null);
    setHandCloseReady(false);
    setReadingPause(false);
    playCue('reset');
  };

  const handleHumanPlay = (cardId: string) => {
    if (controlsLocked) return;
    const next = playCard(game, 'nosotros', cardId);
    if (next === game) return;
    setGame(next);
    playCue('card');
  };

  const handleHumanEnvidoCall = (type: EnvidoCallType) => {
    if (controlsLocked) return;
    const next = callEnvido(game, 'nosotros', type);
    if (next === game) return;
    setGame(next);
    playCue(cueForCall(type));
  };

  const handleHumanTrucoCall = (type: TrucoCallType) => {
    if (controlsLocked) return;
    const next = callTruco(game, 'nosotros', type);
    if (next === game) return;
    setGame(next);
    playCue(cueForCall(type));
  };

  const handleHumanQuiero = () => {
    if (controlsLocked) return;
    const next = respondQuiero(game, 'nosotros');
    if (next === game) return;
    setGame(next);
    playCue('call');
  };

  const handleHumanNoQuiero = () => {
    if (controlsLocked) return;
    const next = respondNoQuiero(game, 'nosotros');
    if (next === game) return;
    setGame(next);
    playCue('call');
  };

  const handleHumanMazo = () => {
    if (controlsLocked) return;
    const next = goToMazo(game, 'nosotros');
    if (next === game) return;
    setGame(next);
    playCue('call');
  };

  const handleTarget = (target: Target) => {
    if (target === game.target) return;
    if (game.scores.nosotros === 0 && game.scores.ellos === 0) {
      beginNewMatch(target);
      return;
    }
    Alert.alert(
      'Cambiar modalidad',
      `¿Empezar una partida nueva a ${target} puntos?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Empezar',
          onPress: () => beginNewMatch(target),
        },
      ],
    );
  };

  const handleReset = () => {
    Alert.alert(
      'Reiniciar partida',
      '¿Seguro que querés empezar una partida nueva?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reiniciar',
          style: 'destructive',
          onPress: () => beginNewMatch(game.target),
        },
      ],
    );
  };

  const handleNextHand = () => {
    if (!handCloseReady || envidoModalVisible) return;
    const next = startNextHand(game);
    if (next === game) return;
    setDismissedEnvidoId(null);
    setHandCloseReady(false);
    setGame(next);
    setBotReaction(pickReaction(personality, 'greet'));
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  const handleDismissEnvido = () => {
    if (!envidoResult) return;
    setDismissedEnvidoId(envidoResult.id);
  };

  const handleSettingsTarget = (target: Target) => {
    setSettingsVisible(false);
    handleTarget(target);
  };

  const handleSettingsReset = () => {
    setSettingsVisible(false);
    handleReset();
  };

  useEffect(() => {
    if (game.status !== 'playing' || game.tricks.length === 0) {
      setReadingPause(false);
      return;
    }
    setReadingPause(true);
    const timer = setTimeout(() => setReadingPause(false), PRESENTATION_TIMING.trickReadMs);
    return () => clearTimeout(timer);
  }, [game.status, game.tricks.length]);

  useEffect(() => {
    if (game.status !== 'playing') return;
    if (envidoModalVisible || settingsVisible || readingPause) return;

    const botResponding = pending !== null && opponentOf(pending.caller) === 'ellos';
    const botTurn = pending === null && game.turn === 'ellos';
    if (!botResponding && !botTurn) return;

    const delay =
      PRESENTATION_TIMING.botMoveMinMs +
      Math.floor(Math.random() * PRESENTATION_TIMING.botMoveSpreadMs);
    const timer = setTimeout(() => {
      const decision = decideBotAction(game, personality);
      if (!decision) return;
      const next = applyBotAction(game, decision.action);
      if (next === game) return;
      setGame(next);
      setBotReaction(decision.reaction);
      playCue(cueForBotAction(decision.action));
    }, delay);

    return () => clearTimeout(timer);
  }, [game, pending, personality, envidoModalVisible, settingsVisible, readingPause]);

  useEffect(() => {
    if (game.status !== 'handWon' && game.status !== 'matchWon') return;

    if (game.handWinner === 'ellos') {
      setBotReaction(pickReaction(personality, 'win'));
    } else if (game.handWinner === 'nosotros') {
      setBotReaction(pickReaction(personality, 'lose'));
    }

    playCue(game.status === 'matchWon' ? 'match' : 'hand');
  }, [game.status, game.handWinner, personality]);

  useEffect(() => {
    if (game.status !== 'handWon' && game.status !== 'matchWon') {
      setHandCloseReady(false);
      return;
    }
    if (envidoModalVisible || settingsVisible) {
      setHandCloseReady(false);
      return;
    }

    setHandCloseReady(false);
    const timer = setTimeout(() => setHandCloseReady(true), PRESENTATION_TIMING.handCloseMs);
    return () => clearTimeout(timer);
  }, [game.status, game.handWinner, envidoModalVisible, settingsVisible]);

  const envidoOptions = humanActor ? getLegalEnvidoCalls(game, 'nosotros') : [];
  const trucoOptions = humanActor ? getLegalTrucoCalls(game, 'nosotros') : [];
  const mazoAvailable = humanActor ? canGoToMazo(game, 'nosotros') : false;

  const displayPlays: TrickPlay[] =
    game.currentTrick.length > 0
      ? game.currentTrick
      : game.tricks.length > 0
        ? game.tricks[game.tricks.length - 1].plays
        : [];

  const tableTitle =
    game.currentTrick.length > 0
      ? `Baza ${game.tricks.length + 1}`
      : game.tricks.length > 0
        ? `Baza ${game.tricks.length}`
        : 'Mesa';

  const ellosFaceDown = game.status === 'playing';
  const rivalInitial =
    personality.name.replace(/^(El|La)\s+/i, '').charAt(0).toUpperCase() || 'R';

  const botPendingCall =
    pending && pending.caller === 'ellos' ? `${callName(pending.type).toUpperCase()}.` : null;
  const bubbleText = botPendingCall ?? botReaction;

  let playerHint = '';
  if (envidoModalVisible) {
    playerHint = 'Resolviendo el envido...';
  } else if (readingPause) {
    playerHint = 'Mirá la mesa...';
  } else if (game.status === 'playing' && pending) {
    playerHint = humanResponder
      ? 'Te toca responder el canto'
      : `${personality.name} está respondiendo...`;
  } else if (game.status === 'playing' && game.turn === 'ellos') {
    playerHint = `${personality.name} está pensando...`;
  } else if (humanCanPlay) {
    playerHint = 'Tocá una carta para jugar';
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <WoodBackground />

      <View style={styles.root}>
        <View style={styles.hudWrapper}>
          <MatchstickHud
            nosotros={game.scores.nosotros}
            ellos={game.scores.ellos}
            target={game.target}
            activeSide={actor}
            onSettingsPress={() => setSettingsVisible(true)}
            onSelectTarget={handleTarget}
          />
        </View>

        <View style={styles.table}>
          <View style={styles.rivalZone}>
            <View style={styles.rivalRow}>
              <View style={styles.rivalProfile}>
                <View style={[styles.avatar, actor === 'ellos' && styles.avatarActive]}>
                  <Text style={styles.avatarText}>{rivalInitial}</Text>
                </View>
                <View style={styles.rivalInfo}>
                  <Text
                    style={[styles.rivalName, actor === 'ellos' && styles.rivalNameActive]}
                    numberOfLines={1}>
                    {personality.name}
                  </Text>
                  <Text style={styles.rivalTagline} numberOfLines={1}>
                    {personality.tagline}
                  </Text>
                  <View style={styles.rivalMeta}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText} numberOfLines={1}>
                        {personality.badge}
                      </Text>
                    </View>
                    {game.mano === 'ellos' && (
                      <View style={styles.manoTag}>
                        <Text style={styles.manoTagText}>MANO</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              <View style={styles.rivalCards}>
                {[0, 1, 2].map((index) => {
                  const card = game.hands.ellos[index];
                  if (!card) {
                    return (
                      <View
                        key={`empty-${index}`}
                        style={[
                          styles.rivalCardSlot,
                          styles.rivalCardEmpty,
                          index > 0 && styles.rivalCardOverlap,
                        ]}
                      />
                    );
                  }
                  return (
                    <View
                      key={card.id}
                      style={[
                        styles.rivalCardSlot,
                        index > 0 && styles.rivalCardOverlap,
                      ]}>
                      <PlayingCard
                        card={card}
                        faceDown={ellosFaceDown}
                        size="small"
                        disabled
                      />
                    </View>
                  );
                })}
              </View>

              <View style={styles.deckStack}>
                <View style={styles.deckOffset} />
                <PlayingCard card={DECK_CARD} faceDown size="small" disabled />
                <Text style={styles.deckLabel}>MAZO</Text>
              </View>
            </View>

            <View style={styles.bubbleRow}>
              <View style={styles.speechBubble}>
                <Text style={styles.speechBubbleText} numberOfLines={2}>
                  {bubbleText}
                </Text>
              </View>
              <MateProp />
            </View>
          </View>

          <ScrollView
            style={styles.centerZone}
            contentContainerStyle={styles.centerContent}
            showsVerticalScrollIndicator={false}>
            <Text style={styles.tableLabel}>{tableTitle}</Text>
            <TrickTable plays={displayPlays} />
            <Text style={styles.eventMessage} numberOfLines={2}>
              {game.lastEvent?.message ?? ''}
            </Text>

            <TrickHistory tricks={game.tricks} />

            {remate && (
              <View style={styles.remateBanner}>
                <Text style={styles.remateTitle}>{remate.text}</Text>
                <Text style={styles.remateDetail}>{remate.detail}</Text>
              </View>
            )}

            {game.status === 'playing' && pending && actor === 'ellos' && (
              <View style={styles.thinkingBox}>
                <Text style={styles.thinkingText}>
                  {personality.name} está pensando la respuesta...
                </Text>
              </View>
            )}

            {game.status === 'playing' && !pending && actor === 'ellos' && (
              <View style={styles.thinkingBox}>
                <Text style={styles.thinkingText}>
                  {personality.name} está pensando su jugada...
                </Text>
              </View>
            )}

            {game.status === 'handWon' && (
              <ActionButton
                label="Siguiente mano"
                tone="gold"
                disabled={!handCloseReady}
                onPress={handleNextHand}
              />
            )}

            {game.status === 'matchWon' && (
              <ActionButton
                label="Nueva partida"
                tone="gold"
                disabled={!handCloseReady}
                onPress={() => beginNewMatch(game.target)}
              />
            )}
          </ScrollView>

          <View style={styles.playerZone}>
            <View style={styles.playerHeader}>
              <View style={styles.playerNameRow}>
                <Text
                  style={[
                    styles.playerName,
                    actor === 'nosotros' && styles.playerNameActive,
                  ]}>
                  Yo
                </Text>
                {game.mano === 'nosotros' && (
                  <View style={styles.manoTag}>
                    <Text style={styles.manoTagText}>MANO</Text>
                  </View>
                )}
                {actor === 'nosotros' && !pending && (
                  <Text style={styles.turnTag}>Tu turno</Text>
                )}
              </View>
              {playerHint.length > 0 && (
                <Text style={styles.playerHint} numberOfLines={1}>
                  {playerHint}
                </Text>
              )}
            </View>
            <FannedHand
              cards={game.hands.nosotros}
              disabled={!humanCanPlay}
              onPlay={handleHumanPlay}
            />
          </View>
        </View>

        <GameCallBar
          pending={pending}
          responderIsHuman={humanResponder}
          humanTurn={humanTurnNoPending}
          locked={controlsLocked}
          envidoOptions={envidoOptions}
          trucoOptions={trucoOptions}
          mazoAvailable={mazoAvailable}
          onQuiero={handleHumanQuiero}
          onNoQuiero={handleHumanNoQuiero}
          onEnvido={handleHumanEnvidoCall}
          onTruco={handleHumanTrucoCall}
          onMazo={handleHumanMazo}
        />
      </View>

      <Modal
        visible={envidoModalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleDismissEnvido}>
        <View style={styles.modalBackdrop}>
          {envidoResult && (
            <View style={styles.envidoModal}>
              <Text style={styles.modalKicker}>ENVIDO QUERIDO</Text>
              <Text style={styles.modalTitle}>Careo de envido</Text>
              <Text style={styles.modalSub}>Cartas que cuentan y tanto de cada lado</Text>

              <View style={styles.envidoStakeRow}>
                <Text style={styles.envidoStakeLabel}>EN JUEGO</Text>
                <Text style={styles.envidoStakeValue}>
                  {envidoResult.stake} {envidoResult.stake === 1 ? 'punto' : 'puntos'}
                </Text>
              </View>

              <View style={styles.envidoTeams}>
                {TEAM_ORDER.map((player) => {
                  const isWinner = envidoResult.winner === player;
                  const score = envidoResult.scores[player];
                  const cards = game.originalHands[player];
                  const breakdown = getEnvidoBreakdown(cards);
                  const relevant = new Set(breakdown.cards.map((card) => card.id));
                  return (
                    <View
                      key={player}
                      style={[styles.envidoTeam, isWinner && styles.envidoTeamWinner]}>
                      <View style={styles.envidoTeamHeader}>
                        <Text
                          style={[
                            styles.envidoTeamName,
                            isWinner && styles.envidoTeamNameWinner,
                          ]}>
                          {sideName(player)}
                        </Text>
                        {isWinner && (
                          <View style={styles.envidoWinnerTag}>
                            <Text style={styles.envidoWinnerTagText}>GANADOR</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.envidoCards}>
                        {cards.map((card) => {
                          const counts = relevant.has(card.id);
                          return (
                            <View key={card.id} style={styles.envidoCardWrap}>
                              <PlayingCard
                                card={card}
                                size="small"
                                selected={counts}
                              />
                              {counts && (
                                <View style={styles.countingTag}>
                                  <Text style={styles.countingTagText}>CUENTA</Text>
                                </View>
                              )}
                            </View>
                          );
                        })}
                      </View>
                      <Text style={styles.envidoBreakdown}>{breakdown.detail}</Text>
                      <Text
                        style={[
                          styles.envidoPoints,
                          isWinner && styles.envidoPointsWinner,
                        ]}>
                        {score} {score === 1 ? 'punto' : 'puntos'} de envido
                      </Text>
                    </View>
                  );
                })}
              </View>

              <Text style={styles.envidoResultText}>
                {sideName(envidoResult.winner)} gana el envido
                {envidoResult.scores.nosotros === envidoResult.scores.ellos
                  ? ' por ser mano (empate)'
                  : ''}{' '}
                y suma {envidoResult.points}{' '}
                {envidoResult.points === 1 ? 'punto' : 'puntos'}.
              </Text>
              {envidoResult.stake > envidoResult.points && (
                <Text style={styles.envidoCapNote}>
                  Tope de partida: se sumaron {envidoResult.points} de {envidoResult.stake}.
                </Text>
              )}

              <ActionButton label="Continuar" tone="gold" onPress={handleDismissEnvido} />
            </View>
          )}
        </View>
      </Modal>

      <Modal
        visible={settingsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSettingsVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.settingsModal}>
            <Text style={styles.modalKicker}>MESA</Text>
            <Text style={styles.modalTitle}>Ajustes</Text>
            <Text style={styles.modalSub}>
              {personality.name} · a {game.target} puntos
            </Text>

            <View style={styles.settingsSection}>
              <Text style={styles.settingsLabel}>Sonido</Text>
              <ActionButton
                label={muted ? 'Sonido: silenciado' : 'Sonido: activado'}
                tone={muted ? 'default' : 'gold'}
                onPress={handleToggleMute}
              />
            </View>

            <View style={styles.settingsSection}>
              <Text style={styles.settingsLabel}>Modalidad</Text>
              <View style={styles.settingsTargets}>
                {([15, 30] as const).map((target) => {
                  const selected = game.target === target;
                  return (
                    <Pressable
                      key={target}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => handleSettingsTarget(target)}
                      style={[
                        styles.settingsTargetButton,
                        selected && styles.settingsTargetButtonSelected,
                      ]}>
                      <Text
                        style={[
                          styles.settingsTargetText,
                          selected && styles.settingsTargetTextSelected,
                        ]}>
                        A {target}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.settingsActions}>
              <ActionButton
                label="Reiniciar partida"
                tone="danger"
                onPress={handleSettingsReset}
              />
              <ActionButton label="Cerrar" onPress={() => setSettingsVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  root: {
    flex: 1,
  },
  hudWrapper: {
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  table: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 8,
    justifyContent: 'space-between',
  },
  rivalZone: {
    gap: 6,
  },
  rivalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rivalProfile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minWidth: 0,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(10, 6, 4, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarActive: {
    borderColor: Colors.gold,
    backgroundColor: 'rgba(198, 151, 73, 0.18)',
  },
  avatarText: {
    color: Colors.gold,
    fontSize: 16,
    fontWeight: '900',
  },
  rivalInfo: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  rivalName: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  rivalNameActive: {
    color: Colors.gold,
  },
  rivalTagline: {
    color: Colors.textSecondary,
    fontSize: 9.5,
    fontWeight: '600',
  },
  rivalMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  badge: {
    maxWidth: 96,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(198, 151, 73, 0.14)',
  },
  badgeText: {
    color: Colors.gold,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  rivalCards: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rivalCardSlot: {
    width: 48,
    height: 74,
  },
  rivalCardOverlap: {
    marginLeft: -12,
  },
  rivalCardEmpty: {
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(198, 151, 73, 0.25)',
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
  },
  deckStack: {
    width: 52,
    alignItems: 'center',
  },
  deckOffset: {
    position: 'absolute',
    top: 4,
    left: 6,
    width: 48,
    height: 74,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: '#24130C',
  },
  deckLabel: {
    marginTop: 2,
    color: Colors.goldDim,
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingLeft: 42,
    paddingRight: 2,
  },
  speechBubble: {
    flexShrink: 1,
    maxWidth: 270,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderTopLeftRadius: 3,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(8, 5, 3, 0.82)',
  },
  speechBubbleText: {
    color: Colors.wood,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  centerZone: {
    flex: 1,
  },
  centerContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 4,
  },
  tableLabel: {
    color: 'rgba(198, 151, 73, 0.8)',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  eventMessage: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 10,
    minHeight: 16,
  },
  remateBanner: {
    alignItems: 'center',
    gap: 1,
    maxWidth: '96%',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.gold,
    backgroundColor: 'rgba(198, 151, 73, 0.18)',
  },
  remateTitle: {
    color: Colors.gold,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  remateDetail: {
    color: Colors.wood,
    fontSize: 10.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  thinkingBox: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(198, 151, 73, 0.35)',
    backgroundColor: Colors.panel,
  },
  thinkingText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  playerZone: {
    alignItems: 'center',
    paddingBottom: 2,
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    paddingHorizontal: 4,
    minHeight: 20,
    gap: 8,
  },
  playerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  playerName: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  playerNameActive: {
    color: Colors.gold,
  },
  playerHint: {
    flex: 1,
    textAlign: 'right',
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  manoTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  manoTagText: {
    color: Colors.wood,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  turnTag: {
    color: Colors.gold,
    fontSize: 10,
    fontWeight: '700',
  },
  actionButton: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
    alignItems: 'center',
  },
  actionButtonGold: {
    borderColor: Colors.gold,
    backgroundColor: 'rgba(198, 151, 73, 0.18)',
  },
  actionButtonDanger: {
    borderColor: '#7A3A2A',
  },
  actionButtonDisabled: {
    opacity: 0.38,
  },
  actionButtonText: {
    color: Colors.wood,
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  actionButtonTextGold: {
    color: Colors.gold,
  },
  actionButtonTextDanger: {
    color: '#E08A72',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  envidoModal: {
    width: '100%',
    maxWidth: 370,
    backgroundColor: Colors.woodDark,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.gold,
    padding: 16,
    gap: 10,
    elevation: 8,
  },
  modalKicker: {
    color: Colors.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
    textAlign: 'center',
  },
  modalTitle: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  modalSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  envidoStakeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  envidoStakeLabel: {
    color: Colors.goldDim,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  envidoStakeValue: {
    color: Colors.gold,
    fontSize: 13,
    fontWeight: '900',
  },
  envidoTeams: {
    gap: 8,
  },
  envidoTeam: {
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(198, 151, 73, 0.3)',
    backgroundColor: 'rgba(0, 0, 0, 0.26)',
  },
  envidoTeamWinner: {
    borderColor: Colors.gold,
    backgroundColor: 'rgba(198, 151, 73, 0.12)',
  },
  envidoTeamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  envidoTeamName: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  envidoTeamNameWinner: {
    color: Colors.gold,
  },
  envidoWinnerTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    backgroundColor: Colors.gold,
  },
  envidoWinnerTagText: {
    color: Colors.woodDark,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  envidoCards: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 4,
  },
  envidoCardWrap: {
    alignItems: 'center',
    gap: 3,
  },
  countingTag: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: Colors.gold,
  },
  countingTagText: {
    color: Colors.woodDark,
    fontSize: 7,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  envidoBreakdown: {
    color: Colors.wood,
    fontSize: 10.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  envidoPoints: {
    color: Colors.wood,
    fontSize: 12,
    fontWeight: '700',
  },
  envidoPointsWinner: {
    color: Colors.gold,
  },
  envidoResultText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 4,
  },
  envidoCapNote: {
    color: Colors.textSecondary,
    fontSize: 10.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  settingsModal: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.woodDark,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    padding: 16,
    gap: 12,
    elevation: 8,
  },
  settingsSection: {
    gap: 6,
    alignItems: 'flex-start',
  },
  settingsLabel: {
    color: Colors.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  settingsTargets: {
    flexDirection: 'row',
    gap: 8,
    alignSelf: 'stretch',
  },
  settingsTargetButton: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  settingsTargetButtonSelected: {
    borderColor: Colors.gold,
    backgroundColor: Colors.gold,
  },
  settingsTargetText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  settingsTargetTextSelected: {
    color: Colors.woodDark,
  },
  settingsActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  pressed: {
    opacity: 0.7,
  },
});
