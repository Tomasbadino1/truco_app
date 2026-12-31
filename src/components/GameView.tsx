import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isMuted, playCue, setMuted, type SoundCue } from '@/audio/soundEvents';
import { MatchstickHud } from '@/components/MatchstickHud';
import { PlayingCard } from '@/components/PlayingCard';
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
import { opponentOf, playerName, type PlayerId, type Target, type TrickPlay } from '@/game/types';
import { Colors } from '@/theme/colors';

const PRESENTATION_TIMING = {
  botMoveMinMs: 750,
  botMoveSpreadMs: 350,
  handCloseMs: 1200,
} as const;

const TEAM_ORDER: PlayerId[] = ['nosotros', 'ellos'];

interface Remate {
  text: string;
  detail: string;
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

  const winner = playerName(game.handWinner);
  const points = game.lastEvent?.points ?? 0;
  const unit = points === 1 ? 'punto' : 'puntos';

  if (game.handEndReason === 'cards') {
    return {
      text: '¡Son buenas!',
      detail: `${winner} ${game.status === 'matchWon' ? 'gana la partida' : 'gana la mano'} · +${points} ${unit}`,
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
      text: 'Cierre de mano',
      detail: `${winner} suma ${points} ${unit} · rival al mazo`,
    };
  }

  return {
    text: 'Cierre de mano',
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

function HandArea({
  player,
  cards,
  faceDown,
  disabled,
  isMano,
  isActive,
  badgeLabel,
  reaction,
  remate,
  activeLabel,
  onPlay,
}: {
  player: PlayerId;
  cards: GameState['hands'][PlayerId];
  faceDown: boolean;
  disabled: boolean;
  isMano: boolean;
  isActive: boolean;
  badgeLabel?: string;
  reaction?: string;
  remate?: Remate;
  activeLabel?: string;
  onPlay?: (cardId: string) => void;
}) {
  const canPress = !faceDown && !disabled && onPlay !== undefined;

  return (
    <View style={styles.handArea}>
      <View style={styles.handHeader}>
        <Text style={[styles.handName, isActive && styles.handNameActive]}>
          {playerName(player)}
        </Text>
        {badgeLabel && (
          <View style={styles.botBadge}>
            <Text style={styles.botBadgeText} numberOfLines={1}>
              {badgeLabel}
            </Text>
          </View>
        )}
        {isMano && (
          <View style={styles.manoTag}>
            <Text style={styles.manoTagText}>MANO</Text>
          </View>
        )}
        {isActive && <Text style={styles.turnTag}>{activeLabel ?? 'Su turno'}</Text>}
      </View>

      {remate ? (
        <View style={styles.remateBanner}>
          <Text style={styles.remateTitle}>{remate.text}</Text>
          <Text style={styles.remateDetail}>{remate.detail}</Text>
        </View>
      ) : reaction ? (
        <Text style={styles.botReaction} numberOfLines={2}>
          “{reaction}”
        </Text>
      ) : null}

      <View style={styles.handCards}>
        {cards.map((card) => (
          <PlayingCard
            key={card.id}
            card={card}
            faceDown={faceDown}
            disabled={!canPress}
            onPress={canPress ? () => onPlay(card.id) : undefined}
            size="medium"
          />
        ))}
        {cards.length === 0 && <View style={styles.emptyHand} />}
      </View>
    </View>
  );
}

function TablePlays({ plays, title }: { plays: TrickPlay[]; title: string }) {
  return (
    <View style={styles.tableRow}>
      <Text style={styles.tableLabel}>{title}</Text>
      <View style={styles.playedCards}>
        {plays.length === 0 ? (
          <View style={styles.emptyTable}>
            <Text style={styles.emptyTableText}>Mesa vacía</Text>
          </View>
        ) : (
          plays.map((play, index) => (
            <View key={`${play.player}-${play.card.id}-${index}`} style={styles.playedSlot}>
              <PlayingCard card={play.card} size="medium" />
              <Text style={styles.playedOwner}>{playerName(play.player)}</Text>
            </View>
          ))
        )}
      </View>
    </View>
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

  const pending = game.pendingCall;
  const responder = pending ? opponentOf(pending.caller) : null;
  const actor: PlayerId | null =
    game.status === 'playing' ? (pending ? responder : game.turn) : null;
  const envidoResult = game.envidoResult;
  const envidoModalVisible = envidoResult !== null && envidoResult.id !== dismissedEnvidoId;
  const remate = getRemate(game);

  const humanActor = actor === 'nosotros';
  const humanCanPlay =
    game.status === 'playing' &&
    pending === null &&
    game.turn === 'nosotros' &&
    !envidoModalVisible &&
    !settingsVisible;
  const controlsLocked = envidoModalVisible || settingsVisible;

  const beginNewMatch = (target: Target) => {
    const nextPersonality = getRandomPersonality();
    setPersonality(nextPersonality);
    setGame(createGameState(target));
    setBotReaction(pickReaction(nextPersonality, 'greet'));
    setDismissedEnvidoId(null);
    setHandCloseReady(false);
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
    if (game.status !== 'playing') return;
    if (envidoModalVisible || settingsVisible) return;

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
  }, [game, pending, personality, envidoModalVisible, settingsVisible]);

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <WoodBackground />

      <View style={styles.root}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.title}>Truco</Text>
            <View style={styles.targetSelector}>
              {([15, 30] as const).map((target) => {
                const selected = game.target === target;
                return (
                  <Pressable
                    key={target}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => handleTarget(target)}
                    style={[styles.targetButton, selected && styles.targetButtonSelected]}>
                    <Text
                      style={[styles.targetText, selected && styles.targetTextSelected]}>
                      {target}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <MatchstickHud
            nosotros={game.scores.nosotros}
            ellos={game.scores.ellos}
            target={game.target}
          />
        </View>

        <View style={styles.content}>
          <HandArea
            player="ellos"
            cards={game.hands.ellos}
            faceDown={ellosFaceDown}
            disabled
            isMano={game.mano === 'ellos'}
            isActive={actor === 'ellos'}
            badgeLabel={personality.name}
            reaction={botReaction}
            remate={remate && game.handWinner === 'ellos' ? remate : undefined}
            activeLabel="Pensando..."
          />

          <ScrollView
            style={styles.centerPanel}
            contentContainerStyle={styles.centerPanelContent}
            showsVerticalScrollIndicator={false}>
            <TablePlays plays={displayPlays} title={tableTitle} />

            <Text style={styles.eventMessage}>{game.lastEvent?.message ?? ''}</Text>

            {game.status === 'playing' && pending && actor && (
              <View style={styles.pendingBox}>
                <Text style={styles.pendingText}>
                  {playerName(pending.caller)} cantó {callName(pending.type)}
                </Text>
                <Text style={styles.pendingSub}>
                  {humanActor
                    ? 'Te toca responder'
                    : `${personality.name} está pensando la respuesta...`}
                </Text>
                {humanActor && !controlsLocked && (
                  <View style={styles.callButtons}>
                    <ActionButton label="Quiero" tone="gold" onPress={handleHumanQuiero} />
                    <ActionButton label="No quiero" tone="danger" onPress={handleHumanNoQuiero} />
                    {envidoOptions.map((type) => (
                      <ActionButton
                        key={type}
                        label={callName(type)}
                        onPress={() => handleHumanEnvidoCall(type)}
                      />
                    ))}
                    {trucoOptions.map((type) => (
                      <ActionButton
                        key={type}
                        label={callName(type)}
                        onPress={() => handleHumanTrucoCall(type)}
                      />
                    ))}
                    {mazoAvailable && <ActionButton label="Al mazo" onPress={handleHumanMazo} />}
                  </View>
                )}
              </View>
            )}

            {game.status === 'playing' && !pending && actor && humanActor && !controlsLocked && (
              <View style={styles.callButtons}>
                {envidoOptions.map((type) => (
                  <ActionButton
                    key={type}
                    label={callName(type)}
                    tone="gold"
                    onPress={() => handleHumanEnvidoCall(type)}
                  />
                ))}
                {trucoOptions.map((type) => (
                  <ActionButton
                    key={type}
                    label={callName(type)}
                    onPress={() => handleHumanTrucoCall(type)}
                  />
                ))}
                {mazoAvailable && <ActionButton label="Al mazo" onPress={handleHumanMazo} />}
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

          <HandArea
            player="nosotros"
            cards={game.hands.nosotros}
            faceDown={false}
            disabled={!humanCanPlay}
            isMano={game.mano === 'nosotros'}
            isActive={actor === 'nosotros'}
            remate={remate && game.handWinner === 'nosotros' ? remate : undefined}
            onPlay={handleHumanPlay}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir ajustes de la mesa"
          onPress={() => setSettingsVisible(true)}
          style={({ pressed }) => [styles.settingsFab, pressed && styles.pressed]}>
          <Text style={styles.settingsFabText}>Ajustes</Text>
        </Pressable>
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
              <Text style={styles.modalTitle}>Se viene el careo</Text>
              <Text style={styles.modalSub}>Cartas originales y cuenta del envido</Text>

              <View style={styles.envidoTeams}>
                {TEAM_ORDER.map((player) => {
                  const isWinner = envidoResult.winner === player;
                  const score = envidoResult.scores[player];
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
                          {playerName(player)}
                        </Text>
                        {isWinner && (
                          <View style={styles.envidoWinnerTag}>
                            <Text style={styles.envidoWinnerTagText}>GANADOR</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.envidoCards}>
                        {game.originalHands[player].map((card) => (
                          <PlayingCard key={card.id} card={card} size="small" />
                        ))}
                      </View>
                      <Text
                        style={[styles.envidoPoints, isWinner && styles.envidoPointsWinner]}>
                        {score} {score === 1 ? 'punto' : 'puntos'} de envido
                      </Text>
                    </View>
                  );
                })}
              </View>

              <Text style={styles.envidoResultText}>
                {playerName(envidoResult.winner)} gana el envido
                {envidoResult.scores.nosotros === envidoResult.scores.ellos
                  ? ' por ser mano'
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
  header: {
    backgroundColor: Colors.header,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.goldDim,
    gap: 6,
  },
  headerTop: {
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  targetSelector: {
    position: 'absolute',
    right: 0,
    top: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    padding: 2,
    gap: 2,
  },
  targetButton: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  targetButtonSelected: {
    backgroundColor: Colors.gold,
  },
  targetText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  targetTextSelected: {
    color: Colors.woodDark,
  },
  content: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 44,
    justifyContent: 'space-between',
  },
  handArea: {
    alignItems: 'center',
    gap: 4,
  },
  handHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 20,
    maxWidth: '100%',
  },
  handName: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  handNameActive: {
    color: Colors.gold,
  },
  botBadge: {
    maxWidth: 130,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(198, 151, 73, 0.16)',
  },
  botBadgeText: {
    color: Colors.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  botReaction: {
    color: Colors.wood,
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingHorizontal: 12,
    minHeight: 15,
  },
  remateBanner: {
    alignItems: 'center',
    gap: 1,
    maxWidth: '94%',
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
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  turnTag: {
    color: Colors.gold,
    fontSize: 10,
    fontWeight: '700',
  },
  handCards: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 96,
  },
  emptyHand: {
    height: 94,
  },
  centerPanel: {
    flex: 1,
  },
  centerPanelContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  tableRow: {
    alignItems: 'center',
    gap: 4,
  },
  tableLabel: {
    color: 'rgba(198, 151, 73, 0.8)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  playedCards: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    minHeight: 114,
  },
  playedSlot: {
    alignItems: 'center',
    gap: 4,
  },
  playedOwner: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  emptyTable: {
    width: 150,
    height: 98,
    borderRadius: 12,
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
  },
  eventMessage: {
    color: Colors.text,
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 10,
    minHeight: 18,
  },
  pendingBox: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: Colors.panel,
  },
  pendingText: {
    color: Colors.gold,
    fontSize: 13,
    fontWeight: '800',
  },
  pendingSub: {
    color: Colors.textSecondary,
    fontSize: 11,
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
  callButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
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
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  actionButtonTextGold: {
    color: Colors.gold,
  },
  actionButtonTextDanger: {
    color: '#E08A72',
  },
  settingsFab: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.gold,
    backgroundColor: Colors.woodMid,
    elevation: 5,
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  settingsFabText: {
    color: Colors.wood,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  envidoModal: {
    width: '100%',
    maxWidth: 360,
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
  envidoTeams: {
    gap: 8,
  },
  envidoTeam: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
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
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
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
