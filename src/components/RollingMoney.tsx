import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Text, type TextProps } from 'react-native';

import { formatMoney, tickerValue } from '@/logic/money';

const DURATION_MS = 400;

type Props = Omit<TextProps, 'children'> & {
  /** Integer pesos. */
  value: number;
};

/**
 * A money amount that rolls up to its new value when it increases (a delivery was added).
 * Decreases and the first render jump straight to the value, and so does everything when
 * the phone asks to reduce motion. Only this text re-renders while it rolls.
 */
export function RollingMoney({ value, ...textProps }: Props) {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);
  const reduceMotion = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => (reduceMotion.current = enabled),
      () => {},
    );
  }, []);

  useEffect(() => {
    const from = shownRef.current;
    const show = (v: number) => {
      shownRef.current = v;
      setShown(v);
    };
    if (value <= from || reduceMotion.current) {
      show(value);
      return;
    }
    let frame = 0;
    const start = Date.now();
    const step = () => {
      const progress = (Date.now() - start) / DURATION_MS;
      show(tickerValue(from, value, progress));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // A new value mid-roll continues from what is on screen; unmounting lands on the target.
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <Text {...textProps} accessibilityLabel={formatMoney(value)}>
      {formatMoney(shown)}
    </Text>
  );
}
