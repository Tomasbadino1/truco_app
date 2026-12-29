import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MatchstickBox } from '@/components/MatchstickBox';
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
  nosotros: 'Nosotros',
  ellos: 'Ellos',
};

function ScoreColumn({
  team,
  score,
  target,
  disabled,
  onAdd,
  onRemove,
}: {
  team: Team;
  score: number;
  target: Target;
  disabled: boolean;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const showHalves = target === 30;
  const malas = showHalves ? Math.min(15, score) : 0;
  const buenas = showHalves ? Math.max(0, score - 15) : 0;

  return (
    <View style={styles.column}>
      <Text style={styles.teamName}>{TEAM_LABELS[team]}</Text>
      <Text style={styles.scoreReference}>{score}</Text>

      <View style={styles.sticksArea}>
        {showHalves ? (
          <>
            <View style={styles.halfBlock}>
              <Text style={styles.halfLabel}>Malas</Text>
              <MatchstickBox points={malas} target={15} groupSize={38} />
            </View>
            <View style={styles.halfBlock}>
              <Text style={styles.halfLabel}>Buenas</Text>
              <MatchstickBox points={buenas} target={15} groupSize={38} />
            </View>
          </>
        ) : (
          <MatchstickBox points={score} target={15} groupSize={42} />
        )}
      </View>

      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Restar un punto a ${TEAM_LABELS[team]}`}
          disabled={disabled}
          onPress={onRemove}
          style={({ pressed }) => [
            styles.stepButton,
            styles.minusButton,
            pressed && styles.pressed,
            disabled && styles.disabledButton,
          ]}>
          <Text style={[styles.stepButtonText, disabled && styles.disabledText]}>-1</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Sumar un punto a ${TEAM_LABELS[team]}`}
          disabled={disabled}
          onPress={onAdd}
          style={({ pressed }) => [
            styles.stepButton,
            styles.plusButton,
            pressed && styles.pressed,
            disabled && styles.disabledButton,
          ]}>
          <Text style={[styles.stepButtonText, disabled && styles.disabledText]}>+1</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function ScorekeeperView() {
  const [state, setState] = useState<ScoreState>(() => resetMatch(15));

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

  const winnerName = state.winner ? TEAM_LABELS[state.winner] : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Truco</Text>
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
                  <Text style={[styles.targetText, selected && styles.targetTextSelected]}>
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
            <Text style={[styles.actionButtonText, styles.resetButtonText]}>Reiniciar</Text>
          </Pressable>
        </View>
      </View>

      {winnerName && (
        <View style={styles.winnerBanner}>
          <Text style={styles.winnerText}>Ganó {winnerName}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setState((current) => resetMatch(current.target))}
            style={({ pressed }) => [styles.newMatchButton, pressed && styles.pressed]}>
            <Text style={styles.newMatchButtonText}>Nueva partida</Text>
          </Pressable>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.columns}>
          <ScoreColumn
            team="nosotros"
            score={state.nosotros}
            target={state.target}
            disabled={state.winner !== null}
            onAdd={() => handleAdd('nosotros')}
            onRemove={() => handleRemove('nosotros')}
          />
          <View style={styles.columnDivider} />
          <ScoreColumn
            team="ellos"
            score={state.ellos}
            target={state.target}
            disabled={state.winner !== null}
            onAdd={() => handleAdd('ellos')}
            onRemove={() => handleRemove('ellos')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  targetSelector: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 3,
    gap: 3,
  },
  targetButton: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 9,
  },
  targetButtonSelected: {
    backgroundColor: Colors.amber,
  },
  targetText: {
    color: Colors.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  targetTextSelected: {
    color: Colors.background,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resetButton: {
    backgroundColor: Colors.surfaceWarm,
    borderColor: Colors.ember,
  },
  actionButtonText: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  resetButtonText: {
    color: Colors.ember,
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
  winnerBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1,
    borderColor: Colors.amber,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  winnerText: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '800',
    flexShrink: 1,
  },
  newMatchButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: Colors.amber,
  },
  newMatchButtonText: {
    color: Colors.background,
    fontSize: 14,
    fontWeight: '800',
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  column: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 14,
    gap: 10,
  },
  columnDivider: {
    width: 10,
  },
  teamName: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: '800',
  },
  scoreReference: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  sticksArea: {
    width: '100%',
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 10,
  },
  halfBlock: {
    width: '100%',
    alignItems: 'center',
    gap: 4,
  },
  halfLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  controls: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginTop: 'auto',
  },
  stepButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
  },
  minusButton: {
    backgroundColor: Colors.surfaceWarm,
    borderColor: Colors.border,
  },
  plusButton: {
    backgroundColor: Colors.ember,
    borderColor: Colors.ember,
  },
  stepButtonText: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
});
