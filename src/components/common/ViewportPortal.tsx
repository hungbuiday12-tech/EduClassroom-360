import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface ViewportPortalProps {
  active: boolean;
  children: React.ReactNode;
  lockScroll?: boolean;
}

const activeScrollLocks = new Set<symbol>();
let baselineBodyOverflow: string | null = null;

export function getActiveViewportScrollLockCount(): number {
  return activeScrollLocks.size;
}

export function ensureViewportScrollUnlocked(): void {
  if (typeof document === 'undefined') return;
  if (activeScrollLocks.size === 0 && document.body.style.overflow === 'hidden') {
    document.body.style.overflow = baselineBodyOverflow ?? '';
    baselineBodyOverflow = null;
  }
}

/**
 * Renders fullscreen workspaces and modals directly inside document.body when active,
 * bypassing ancestor CSS transforms, backdrop-filter, z-index stacking contexts, or overflow clipping.
 */
export const ViewportPortal: React.FC<ViewportPortalProps> = ({
  active,
  children,
  lockScroll = true
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!active || !lockScroll || typeof document === 'undefined') return;
    const token = Symbol('ViewportPortalScrollLock');
    if (activeScrollLocks.size === 0) {
      const current = document.body.style.overflow;
      baselineBodyOverflow = current === 'hidden' ? '' : current;
      document.body.style.overflow = 'hidden';
    }
    activeScrollLocks.add(token);

    return () => {
      activeScrollLocks.delete(token);
      if (activeScrollLocks.size === 0) {
        document.body.style.overflow = baselineBodyOverflow ?? '';
        baselineBodyOverflow = null;
      }
    };
  }, [active, lockScroll]);

  if (!active || !mounted || typeof document === 'undefined') {
    return <>{children}</>;
  }

  return createPortal(children, document.body);
};
