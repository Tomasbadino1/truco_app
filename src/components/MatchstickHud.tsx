import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { MatchstickGroup } from '@/components/MatchstickBox';
import type { Target } from '@/game/types';
import { Colors } from '@/theme/colors';

const GROUPS_PER_HALF = 3;
const STICK_GAP = 3;
const LABEL_WIDTH = 42;
const MIN_GROUP_SIZE = 15;
const MAX_GROUP_SIZE = 27;

function clampPoints(points: number, max = 15): number {
  return Math.max(0, Math.min(max, Math.floor(points)));
}

function groupSizeForWidth(width: number, target: Target): number {
  const contentWidth = width - 20 - 20 - LABEL_WIDTH - 8;
  const groupCount = target === 30 ? GROUPS_PER_HALF * 2 : GROUPS_PER_HALF;
  const dividerExtra = target === 30 ? 10 : 0;
  const raw = Math.floor(
    (contentWidth - dividerExtra - (groupCount - 1) * STICK_GAP) / groupCount,
  );
  return Math.max(MIN_GROUP_SIZE, Math.min(MAX_GROUP_SIZE, raw));
}

function GroupCluster({
  points,
  groupSize,
  thickness,
  headSize,
}: {
  points: number;
  groupSize: number;
  thickness: number;
  headSize: number;
}) {
  const safePoints = clampPoints(points);
  return (
    <View style={styles.cluster}>
      {Array.from({ length: GROUPS_PER_HALF }, (_, index) => {
        const remaining = safePoints - index * 5;
        return (
          <MatchstickGroup
            key={index}
            count={Math.max(0, Math.min(5, remaining))}
            size={groupSize}
            thickness={thickness}
            headSize={headSize}
          />
        );
      })}
    </View>
  );
}

function TeamRow({
  label,
  score,
  target,
  groupSize,
  thickness,
  headSize,
  active,
}: {
  label: string;
  score: number;
  target: Target;
  groupSize: number;
  thickness: number;
  headSize: number;
  active: boolean;
}) {
  const safeScore = clampPoints(score, target);
  const malas = target === 30 ? Math.min(15, safeScore) : safeScore;
  const buenas = target === 30 ? Math.max(0, safeScore - 15) : 0;

  return (
    <View style={styles.teamRow}>
      <View style={styles.teamLabelBox}>
        <Text style={[styles.teamName, active && styles.teamNameActive]}>{label}</Text>
        <Text style={[styles.teamScore, active && styles.teamScoreActive]}>{safeScore}</Text>
      </View>
      <View style={styles.sticksArea}>
        {target === 30 ? (
          <>
            <GroupCluster
              points={malas}
              groupSize={groupSize}
              thickness={thickness}
              headSize={headSize}
            />
            <View style={styles.halvesDivider} />
            <GroupCluster
              points={buenas}
              groupSize={groupSize}
              thickness={thickness}
              headSize={headSize}
            />
          </>
        ) : (
          <GroupCluster
            points={malas}
            groupSize={groupSize}
            thickness={thickness}
            headSize={headSize}
          />
        )}
      </View>
    </View>
  );
}

export function MatchstickHud({
  nosotros,
  ellos,
  target,
  activeSide,
  onSettingsPress,
  onSelectTarget,
}: {
  nosotros: number;
  ellos: number;
  target: Target;
  activeSide?: 'nosotros' | 'ellos' | null;
  onSettingsPress: () => void;
  onSelectTarget?: (target: Target) => void;
}) {
  const { width } = useWindowDimensions();
  const groupSize = groupSizeForWidth(width, target);
  const thickness = Math.max(3, Math.round(groupSize * 0.19));
  const headSize = Math.max(7, Math.round(groupSize * 0.38));

  return (
    <View
      accessibilityLabel={`Fósforos: Yo ${nosotros}, Él ${ellos}, a ${target}`}
      style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>TRUCO</Text>
        <View style={styles.topActions}>
          <View style={styles.targetBadge}>
            {([15, 30] as const).map((option) => {
              const selected = target === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityLabel={`Partida a ${option} puntos`}
                  accessibilityState={{ selected }}
                  disabled={!onSelectTarget}
                  onPress={() => onSelectTarget?.(option)}
                  style={[styles.targetOption, selected && styles.targetOptionSelected]}>
                  <Text
                    style={[styles.targetText, selected && styles.targetTextSelected]}>
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir menú y ajustes de la mesa"
            onPress={onSettingsPress}
            style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}>
            <View style={styles.menuIcon}>
              <View style={styles.menuLine} />
              <View style={styles.menuLine} />
              <View style={styles.menuLine} />
            </View>
          </Pressable>
        </View>
      </View>

      <TeamRow
        label="Yo"
        score={nosotros}
        target={target}
        groupSize={groupSize}
        thickness={thickness}
        headSize={headSize}
        active={activeSide === 'nosotros'}
      />
      <View style={styles.rowsDivider} />
      <TeamRow
        label="Él"
        score={ellos}
        target={target}
        groupSize={groupSize}
        thickness={thickness}
        headSize={headSize}
        active={activeSide === 'ellos'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(8, 5, 3, 0.92)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 26,
  },
  brand: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 2.4,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  targetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    padding: 2,
    gap: 2,
  },
  targetOption: {
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 7,
  },
  targetOptionSelected: {
    backgroundColor: Colors.gold,
  },
  targetText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  targetTextSelected: {
    color: Colors.woodDark,
  },
  menuButton: {
    width: 30,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIcon: {
    width: 14,
    gap: 3,
  },
  menuLine: {
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.gold,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  teamLabelBox: {
    width: LABEL_WIDTH,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  teamName: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  teamNameActive: {
    color: Colors.gold,
  },
  teamScore: {
    color: Colors.wood,
    fontSize: 12,
    fontWeight: '800',
  },
  teamScoreActive: {
    color: Colors.gold,
  },
  sticksArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  cluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: STICK_GAP,
  },
  halvesDivider: {
    width: 1,
    height: 18,
    backgroundColor: 'rgba(198, 151, 73, 0.45)',
  },
  rowsDivider: {
    height: 1,
    backgroundColor: 'rgba(198, 151, 73, 0.25)',
    marginHorizontal: 2,
  },
  pressed: {
    opacity: 0.65,
  },
});
