import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  callName,
  type EnvidoCallType,
  type PendingCall,
  type TrucoCallType,
} from '@/game/engine';
import { Colors } from '@/theme/colors';

function BarSegment({
  label,
  enabled,
  active = false,
  onPress,
}: {
  label: string;
  enabled: boolean;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled, selected: active }}
      disabled={!enabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.segment,
        active && styles.segmentActive,
        pressed && enabled && styles.pressed,
      ]}>
      <Text
        style={[
          styles.segmentText,
          active && styles.segmentTextActive,
          !enabled && styles.segmentTextDisabled,
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

function ChipButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        disabled && styles.chipDisabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

export interface GameCallBarProps {
  pending: PendingCall | null;
  responderIsHuman: boolean;
  humanTurn: boolean;
  locked: boolean;
  envidoOptions: EnvidoCallType[];
  trucoOptions: TrucoCallType[];
  mazoAvailable: boolean;
  onQuiero: () => void;
  onNoQuiero: () => void;
  onEnvido: (type: EnvidoCallType) => void;
  onTruco: (type: TrucoCallType) => void;
  onMazo: () => void;
}

export function GameCallBar({
  pending,
  responderIsHuman,
  humanTurn,
  locked,
  envidoOptions,
  trucoOptions,
  mazoAvailable,
  onQuiero,
  onNoQuiero,
  onEnvido,
  onTruco,
  onMazo,
}: GameCallBarProps) {
  const [envidoMenuOpen, setEnvidoMenuOpen] = useState(false);
  const humanCanAct = humanTurn && !locked;
  const canRespond = responderIsHuman && !locked;
  const baseTruco = trucoOptions[0];
  const trucoEnabled = humanCanAct && !pending && baseTruco !== undefined;
  const envidoEnabled = humanCanAct && !pending && envidoOptions.length > 0;
  const mazoEnabled = !locked && mazoAvailable;
  const showEnvidoMenu = envidoMenuOpen && envidoEnabled;
  const trucoLabel =
    baseTruco === 'retruco' ? 'Retruco' : baseTruco === 'valeCuatro' ? 'Vale 4' : 'Truco';

  useEffect(() => {
    if (!envidoEnabled) setEnvidoMenuOpen(false);
  }, [envidoEnabled]);

  return (
    <View>
      {responderIsHuman && pending && (
        <View style={styles.responsePanel}>
          <View style={styles.responseHeader}>
            <Text style={styles.responseTitle}>
              {pending.caller === 'nosotros' ? 'Vos' : 'Rival'} cantó {callName(pending.type)}
            </Text>
            <View style={styles.stakeBadge}>
              <Text style={styles.stakeText}>
                {pending.stake} {pending.stake === 1 ? 'punto' : 'puntos'}
              </Text>
            </View>
          </View>

          <View style={styles.responseButtons}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Quiero"
              accessibilityState={{ disabled: !canRespond }}
              disabled={!canRespond}
              onPress={onQuiero}
              style={({ pressed }) => [
                styles.quieroButton,
                !canRespond && styles.buttonDisabled,
                pressed && canRespond && styles.pressed,
              ]}>
              <Text style={styles.quieroText}>Quiero</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="No quiero"
              accessibilityState={{ disabled: !canRespond }}
              disabled={!canRespond}
              onPress={onNoQuiero}
              style={({ pressed }) => [
                styles.noQuieroButton,
                !canRespond && styles.buttonDisabled,
                pressed && canRespond && styles.pressed,
              ]}>
              <Text style={styles.noQuieroText}>No quiero</Text>
            </Pressable>
          </View>

          {(envidoOptions.length > 0 || trucoOptions.length > 0) && (
            <View style={styles.raisesRow}>
              <Text style={styles.raisesLabel}>SUBIR</Text>
              {envidoOptions.map((type) => (
                <ChipButton
                  key={type}
                  label={callName(type)}
                  disabled={!canRespond}
                  onPress={() => onEnvido(type)}
                />
              ))}
              {trucoOptions.map((type) => (
                <ChipButton
                  key={type}
                  label={callName(type)}
                  disabled={!canRespond}
                  onPress={() => onTruco(type)}
                />
              ))}
            </View>
          )}
        </View>
      )}

      {showEnvidoMenu && (
        <View style={styles.envidoMenu}>
          <Text style={styles.envidoMenuLabel}>CANTAR ENVIDO</Text>
          <View style={styles.envidoMenuOptions}>
            {envidoOptions.map((type) => (
              <ChipButton
                key={type}
                label={callName(type)}
                disabled={!humanCanAct}
                onPress={() => {
                  setEnvidoMenuOpen(false);
                  onEnvido(type);
                }}
              />
            ))}
          </View>
        </View>
      )}

      <View style={styles.bar}>
        <BarSegment
          label={trucoLabel}
          enabled={trucoEnabled}
          onPress={() => baseTruco && onTruco(baseTruco)}
        />
        <View style={styles.separator} />
        <BarSegment
          label="Envido"
          enabled={envidoEnabled}
          active={showEnvidoMenu}
          onPress={() => setEnvidoMenuOpen((open) => !open)}
        />
        <View style={styles.separator} />
        <BarSegment label="Flor" enabled={false} onPress={() => {}} />
        <View style={styles.separator} />
        <BarSegment label="Mazo" enabled={mazoEnabled} onPress={onMazo} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  responsePanel: {
    backgroundColor: 'rgba(10, 6, 4, 0.95)',
    borderTopWidth: 1,
    borderTopColor: Colors.gold,
    paddingHorizontal: 12,
    paddingTop: 9,
    paddingBottom: 10,
    gap: 8,
  },
  responseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  responseTitle: {
    color: Colors.gold,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
    textAlign: 'center',
    flexShrink: 1,
  },
  stakeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(198, 151, 73, 0.14)',
  },
  stakeText: {
    color: Colors.wood,
    fontSize: 10,
    fontWeight: '800',
  },
  responseButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  quieroButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gold,
    borderWidth: 1,
    borderColor: '#E0B56B',
  },
  quieroText: {
    color: Colors.woodDark,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  noQuieroButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(120, 40, 25, 0.25)',
    borderWidth: 1.5,
    borderColor: '#B4543C',
  },
  noQuieroText: {
    color: '#F0A58C',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  raisesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  raisesLabel: {
    color: Colors.goldDim,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  envidoMenu: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(10, 6, 4, 0.92)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(198, 151, 73, 0.35)',
  },
  envidoMenuLabel: {
    color: Colors.goldDim,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  envidoMenuOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: Colors.goldDim,
    backgroundColor: 'rgba(198, 151, 73, 0.14)',
  },
  chipDisabled: {
    opacity: 0.4,
  },
  chipText: {
    color: Colors.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: Colors.header,
    borderTopWidth: 1,
    borderTopColor: Colors.goldDim,
    paddingHorizontal: 4,
    paddingVertical: 3,
  },
  segment: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  segmentActive: {
    backgroundColor: 'rgba(198, 151, 73, 0.14)',
  },
  segmentText: {
    color: Colors.wood,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  segmentTextActive: {
    color: Colors.gold,
  },
  segmentTextDisabled: {
    color: 'rgba(168, 159, 145, 0.42)',
  },
  separator: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 7,
    backgroundColor: Colors.gold,
    opacity: 0.7,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.72,
  },
});
