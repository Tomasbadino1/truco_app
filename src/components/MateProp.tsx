import { StyleSheet, View } from 'react-native';

import { Colors } from '@/theme/colors';

export function MateProp() {
  return (
    <View pointerEvents="none" accessibilityLabel="Mate" style={styles.container}>
      <View style={styles.steamLeft} />
      <View style={styles.steamRight} />

      <View style={styles.coaster} />

      <View style={styles.gourd}>
        <View style={styles.gourdHighlight} />
        <View style={styles.gourdRim}>
          <View style={styles.gourdHole} />
        </View>
      </View>

      <View style={styles.bombilla}>
        <View style={styles.bombillaTip} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 38,
    height: 48,
    position: 'relative',
  },
  steamLeft: {
    position: 'absolute',
    top: 0,
    left: 10,
    width: 2,
    height: 8,
    borderRadius: 1,
    backgroundColor: 'rgba(232, 211, 181, 0.2)',
    transform: [{ rotate: '-12deg' }],
  },
  steamRight: {
    position: 'absolute',
    top: 1,
    left: 16,
    width: 2,
    height: 6,
    borderRadius: 1,
    backgroundColor: 'rgba(232, 211, 181, 0.14)',
    transform: [{ rotate: '14deg' }],
  },
  coaster: {
    position: 'absolute',
    bottom: 0,
    left: 4,
    width: 24,
    height: 5,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: 'rgba(198, 151, 73, 0.28)',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  gourd: {
    position: 'absolute',
    bottom: 3,
    left: 3,
    width: 24,
    height: 32,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: '#3A2214',
    transform: [{ rotate: '-6deg' }],
    overflow: 'hidden',
  },
  gourdHighlight: {
    position: 'absolute',
    left: 4,
    bottom: 6,
    width: 4,
    height: 14,
    borderRadius: 2,
    backgroundColor: 'rgba(232, 211, 181, 0.16)',
  },
  gourdRim: {
    position: 'absolute',
    top: 1,
    left: 2,
    right: 2,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: '#6B4423',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gourdHole: {
    width: '72%',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#1B110A',
  },
  bombilla: {
    position: 'absolute',
    top: 2,
    left: 25,
    width: 2,
    height: 27,
    borderRadius: 1,
    backgroundColor: '#C9B79C',
    transform: [{ rotate: '22deg' }],
  },
  bombillaTip: {
    position: 'absolute',
    top: -2,
    left: -1,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.wood,
  },
});
