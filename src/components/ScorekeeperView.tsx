import { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MatchstickBox } from '@/components/MatchstickBox';
import { WoodBackground } from '@/components/WoodBackground';
import {
  addPoint,
  removePoint,
  resetMatch,
  setTarget,
  undoLast,
  type ScoreState,
  type Target,
  type Team,
} from '@/scorekeeper/scoreState';
import { Colors } from '@/theme/colors';

const TEAM_LABELS: Record<Team, string> = {
  nosotros: 'Nos:',
  ellos: 'Ellos:',
};

const RAIL_WIDTH = 54;
const HORIZONTAL_PADDING = 12;
const RAIL_GAP = 6;

function ScoreControls({
  team,
  disabled,
  onAdd,
  onRemove,
}: {
  team: Team;
  disabled: boolean;
  onAdd: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={styles.rail}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sumar un punto a ${TEAM_LABELS[team]}`}
        disabled={disabled}
        onPress={onAdd}
        style={({ pressed }) => [
          styles.roundButton,
          styles.plusButton,
          pressed && styles.pressed,
          disabled && styles.disabledButton,
        ]}>
        <Text style={[styles.roundButtonText, styles.plusButtonText]}>+</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Restar un punto a ${TEAM_LABELS[team]}`}
        disabled={disabled}
        onPress={onRemove}
        style={({ pressed }) => [
          styles.roundButton,
          styles.minusButton,
          pressed && styles.pressed,
          disabled && styles.disabledButton,
        ]}>
        <Text style={[styles.roundButtonText, styles.minusButtonText]}>-</Text>
      </Pressable>
    </View>
  );
}

function ColumnHeader({ team, score }: { team: Team; score: number }) {
  return (
    <View style={styles.columnHeaderCell}>
      <Text style={styles.columnHeaderName}>{TEAM_LABELS[team]}</Text>
      <View style={styles.scorePill}>
        <Text style={styles.scorePillText}>{score}</Text>
      </View>
    </View>
  );
}

