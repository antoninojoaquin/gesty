import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Check } from '@/components/icons';
import { colors, sizes, spacing } from '@/theme';

const SIZE = 72;
/** Rests just above the bottom buttons ("Gasto" / "Cerrar turno"), so it never covers them. */
const REST_ABOVE_BOTTOM = sizes.button + spacing.xl + spacing.lg;

type Props = {
  /** Increase it to show the check once more (0 shows nothing). */
  trigger: number;
};

/**
 * A check that slides up from the bottom of the screen after saving an expense (nothing else
 * on screen changes then), stays for a moment and fades out. It never blocks touches.
 */
export function SavedCheck({ trigger }: Props) {
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (trigger === 0) return;
    progress.stopAnimation();
    progress.setValue(0);
    const animation = Animated.sequence([
      Animated.spring(progress, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 6 }),
      Animated.delay(500),
      Animated.timing(progress, { toValue: 2, duration: 250, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [trigger, progress]);

  const bottom = insets.bottom + REST_ABOVE_BOTTOM;
  // Starts fully below the screen edge and rises to its resting place.
  const translateY = progress.interpolate({ inputRange: [0, 1, 2], outputRange: [bottom + SIZE, 0, 0] });
  const opacity = progress.interpolate({ inputRange: [0, 0.4, 1, 2], outputRange: [0, 1, 1, 0] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.check, { bottom, opacity, transform: [{ translateY }] }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Check color={colors.onAccent} size={42} strokeWidth={3} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  check: {
    position: 'absolute',
    alignSelf: 'center',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
