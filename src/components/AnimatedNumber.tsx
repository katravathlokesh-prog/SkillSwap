import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  suffix?: string;
  showDelta?: boolean;
  className?: string;
}

export function AnimatedNumber({
  value,
  suffix = '',
  showDelta = false,
  className = '',
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const [delta, setDelta] = useState<{ key: number; diff: number } | null>(null);
  const prevValueRef = useRef(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startVal = prevValueRef.current;
    const endVal = value;
    if (startVal === endVal) return;

    const diff = endVal - startVal;
    if (showDelta) {
      setDelta({ key: Date.now(), diff });
    }

    const duration = 260;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startVal + diff * eased));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplayValue(endVal);
        prevValueRef.current = endVal;
      }
    };

    rafRef.current = requestAnimationFrame(step);

    const timer = showDelta
      ? window.setTimeout(() => setDelta(null), 1400)
      : undefined;

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (timer !== undefined) window.clearTimeout(timer);
      prevValueRef.current = endVal;
    };
  }, [value, showDelta]);

  return (
    <span className={`relative inline-flex items-baseline gap-1.5 ${className}`}>
      <motion.span
        key={value}
        initial={{ scale: 1 }}
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="inline-block tabular-nums"
      >
        {displayValue}
        {suffix}
      </motion.span>
      <AnimatePresence>
        {delta && (
          <motion.span
            key={delta.key}
            initial={{ opacity: 0, y: 4, scale: 0.9 }}
            animate={{ opacity: 1, y: -2, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
            className={`pointer-events-none font-mono-tabular text-[11px] font-bold ${
              delta.diff > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {delta.diff > 0 ? `+${delta.diff}` : delta.diff}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
