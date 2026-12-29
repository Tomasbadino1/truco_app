import { StyleSheet, View } from "react-native";

import { Colors } from "@/theme/colors";

const STICK_THICKNESS = 4;
const HEAD_SIZE = 9;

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
      {clamped >= 1 && (
        <View
          style={[
            styles.stickWrapper,
            {
              width: size,
              left: verticalLeft,
              top: verticalTop,
              transform: [{ rotate: "90deg" }],
            },
          ]}
        >
          <Stick length={size} />
        </View>
      )}
      {clamped >= 2 && (
        <View
          style={[
            styles.stickWrapper,
            { width: size, height: STICK_THICKNESS, left: 0, top: 0 },
          ]}
        >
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
              transform: [{ rotate: "90deg" }],
            },
          ]}
        >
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
          ]}
        >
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
              transform: [{ rotate: "-45deg" }],
            },
          ]}
        >
          <Stick length={diagonal} />
        </View>
      )}
    </View>
  );
}

interface MatchstickRowProps {
  points: number;
  groupSize?: number;
}

export function MatchstickRow({ points, groupSize = 38 }: MatchstickRowProps) {
  const safePoints = Math.max(0, Math.min(30, Math.floor(points)));
  const groupCount = Math.ceil(safePoints / 5);

  return (
    <View style={styles.row}>
      {Array.from({ length: groupCount }, (_, index) => {
        const remaining = safePoints - index * 5;
        return (
          <MatchstickGroup
            key={index}
            count={Math.min(5, remaining)}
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

export function MatchstickBox({
  points,
  target = 30,
  groupSize = 38,
}: MatchstickBoxProps) {
  const safePoints = Math.max(0, Math.min(target, Math.floor(points)));

  if (target === 15) {
    return (
      <View style={styles.container}>
        <MatchstickRow points={safePoints} groupSize={groupSize} />
      </View>
    );
  }

  const malas = Math.min(15, safePoints);
  const buenas = Math.max(0, safePoints - 15);

  return (
    <View style={styles.container}>
      <MatchstickRow points={malas} groupSize={groupSize} />
      <View style={styles.divider} />
      <MatchstickRow points={buenas} groupSize={groupSize} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    minHeight: 38,
  },
  group: {
    position: "relative",
  },
  stickWrapper: {
    position: "absolute",
    height: STICK_THICKNESS,
    justifyContent: "center",
  },
  stick: {
    position: "relative",
    justifyContent: "center",
  },
  stickBody: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: Colors.wood,
    borderRadius: STICK_THICKNESS / 2,
  },
  stickHead: {
    position: "absolute",
    right: -1,
    top: (STICK_THICKNESS - HEAD_SIZE) / 2,
    width: HEAD_SIZE,
    height: HEAD_SIZE,
    borderRadius: HEAD_SIZE / 2,
    backgroundColor: Colors.ember,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    opacity: 0.7,
  },
});
