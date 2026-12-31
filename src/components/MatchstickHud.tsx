import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { MatchstickGroup } from '@/components/MatchstickBox';
import type { Target } from '@/game/types';
import { Colors } from '@/theme/colors';

const GROUPS_PER_HALF = 3;
const STICK_GAP = 2;
const MIN_GROUP_SIZE = 22;
const MAX_GROUP_SIZE = 34;

function clampPoints(points: number, max = 15): number {
  return Math.max(0, Math.min(max, Math.floor(points)));
}

function groupSizeForWidth(width: number, target: Target): number {
  const raw =
    target === 30
      ? Math.floor((width - 181) / 6)
      : Math.floor((width - 102) / 3);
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

function TeamHud({
  label,
  score,
  target,
  groupSize,
  thickness,
  headSize,
}: {
  label: string;
  score: number;
  target: Target;
  groupSize: number;
  thickness: number;
  headSize: number;
}) {
  const safeScore = clampPoints(score, target);
  const malas = target === 30 ? Math.min(15, safeScore) : safeScore;
  const buenas = target === 30 ? Math.max(0, safeScore - 15) : 0;

  return (
    <View style={styles.teamRow}>
      <View style={styles.teamLabelBox}>
        <Text style={styles.teamName}>{label}</Text>
        <Text style={styles.teamScore}>{safeScore}</Text>
      </View>

      {target === 30 ? (
        <View style={styles.halvesRow}>
          <View style={styles.half}>
            <Text style={styles.halfLabel}>MALAS</Text>
            <GroupCluster
              points={malas}
              groupSize={groupSize}
              thickness={thickness}
              headSize={headSize}
            />
          </View>
          <View style={styles.halvesDivider} />
          <View style={styles.half}>
            <Text style={styles.halfLabel}>BUENAS</Text>
            <GroupCluster
              points={buenas}
              groupSize={groupSize}
              thickness={thickness}
              headSize={headSize}
            />
          </View>
        </View>
      ) : (
        <View style={styles.singleCluster}>
          <GroupCluster
            points={malas}
            groupSize={groupSize}
            thickness={thickness}
            headSize={headSize}
          />
        </View>
      )}
    </View>
  );
}

export function MatchstickHud({
  nosotros,
  ellos,
  target,
}: {
  nosotros: number;
  ellos: number;
  target: Target;
}) {
  const { width } = useWindowDimensions();
  const groupSize = groupSizeForWidth(width, target);
  const thickness = Math.max(5, Math.round(groupSize * 0.24));
  const headSize = Math.max(10, Math.round(groupSize * 0.42));

  return (
    <View
      accessibilityLabel={`Fósforos: Nosotros ${nosotros}, Ellos ${ellos}, a ${target}`}
      style={styles.container}>
      <TeamHud
        label="NOS"
        score={nosotros}
        target={target}
        groupSize={groupSize}
        thickness={thickness}
        headSize={headSize}
      />
      <View style={styles.rowsDivider} />
      <TeamHud
        label="ELLOS"
        score={ellos}
        target={target}
        groupSize={groupSize}
        thickness={thickness}
        headSize={headSize}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0, 0, 0, 0.38)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    paddingHorizontal: 9,
    paddingVertical: 6,
    gap: 5,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  teamLabelBox: {
    width: 42,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  teamName: {
    color: Colors.text,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  teamScore: {
    color: Colors.gold,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 14,
  },
  cluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: STICK_GAP,
  },
  halvesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  singleCluster: {
    flex: 1,
    alignItems: 'center',
  },
  half: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  halfLabel: {
    color: Colors.goldDim,
    fontSize: 8,
    fontWeight: '800',
    width: 27,
  },
  halvesDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: 'rgba(198, 151, 73, 0.35)',
    marginVertical: 2,
  },
  rowsDivider: {
    height: 1,
    backgroundColor: 'rgba(198, 151, 73, 0.28)',
    marginHorizontal: 2,
  },
});
