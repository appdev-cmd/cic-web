'use client';

import type { HTMLAttributes, ReactNode } from 'react';
import { motion } from 'motion/react';
import { useMotionEnabled } from './MotionProvider';
import { CIC_EASE, MOTION_DURATION, MOTION_OFFSET, MOTION_VIEWPORT, staggerDelay } from './tokens';

export type RevealVariant = 'up' | 'fade' | 'scale';
export type RevealTag = 'div' | 'article' | 'section';

type ConflictingMotionDomProp = 'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd';

export interface RevealProps extends Omit<HTMLAttributes<HTMLElement>, ConflictingMotionDomProp> {
  as?: RevealTag;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  disabled?: boolean;
  children: ReactNode;
  [dataAttr: `data-${string}`]: unknown;
}

function getRevealStates(variant: RevealVariant) {
  switch (variant) {
    case 'fade':
      return {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
      };
    case 'scale':
      return {
        initial: { opacity: 0, y: MOTION_OFFSET.sm, scale: 0.985 },
        whileInView: { opacity: 1, y: 0, scale: 1 },
      };
    case 'up':
    default:
      return {
        initial: { opacity: 0, y: MOTION_OFFSET.md },
        whileInView: { opacity: 1, y: 0 },
      };
  }
}

/**
 * GPU-only scroll reveal primitive (`transform` + `opacity`) respecting both
 * OS `prefers-reduced-motion` and Page Builder `editMode` policies.
 */
export function Reveal({
  as = 'div',
  variant = 'up',
  delay = 0,
  duration,
  disabled = false,
  className,
  children,
  ...rest
}: Readonly<RevealProps>) {
  const motionEnabled = useMotionEnabled();

  if (!motionEnabled || disabled) {
    const StaticTag = as;
    return (
      <StaticTag className={className} {...rest}>
        {children}
      </StaticTag>
    );
  }

  const states = getRevealStates(variant);
  const motionProps = {
    initial: states.initial,
    whileInView: states.whileInView,
    viewport: MOTION_VIEWPORT,
    transition: {
      duration: duration ?? MOTION_DURATION.base,
      delay,
      ease: CIC_EASE,
    },
    className,
  };

  if (as === 'article') {
    return (
      <motion.article {...motionProps} {...rest}>
        {children}
      </motion.article>
    );
  }
  if (as === 'section') {
    return (
      <motion.section {...motionProps} {...rest}>
        {children}
      </motion.section>
    );
  }
  return (
    <motion.div {...motionProps} {...rest}>
      {children}
    </motion.div>
  );
}

export interface RevealGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, ConflictingMotionDomProp> {
  children: ReactNode;
  [dataAttr: `data-${string}`]: unknown;
}

/**
 * Semantic wrapper for multi-item grids/lists paired with `<RevealItem>`.
 */
export function RevealGroup({ children, ...rest }: Readonly<RevealGroupProps>) {
  return <div {...rest}>{children}</div>;
}

export interface RevealItemProps extends Omit<RevealProps, 'delay'> {
  index: number;
  columns?: number;
  step?: number;
  maxDelay?: number;
}

/**
 * Column-staggered `<Reveal>` item designed for cards, metrics, and grid entries.
 */
export function RevealItem({
  index,
  columns = 3,
  step = 0.06,
  maxDelay = 0.24,
  ...props
}: Readonly<RevealItemProps>) {
  return <Reveal delay={staggerDelay(index, columns, step, maxDelay)} {...props} />;
}
