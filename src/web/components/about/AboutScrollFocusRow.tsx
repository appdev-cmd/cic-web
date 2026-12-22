'use client';

import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';

export interface AboutScrollFocusRowProps {
  rowKey: 'partners' | 'clients';
  motionEnabled: boolean;
  className?: string;
  children: React.ReactNode;
}

const SPRING_CONFIG = {
  stiffness: 180,
  damping: 28,
  mass: 0.35,
} as const;

const AnimatedScrollFocusRow: React.FC<{
  rowKey: 'partners' | 'clients';
  className?: string;
  children: React.ReactNode;
}> = ({ rowKey, className, children }) => {
  // Attach ref to the non-transformed outer wrapper so useScroll measures stable coordinates
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ['start end', 'end start'],
  });

  const rawOpacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0.12, 1, 1, 0.14]);
  const rawY = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [28, 0, 0, -20]);
  const rawScale = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0.975, 1, 1, 0.98]);

  const opacity = useSpring(rawOpacity, SPRING_CONFIG);
  const y = useSpring(rawY, SPRING_CONFIG);
  const scale = useSpring(rawScale, SPRING_CONFIG);

  return (
    <div ref={wrapperRef} data-scroll-focus-row={rowKey}>
      <motion.div
        data-scroll-focus-inner={rowKey}
        style={{ opacity, y, scale }}
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
};

export const AboutScrollFocusRow: React.FC<AboutScrollFocusRowProps> = ({
  rowKey,
  motionEnabled,
  className,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();

  if (!motionEnabled || prefersReducedMotion) {
    return (
      <div data-scroll-focus-row={rowKey}>
        <div data-scroll-focus-inner={rowKey} className={className}>
          {children}
        </div>
      </div>
    );
  }

  return (
    <AnimatedScrollFocusRow rowKey={rowKey} className={className}>
      {children}
    </AnimatedScrollFocusRow>
  );
};
