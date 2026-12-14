import {
  type HTMLMotionProps,
  motion,
  useMotionValue,
  useSpring,
} from 'motion/react';
import type { ReactNode } from 'react';
import type { ButtonMotionId } from '../utils/buttonCustomization';

interface InteractiveButtonProps
  extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: 'primary' | 'secondary';
  motionStyle?: ButtonMotionId;
  showSheen?: boolean;
  children: ReactNode;
}

export function InteractiveButton({
  variant = 'primary',
  motionStyle = 'spring',
  showSheen = true,
  className = '',
  children,
  disabled,
  onPointerMove,
  onPointerLeave,
  ...rest
}: InteractiveButtonProps) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const magX = useSpring(rawX, { stiffness: 320, damping: 22 });
  const magY = useSpring(rawY, { stiffness: 320, damping: 22 });

  const isMagnetic = motionStyle === 'magnetic' && !disabled;

  const hoverAnim = disabled
    ? undefined
    : motionStyle === 'crisp'
      ? { scale: 1.01 }
      : { y: -2, scale: 1.02 };

  const tapAnim = disabled
    ? undefined
    : motionStyle === 'crisp'
      ? { scale: 0.97 }
      : { scale: 0.96, y: 0 };

  const baseVariantClass =
    variant === 'primary' ? 'btn-custom-primary' : 'btn-custom-secondary';

  return (
    <motion.button
      style={isMagnetic ? { x: magX, y: magY } : undefined}
      whileHover={hoverAnim}
      whileTap={tapAnim}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      disabled={disabled}
      onPointerMove={(e) => {
        if (isMagnetic) {
          const rect = e.currentTarget.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
          const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
          rawX.set(Math.max(-6, Math.min(6, dx)));
          rawY.set(Math.max(-4, Math.min(4, dy)));
        }
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        if (isMagnetic) {
          rawX.set(0);
          rawY.set(0);
        }
        onPointerLeave?.(e);
      }}
      className={`group relative overflow-hidden ${baseVariantClass} ${className}`}
      {...rest}
    >
      {variant === 'primary' && showSheen && !disabled && (
        <span aria-hidden="true" className="btn-sheen-layer" />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
        {children}
      </span>
    </motion.button>
  );
}

interface InteractiveAnchorProps extends Omit<HTMLMotionProps<'a'>, 'children'> {
  variant?: 'primary' | 'secondary';
  motionStyle?: ButtonMotionId;
  showSheen?: boolean;
  children: ReactNode;
}

export function InteractiveAnchor({
  variant = 'primary',
  motionStyle = 'spring',
  showSheen = true,
  className = '',
  children,
  onPointerMove,
  onPointerLeave,
  ...rest
}: InteractiveAnchorProps) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const magX = useSpring(rawX, { stiffness: 320, damping: 22 });
  const magY = useSpring(rawY, { stiffness: 320, damping: 22 });

  const isMagnetic = motionStyle === 'magnetic';

  const hoverAnim =
    motionStyle === 'crisp' ? { scale: 1.01 } : { y: -2, scale: 1.02 };
  const tapAnim =
    motionStyle === 'crisp' ? { scale: 0.97 } : { scale: 0.96, y: 0 };

  const baseVariantClass =
    variant === 'primary' ? 'btn-custom-primary' : 'btn-custom-secondary';

  return (
    <motion.a
      style={isMagnetic ? { x: magX, y: magY } : undefined}
      whileHover={hoverAnim}
      whileTap={tapAnim}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      onPointerMove={(e) => {
        if (isMagnetic) {
          const rect = e.currentTarget.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
          const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
          rawX.set(Math.max(-6, Math.min(6, dx)));
          rawY.set(Math.max(-4, Math.min(4, dy)));
        }
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        if (isMagnetic) {
          rawX.set(0);
          rawY.set(0);
        }
        onPointerLeave?.(e);
      }}
      className={`group relative overflow-hidden ${baseVariantClass} ${className}`}
      {...rest}
    >
      {variant === 'primary' && showSheen && (
        <span aria-hidden="true" className="btn-sheen-layer" />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
        {children}
      </span>
    </motion.a>
  );
}
