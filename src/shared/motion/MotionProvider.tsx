'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { CIC_EASE, MOTION_DURATION } from './tokens';

const MotionPolicyContext = createContext<boolean>(true);

/**
 * Returns whether scroll-reveal entrance animations are currently enabled
 * (disabled in CMS Page Builder editMode or when motion policy is turned off).
 */
export function useMotionEnabled(): boolean {
  return useContext(MotionPolicyContext);
}

interface MotionProviderProps {
  enabled?: boolean;
  children: ReactNode;
}

/**
 * Global motion boundary wrapping `<MotionConfig reducedMotion="...">` and
 * exposing the CMS Page Builder editMode motion policy to descendant `<Reveal>` primitives.
 */
export function MotionProvider({ enabled = true, children }: Readonly<MotionProviderProps>) {
  return (
    <MotionPolicyContext.Provider value={enabled}>
      <MotionConfig
        reducedMotion={enabled ? 'user' : 'always'}
        transition={{ duration: MOTION_DURATION.base, ease: CIC_EASE }}
      >
        {children}
      </MotionConfig>
    </MotionPolicyContext.Provider>
  );
}
