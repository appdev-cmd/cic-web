'use client';

import type { HTMLAttributes, ReactNode } from 'react';
import { motion } from 'motion/react';
import { useMotionEnabled } from './MotionProvider';
import { CIC_EASE, MOTION_DURATION, MOTION_OFFSET, MOTION_VIEWPORT, staggerDelay } from './tokens';

export type RevealVariant = 'up' | 'left' | 'right' | 'scale' | 'fade';
export type RevealDistance = keyof typeof MOTION_OFFSET;
export type RevealTrigger = 'inView' | 'mount';
export type RevealTag = 'div' | 'article' | 'section';

type ConflictingMotionDomProp = 'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd';

export interface RevealProps extends Omit<HTMLAttributes<HTMLElement>, ConflictingMotionDomProp> {
  as?: RevealTag;
  variant?: RevealVariant;
  distance?: RevealDistance;
  trigger?: RevealTrigger;
  delay?: number;
  duration?: number;
  disabled?: boolean;
  children: ReactNode;
  [dataAttr: `data-${string}`]: unknown;
}

function getRevealStates(variant: RevealVariant, distance: RevealDistance) {
  const offset = MOTION_OFFSET[distance];

  switch (variant) {
    case 'fade':
      return {
        initial: { opacity: 0 },
        target: { opacity: 1 },
      };
    case 'scale':
      return {
        initial: { opacity: 0, scale: 0.95 },
        target: { opacity: 1, scale: 1 },
      };
    case 'left':
      return {
        initial: { opacity: 0, x: -offset },
        target: { opacity: 1, x: 0 },
      };
    case 'right':
      return {
        initial: { opacity: 0, x: offset },
        target: { opacity: 1, x: 0 },
      };
    case 'up':
    default:
      return {
        initial: { opacity: 0, y: offset },
        target: { opacity: 1, y: 0 },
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
  distance = 'md',
  trigger = 'inView',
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

  const states = getRevealStates(variant, distance);
  const transition = {
    duration: duration ?? MOTION_DURATION.base,
    delay,
    ease: CIC_EASE,
  };
  const motionProps =
    trigger === 'mount'
      ? {
          initial: states.initial,
          animate: states.target,
          transition,
          className,
        }
      : {
          initial: states.initial,
          whileInView: states.target,
          viewport: MOTION_VIEWPORT,
          transition,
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
  step = 0.1,
  maxDelay = 0.35,
  duration = MOTION_DURATION.card,
  ...props
}: Readonly<RevealItemProps>) {
  return (
    <Reveal
      delay={staggerDelay(index, columns, step, maxDelay)}
      duration={duration}
      {...props}
    />
  );
}
