import { StyleSheet, View } from 'react-native';

import { Colors } from '@/theme/colors';

const STICK_THICKNESS = 4;
const HEAD_SIZE = 9;
const SLOTS_PER_HALF = 3;
const SLOT_GAP = 4;

function Stick({ length }: { length: number }) {
  return (
    <View style={[styles.stick, { width: length, height: STICK_THICKNESS }]}>
      <View style={styles.stickBody} />
      <View style={styles.stickHead} />
    </View>
  );
}

interface MatchstickGroupProps {
  count: number;
  size?: number;
}

export function MatchstickGroup({ count, size = 38 }: MatchstickGroupProps) {
  const clamped = Math.max(0, Math.min(5, count));
  const diagonal = Math.sqrt(2) * size;
  const verticalLeft = STICK_THICKNESS / 2 - size / 2;
  const verticalTop = (size - STICK_THICKNESS) / 2;

  return (
    <View style={[styles.group, { width: size, height: size }]}>
      <View
        style={[
          styles.slotGuide,
          clamped === 0 ? styles.slotGuideEmpty : styles.slotGuidePartial,
        ]}
      />
      {clamped >= 1 && (
        <View
          style={[
            styles.stickWrapper,
            {
              width: size,
              left: verticalLeft,
              top: verticalTop,
              transform: [{ rotate: '90deg' }],
            },
          ]}>
          <Stick length={size} />
        </View>
      )}
      {clamped >= 2 && (
        <View
          style={[styles.stickWrapper, { width: size, height: STICK_THICKNESS, left: 0, top: 0 }]}>
          <Stick length={size} />
        </View>
      )}
      {clamped >= 3 && (
        <View
          style={[
            styles.stickWrapper,
            {
              width: size,
              left: size - STICK_THICKNESS / 2 - size / 2,
              top: verticalTop,
              transform: [{ rotate: '90deg' }],
            },
          ]}>
          <Stick length={size} />
        </View>
      )}
      {clamped >= 4 && (
        <View
          style={[
            styles.stickWrapper,
            {
              width: size,
              height: STICK_THICKNESS,
              left: 0,
              top: size - STICK_THICKNESS,
            },
          ]}>
          <Stick length={size} />
        </View>
      )}
      {clamped >= 5 && (
        <View
          style={[
            styles.stickWrapper,
            {
              width: diagonal,
              left: (size - diagonal) / 2,
              top: verticalTop,
              transform: [{ rotate: '-45deg' }],
            },
          ]}>
          <Stick length={diagonal} />
        </View>
      )}
    </View>
  );
}

function Tower({ points, groupSize }: { points: number; groupSize: number }) {
  const safePoints = Math.max(0, Math.min(15, Math.floor(points)));

  return (
    <View style={styles.tower}>
      {Array.from({ length: SLOTS_PER_HALF }, (_, slot) => {
        const remaining = safePoints - slot * 5;
        return (
          <MatchstickGroup
            key={slot}
            count={Math.max(0, Math.min(5, remaining))}
            size={groupSize}
          />
        );
      })}
    </View>
  );
}

interface MatchstickBoxProps {
  points: number;
  target?: 15 | 30;
  groupSize?: number;
}

export function MatchstickBox({ points, target = 30, groupSize = 38 }: MatchstickBoxProps) {
  const safePoints = Math.max(0, Math.min(target, Math.floor(points)));

  if (target === 15) {
    return <Tower points={safePoints} groupSize={groupSize} />;
  }

  const malas = Math.min(15, safePoints);
  const buenas = Math.max(0, safePoints - 15);

  return (
    <View style={styles.towerContainer}>
      <Tower points={malas} groupSize={groupSize} />
      <View style={styles.dashedDivider} />
      <Tower points={buenas} groupSize={groupSize} />
    </View>
  );
}

const styles = StyleSheet.create({
  towerContainer: {
    alignItems: 'center',
  },
  tower: {
    alignItems: 'center',
    gap: SLOT_GAP,
  },
  group: {
    position: 'relative',
  },
  slotGuide: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 4,
  },
  slotGuideEmpty: {
    borderColor: 'rgba(198, 151, 73, 0.32)',
  },
  slotGuidePartial: {
    borderColor: 'rgba(198, 151, 73, 0.10)',
  },
  stickWrapper: {
    position: 'absolute',
    height: STICK_THICKNESS,
    justifyContent: 'center',
  },
  stick: {
    position: 'relative',
    justifyContent: 'center',
  },
  stickBody: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: Colors.wood,
    borderRadius: STICK_THICKNESS / 2,
  },
  stickHead: {
    position: 'absolute',
    right: -1,
    top: (STICK_THICKNESS - HEAD_SIZE) / 2,
    width: HEAD_SIZE,
    height: HEAD_SIZE,
    borderRadius: HEAD_SIZE / 2,
    backgroundColor: Colors.head,
  },
  dashedDivider: {
    height: 0,
    alignSelf: 'stretch',
    marginVertical: 8,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.goldDim,
  },
});
