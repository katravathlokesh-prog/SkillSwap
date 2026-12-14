import { type HTMLMotionProps, motion } from 'motion/react';
import type { ReactNode } from 'react';

interface SpotlightCardProps extends Omit<HTMLMotionProps<'article'>, 'children'> {
  as?: 'article' | 'div';
  children: ReactNode;
}

export function SpotlightCard({
  as = 'article',
  className = '',
  children,
  onPointerMove,
  ...rest
}: SpotlightCardProps) {
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--spot-x', `${x}px`);
    e.currentTarget.style.setProperty('--spot-y', `${y}px`);
  };

  if (as === 'div') {
    return (
      <motion.div
        onPointerMove={(e) => {
          handlePointerMove(e);
          (onPointerMove as ((ev: React.PointerEvent<HTMLDivElement>) => void) | undefined)?.(e);
        }}
        className={`spotlight-card relative overflow-hidden ${className}`}
        {...(rest as HTMLMotionProps<'div'>)}
      >
        <div aria-hidden="true" className="spotlight-glow" />
        <div className="relative z-10 flex h-full flex-col justify-between">
          {children}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.article
      onPointerMove={(e) => {
        handlePointerMove(e);
        onPointerMove?.(e);
      }}
      className={`spotlight-card relative overflow-hidden ${className}`}
      {...rest}
    >
      <div aria-hidden="true" className="spotlight-glow" />
      <div className="relative z-10 flex h-full flex-col justify-between">
        {children}
      </div>
    </motion.article>
  );
}