export function ScorekeeperView() {
  const [state, setState] = useState<ScoreState>(() => resetMatch(15));
  const { width, height } = useWindowDimensions();

  const boardWidth =
    width - HORIZONTAL_PADDING * 2 - RAIL_WIDTH * 2 - RAIL_GAP * 2 - 2;
  const cellWidth = (boardWidth - 1) / 2 - 10;
  const maxByWidth = Math.min(cellWidth - 12, 54);
  const maxByHeight = Math.floor(
    state.target === 30 ? (height - 352) / 6 : (height - 314) / 3,
  );
  const groupSize = Math.max(26, Math.min(maxByWidth, maxByHeight));

  const handleTarget = (target: Target) => {
    setState((current) => setTarget(current, target));
  };

  const handleAdd = (team: Team) => {
    setState((current) => addPoint(current, team));
  };

  const handleRemove = (team: Team) => {
    setState((current) => removePoint(current, team));
  };

  const handleUndo = () => {
    setState((current) => undoLast(current));
  };

  const handleReset = () => {
    Alert.alert(
      'Reiniciar partida',
      '¿Seguro que querés borrar los puntos de ambos equipos?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reiniciar',
          style: 'destructive',
          onPress: () => setState((current) => resetMatch(current.target)),
        },
      ],
    );
  };

  const winnerName =
    state.winner === 'nosotros'
      ? 'Nosotros'
      : state.winner === 'ellos'
        ? 'Ellos'
        : null;

  const isThirty = state.target === 30;
  const nosMalas = Math.min(15, state.nosotros);
  const ellosMalas = Math.min(15, state.ellos);
  const nosBuenas = Math.max(0, state.nosotros - 15);
  const ellosBuenas = Math.max(0, state.ellos - 15);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <WoodBackground />

      <View style={styles.root}>
        <View style={styles.header}>
          <View style={styles.titleBar}>
            <Text style={styles.title}>Anotador</Text>
            <View style={styles.targetSelector}>
              {([15, 30] as const).map((target) => {
                const selected = state.target === target;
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

          <View style={styles.actionRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Deshacer último punto"
              disabled={state.history.length === 0}
              onPress={handleUndo}
              style={({ pressed }) => [
                styles.actionButton,
                pressed && styles.pressed,
                state.history.length === 0 && styles.disabledButton,
              ]}>
              <Text
                style={[
                  styles.actionButtonText,
                  state.history.length === 0 && styles.disabledText,
                ]}>
                Deshacer
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reiniciar partida"
              onPress={handleReset}
              style={({ pressed }) => [
                styles.actionButton,
                styles.resetButton,
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.actionButtonText, styles.resetButtonText]}>
                Reiniciar
              </Text>
            </Pressable>
          </View>
        </View>

        {winnerName && (
          <View style={styles.winnerStrip}>
            <Text style={styles.winnerText}>Ganó {winnerName}</Text>
          </View>
        )}

        <View style={styles.playArea}>
          <ScoreControls
            team="nosotros"
            disabled={state.winner !== null}
            onAdd={() => handleAdd('nosotros')}
            onRemove={() => handleRemove('nosotros')}
          />

          <View style={styles.board}>
            <View style={styles.boardHeader}>
              <ColumnHeader team="nosotros" score={state.nosotros} />
              <View style={styles.headerDivider} />
              <ColumnHeader team="ellos" score={state.ellos} />
            </View>

            <View style={styles.boardBody}>
            {isThirty ? (
              <>
                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>Malas</Text>
                  <View style={styles.gridRow}>
                    <View style={styles.stickCell}>
                      <MatchstickBox points={nosMalas} target={15} groupSize={groupSize} />
                    </View>
                    <View style={styles.stickCell}>
                      <MatchstickBox points={ellosMalas} target={15} groupSize={groupSize} />
                    </View>
                  </View>
                </View>

                <View style={styles.horizontalDivider} />

                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>Buenas</Text>
                  <View style={styles.gridRow}>
                    <View style={styles.stickCell}>
                      <MatchstickBox points={nosBuenas} target={15} groupSize={groupSize} />
                    </View>
                    <View style={styles.stickCell}>
                      <MatchstickBox points={ellosBuenas} target={15} groupSize={groupSize} />
                    </View>
                  </View>
                </View>
              </>
            ) : (
              <View style={[styles.section, styles.singleSection]}>
                <View style={styles.gridRow}>
                  <View style={styles.stickCell}>
                    <MatchstickBox points={state.nosotros} target={15} groupSize={groupSize} />
                  </View>
                  <View style={styles.stickCell}>
                    <MatchstickBox points={state.ellos} target={15} groupSize={groupSize} />
                  </View>
                </View>
              </View>
            )}
              <View pointerEvents="none" style={styles.verticalDivider} />
            </View>
          </View>

          <ScoreControls
            team="ellos"
            disabled={state.winner !== null}
            onAdd={() => handleAdd('ellos')}
            onRemove={() => handleRemove('ellos')}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nuevo partido"
          onPress={handleReset}
          style={({ pressed }) => [styles.newMatchButton, pressed && styles.pressed]}>
          <Text style={styles.newMatchButtonText}>Nuevo partido</Text>
        </Pressable>
      </View>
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
    gap: 8,
  },
  titleBar: {
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.text,
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  targetSelector: {
    position: 'absolute',
    right: 0,
    top: 2,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    padding: 2,
    gap: 2,
  },
  targetButton: {
    paddingVertical: 6,
    paddingHorizontal: 13,
    borderRadius: 8,
  },
  targetButtonSelected: {
    backgroundColor: Colors.gold,
  },
  targetText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  targetTextSelected: {
    color: Colors.woodDark,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.38)',
    borderWidth: 1,
    borderColor: Colors.goldDim,
  },
  resetButton: {
    borderColor: '#7A3A2A',
  },
  actionButtonText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  resetButtonText: {
    color: '#E08A72',
  },
  pressed: {
    opacity: 0.7,
  },
  disabledButton: {
    opacity: 0.35,
  },
  disabledText: {
    color: Colors.textSecondary,
  },
  winnerStrip: {
    marginHorizontal: 14,
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.gold,
    backgroundColor: Colors.panel,
    alignItems: 'center',
  },
  winnerText: {
    color: Colors.gold,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  playArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingVertical: 10,
    gap: RAIL_GAP,
  },
  rail: {
    width: RAIL_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  roundButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  plusButton: {
    backgroundColor: 'rgba(198, 151, 73, 0.22)',
    borderColor: Colors.gold,
  },
  minusButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderColor: Colors.goldDim,
  },
  roundButtonText: {
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 29,
  },
  plusButtonText: {
    color: Colors.gold,
  },
  minusButtonText: {
    color: Colors.textSecondary,
  },
  board: {
    flex: 1,
    backgroundColor: Colors.panel,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    overflow: 'hidden',
  },
  boardHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.goldDim,
  },
  headerDivider: {
    width: 1,
    backgroundColor: Colors.goldDim,
  },
  boardBody: {
    flex: 1,
    position: 'relative',
  },
  verticalDivider: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    width: 1,
    backgroundColor: Colors.goldDim,
    opacity: 0.85,
  },
  columnHeaderCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  columnHeaderName: {
    color: Colors.gold,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  scorePill: {
    minWidth: 26,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
    borderColor: Colors.goldDim,
    alignItems: 'center',
  },
  scorePillText: {
    color: Colors.wood,
    fontSize: 13,
    fontWeight: '700',
  },
  section: {
    flex: 1,
    paddingVertical: 6,
  },
  singleSection: {
    justifyContent: 'center',
  },
  sectionLabel: {
    color: 'rgba(198, 151, 73, 0.8)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    textAlign: 'center',
    marginBottom: 2,
  },
  gridRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    minHeight: 44,
  },
  horizontalDivider: {
    height: 0,
    marginHorizontal: 10,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.goldDim,
  },
  newMatchButton: {
    marginHorizontal: 14,
    marginBottom: 8,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(198, 151, 73, 0.10)',
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  newMatchButtonText: {
    color: Colors.gold,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
