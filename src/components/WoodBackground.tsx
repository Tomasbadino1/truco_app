import { StyleSheet, View, type ViewStyle } from 'react-native';

import { Colors } from '@/theme/colors';

const PLANKS: { color: string; weight: number }[] = [
  { color: Colors.woodDark, weight: 3 },
  { color: Colors.woodMid, weight: 2 },
  { color: Colors.woodWarm, weight: 3 },
  { color: Colors.woodMid, weight: 2.5 },
  { color: Colors.woodDark, weight: 3 },
  { color: Colors.woodWarm, weight: 2 },
  { color: Colors.woodMid, weight: 3 },
];

const GRAIN_POSITIONS = ['22%', '48%', '74%'];

export function WoodBackground({ style }: { style?: ViewStyle }) {
  return (
    <View pointerEvents="none" style={[styles.container, style]}>
      {PLANKS.map((plank, index) => (
        <View
          key={index}
          style={[styles.plank, { backgroundColor: plank.color, flex: plank.weight }]}>
          {GRAIN_POSITIONS.map((left, grainIndex) => (
            <View
              key={grainIndex}
              style={[styles.grain, { left } as ViewStyle]}
            />
          ))}
        </View>
      ))}
      <View style={styles.edgeDarkenLeft} />
      <View style={styles.edgeDarkenRight} />
      <View style={styles.overallShade} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    backgroundColor: Colors.woodDark,
    overflow: 'hidden',
  },
  plank: {
    position: 'relative',
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: 'rgba(0, 0, 0, 0.55)',
  },
  grain: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255, 214, 160, 0.05)',
  },
  edgeDarkenLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 26,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  edgeDarkenRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 26,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  overallShade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
  },
});
