import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { Check } from '@/components/icons';
import { colors } from '@/theme';

const SIZE = 96;

type Props = {
  /** Increase it to show the check once more (0 shows nothing). */
  trigger: number;
};

/**
 * A big check that pops in the middle of the screen for about a second after saving
 * (a delivery or an expense). It never blocks touches.
 */
export function SavedCheck({ trigger }: Props) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (trigger === 0) return;
    progress.stopAnimation();
    progress.setValue(0);
    const animation = Animated.sequence([
      Animated.spring(progress, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }),
      Animated.delay(450),
      Animated.timing(progress, { toValue: 2, duration: 250, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [trigger, progress]);

  const opacity = progress.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] });
  const scale = progress.interpolate({ inputRange: [0, 1, 2], outputRange: [0.6, 1, 1] });

  return (
    <Animated.View pointerEvents="none" style={[styles.overlay, { opacity }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.circle, { transform: [{ scale }] }]}>
        <Check color={colors.onAccent} size={56} strokeWidth={3} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
