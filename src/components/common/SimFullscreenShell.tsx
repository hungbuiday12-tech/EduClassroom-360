import React, { useEffect, useRef } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

const activeFullscreenLocks = new Set<symbol>();

export function getActiveSimFullscreenCount(): number {
  return activeFullscreenLocks.size;
}

export function syncRootFullscreenClasses() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (activeFullscreenLocks.size > 0) {
    root.classList.add('sim-fullscreen-active');
    root.classList.add('pre-fullscreen-active');
  } else {
    root.classList.remove('sim-fullscreen-active');
    root.classList.remove('pre-fullscreen-active');
  }
}

function triggerViewportResize() {
  if (typeof window === 'undefined') return;
  window.requestAnimationFrame(() => {
    window.dispatchEvent(new Event('resize'));
  });
  window.setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
  }, 120);
}

/**
 * Shared zero-unmount fullscreen controller for all 2D/3D simulations.
 * Keeps live WebGL canvases mounted while clearing ancestor CSS traps
 * (transform/filter/backdrop-filter/sidebar/header) and notifying ResizeObservers.
 */
export function useSimFullscreen(isFullscreen: boolean, onExit: () => void) {
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;

  useEffect(() => {
    if (!isFullscreen) {
      return;
    }

    const token = Symbol('SimFullscreenLock');
    activeFullscreenLocks.add(token);
    syncRootFullscreenClasses();
    triggerViewportResize();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExitRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      activeFullscreenLocks.delete(token);
      syncRootFullscreenClasses();
      triggerViewportResize();
    };
  }, [isFullscreen]);
}

interface SimFullscreenButtonProps {
  isFullscreen: boolean;
  onToggle: () => void;
  className?: string;
  size?: 'sm' | 'md';
  isEn?: boolean;
  compact?: boolean;
  enterLabel?: string;
  exitLabel?: string;
}

export const SimFullscreenButton: React.FC<SimFullscreenButtonProps> = ({
  isFullscreen,
  onToggle,
  className = '',
  size = 'sm',
  isEn = false,
  compact = false,
  enterLabel,
  exitLabel,
}) => {
  const resolvedEnter = enterLabel ?? (isEn ? 'Fullscreen' : 'Toàn màn hình');
  const resolvedExit = exitLabel ?? (isEn ? 'Exit' : 'Thu gọn');
  const padding = compact ? 'p-1.5 text-[11px]' : size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1.5 text-[11px]';
  return (
    <button
      type="button"
      onClick={onToggle}
      title={isFullscreen ? `${resolvedExit} (Esc)` : `${resolvedEnter} 3D`}
      className={`inline-flex items-center gap-1.5 rounded-lg border font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${padding} ${
        isFullscreen
          ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
          : 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
      } ${className}`}
    >
      {isFullscreen ? (
        <>
          <Minimize2 className="h-3.5 w-3.5 shrink-0" />
          {!compact && <span>{resolvedExit}</span>}
        </>
      ) : (
        <>
          <Maximize2 className="h-3.5 w-3.5 shrink-0" />
          {!compact && <span>{resolvedEnter}</span>}
        </>
      )}
    </button>
  );
};
