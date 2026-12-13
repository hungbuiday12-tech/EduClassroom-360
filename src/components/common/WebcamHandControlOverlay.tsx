import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  FlipHorizontal2,
  Hand,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  X
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  HAND_SKELETON_CONNECTIONS,
  HandGestureId,
  HandGestureTracker,
  HandTrackingFrame
} from '../spatial3d/handGestureTracker';

interface WebcamHandControlOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onGoBack?: () => void;
  canGoBack?: boolean;
}

type MinimalActionState = 'idle' | 'move' | 'pinch' | 'scroll' | 'back_hold' | 'snap_hold';
type SensitivityLevel = 'normal' | 'high' | 'turbo';

const SENSITIVITY_CONFIG: Record<
  SensitivityLevel,
  { sensX: number; sensY: number; smoothing: number; lerp: number }
> = {
  normal: { sensX: 1.55, sensY: 1.5, smoothing: 0.28, lerp: 0.55 },
  high: { sensX: 1.95, sensY: 1.9, smoothing: 0.2, lerp: 0.72 },
  turbo: { sensX: 2.35, sensY: 2.25, smoothing: 0.14, lerp: 0.86 }
};

function findScrollableTarget(x: number, y: number): HTMLElement | Window {
  const el = document.elementFromPoint(x, y) as HTMLElement | null;
  let cur: HTMLElement | null = el;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const style = window.getComputedStyle(cur);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      cur.scrollHeight > cur.clientHeight + 4
    ) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return window;
}

function findClickableElement(el: Element | null): HTMLElement | null {
  if (!el || !(el instanceof HTMLElement)) return null;
  const matched = el.closest(
    'button, a, [role="button"], input, select, textarea, label, [data-clickable="true"]'
  );
  if (matched instanceof HTMLElement) return matched;
  return el;
}

function dispatchPointer(
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'mousedown' | 'mousemove' | 'mouseup' | 'click',
  x: number,
  y: number,
  buttons = 1
): void {
  if (type.startsWith('pointer')) {
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        button: 0,
        buttons
      })
    );
  } else {
    target.dispatchEvent(
      new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        button: 0,
        buttons
      })
    );
  }
}

export const WebcamHandControlOverlay: React.FC<WebcamHandControlOverlayProps> = ({
  isOpen,
  onClose,
  onGoBack,
  canGoBack = false
}) => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorElRef = useRef<HTMLDivElement | null>(null);
  const trackerRef = useRef<HandGestureTracker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanRafRef = useRef<number | null>(null);
  const cursorRafRef = useRef<number | null>(null);

  const [status, setStatus] = useState<'starting' | 'ready' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [minimized, setMinimized] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [sensLevel, setSensLevel] = useState<SensitivityLevel>('high');
  const [restartTick, setRestartTick] = useState(0);

  // React state only updates when discrete action/label changes (zero per-frame cursor lag)
  const [actionState, setActionState] = useState<MinimalActionState>('idle');
  const [handDetected, setHandDetected] = useState(false);
  const [backProgress, setBackProgress] = useState(0);
  const [hoverLabel, setHoverLabel] = useState('');

  // Mutable state for zero-latency 60fps cursor + stable camera lifecycle
  const runtimeRef = useRef({
    mirror: true,
    sensLevel: 'high' as SensitivityLevel,
    canGoBack,
    onGoBack,
    actionState: 'idle' as MinimalActionState,
    handDetected: false,
    hoverLabel: '',
    backPct: 0,
    targetX: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 400,
    targetY: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 300,
    displayX: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 400,
    displayY: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 300,
    prevFistY: null as number | null,
    wasPinching: false,
    dragCanvasTarget: null as HTMLCanvasElement | null,
    dragRangeTarget: null as HTMLInputElement | null,
    sliceStartMs: 0,
    sliceTriggered: false,
    threeStartMs: 0,
    threeTriggered: false,
    lastClickAt: 0,
    lastHoverScanAt: 0,
    lastBackSyncAt: 0
  });

  runtimeRef.current.mirror = mirror;
  runtimeRef.current.sensLevel = sensLevel;
  runtimeRef.current.canGoBack = canGoBack;
  runtimeRef.current.onGoBack = onGoBack;

  const stopCameraAndTracker = useCallback(() => {
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    if (cursorRafRef.current !== null) {
      cancelAnimationFrame(cursorRafRef.current);
      cursorRafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (trackerRef.current) {
      trackerRef.current.dispose();
      trackerRef.current = null;
    }
    const rt = runtimeRef.current;
    if (rt.dragCanvasTarget) {
      dispatchPointer(rt.dragCanvasTarget, 'pointerup', rt.displayX, rt.displayY, 0);
      dispatchPointer(rt.dragCanvasTarget, 'mouseup', rt.displayX, rt.displayY, 0);
      rt.dragCanvasTarget = null;
    }
    rt.dragRangeTarget = null;
    rt.wasPinching = false;
    rt.prevFistY = null;
    rt.sliceStartMs = 0;
  }, []);

  const drawMinimalSkeleton = useCallback((frame: HandTrackingFrame) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!frame.detected || frame.skeletons.length === 0) return;

    const sk = frame.skeletons[0];
    const lms = sk.landmarks;
    if (!lms || lms.length < 21) return;

    const lineColor =
      frame.gesture === 'pinch'
        ? '#10b981'
        : frame.gesture === 'fist_0'
        ? '#f59e0b'
        : frame.gesture === 'slice_2'
        ? '#8b5cf6'
        : '#38bdf8';

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [a, b] of HAND_SKELETON_CONNECTIONS) {
      const p1 = lms[a];
      const p2 = lms[b];
      if (!p1 || !p2) continue;
      ctx.moveTo(p1[0] * w, p1[1] * h);
      ctx.lineTo(p2[0] * w, p2[1] * h);
    }
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    for (const idx of [4, 8, 12, 0]) {
      const pt = lms[idx];
      if (!pt) continue;
      ctx.beginPath();
      ctx.arc(pt[0] * w, pt[1] * h, idx === 8 ? 3.5 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  // Stable callback (uses runtimeRef only — NEVER restarts camera when gestures change!)
  const handleTrackingFrame = useCallback(
    (frame: HandTrackingFrame) => {
      const rt = runtimeRef.current;
      const now = performance.now();

      drawMinimalSkeleton(frame);

      if (!frame.detected) {
        rt.prevFistY = null;
        rt.sliceStartMs = 0;
        rt.sliceTriggered = false;
        rt.threeStartMs = 0;
        rt.threeTriggered = false;
        if (rt.dragCanvasTarget) {
          dispatchPointer(rt.dragCanvasTarget, 'pointerup', rt.displayX, rt.displayY, 0);
          dispatchPointer(rt.dragCanvasTarget, 'mouseup', rt.displayX, rt.displayY, 0);
          rt.dragCanvasTarget = null;
        }
        rt.dragRangeTarget = null;
        rt.wasPinching = false;

        if (rt.handDetected) {
          rt.handDetected = false;
          setHandDetected(false);
        }
        if (rt.actionState !== 'idle') {
          rt.actionState = 'idle';
          setActionState('idle');
        }
        if (rt.backPct !== 0) {
          rt.backPct = 0;
          setBackProgress(0);
        }
        if (rt.hoverLabel !== '') {
          rt.hoverLabel = '';
          setHoverLabel('');
        }
        return;
      }

      if (!rt.handDetected) {
        rt.handDetected = true;
        setHandDetected(true);
      }

      // 1. Map normalized hand coordinate [0..1] to screen coordinates with comfortable reach padding
      const pad = 0.05;
      const normX = Math.max(0, Math.min(1, (frame.cursorX - pad) / (1 - pad * 2)));
      const normY = Math.max(0, Math.min(1, (frame.cursorY - pad) / (1 - pad * 2)));
      const nextTargetX = Math.max(4, Math.min(window.innerWidth - 4, normX * window.innerWidth));
      const nextTargetY = Math.max(4, Math.min(window.innerHeight - 4, normY * window.innerHeight));

      const gesture: HandGestureId = frame.gesture;
      const isPinching = gesture === 'pinch' || frame.hand1Pinching;

      // Freeze slightly at initial pinch to avoid drift when tapping small buttons, but move freely when dragging
      if (
        !isPinching ||
        rt.dragCanvasTarget ||
        rt.dragRangeTarget ||
        Math.hypot(nextTargetX - rt.targetX, nextTargetY - rt.targetY) > 14
      ) {
        rt.targetX = nextTargetX;
        rt.targetY = nextTargetY;
      }

      const sx = rt.displayX;
      const sy = rt.displayY;

      // 2. Minimal Gesture Execution
      let nextAction: MinimalActionState = 'move';
      let nextBackPct = 0;

      // Gesture A: Fist = Grab & Scroll Page smoothly
      if (gesture === 'fist_0' && !isPinching) {
        nextAction = 'scroll';
        rt.sliceStartMs = 0;
        rt.sliceTriggered = false;
        if (rt.dragCanvasTarget) {
          dispatchPointer(rt.dragCanvasTarget, 'pointerup', sx, sy, 0);
          rt.dragCanvasTarget = null;
        }
        rt.dragRangeTarget = null;
        rt.wasPinching = false;

        if (rt.prevFistY !== null) {
          const dy = (frame.cursorY - rt.prevFistY) * window.innerHeight * 2.4;
          if (Math.abs(dy) > 1.2) {
            const scrollTarget = findScrollableTarget(sx, sy);
            if (scrollTarget === window) {
              window.scrollBy({ top: -dy, behavior: 'auto' });
            } else {
              (scrollTarget as HTMLElement).scrollTop -= dy;
            }
          }
        }
        rt.prevFistY = frame.cursorY;
      } else {
        rt.prevFistY = null;

        // Gesture B: Pinch = Click UI OR Drag 3D Canvas / Range Slider
        if (isPinching) {
          nextAction = 'pinch';
          rt.sliceStartMs = 0;
          rt.sliceTriggered = false;

          if (!rt.wasPinching) {
            rt.wasPinching = true;
            const hit = document.elementFromPoint(sx, sy);
            if (hit instanceof HTMLCanvasElement) {
              rt.dragCanvasTarget = hit;
              dispatchPointer(hit, 'pointerdown', sx, sy, 1);
              dispatchPointer(hit, 'mousedown', sx, sy, 1);
            } else if (hit instanceof HTMLInputElement && hit.type === 'range') {
              rt.dragRangeTarget = hit;
            } else if (now - rt.lastClickAt > 240) {
              const clickable = findClickableElement(hit);
              if (clickable) {
                rt.lastClickAt = now;
                dispatchPointer(clickable, 'pointerdown', sx, sy, 1);
                dispatchPointer(clickable, 'mousedown', sx, sy, 1);
                dispatchPointer(clickable, 'pointerup', sx, sy, 0);
                dispatchPointer(clickable, 'mouseup', sx, sy, 0);
                clickable.click();
              }
            }
          } else {
            if (rt.dragCanvasTarget) {
              dispatchPointer(rt.dragCanvasTarget, 'pointermove', sx, sy, 1);
              dispatchPointer(rt.dragCanvasTarget, 'mousemove', sx, sy, 1);
            } else if (rt.dragRangeTarget) {
              const rect = rt.dragRangeTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (sx - rect.left) / Math.max(1, rect.width)));
              const min = parseFloat(rt.dragRangeTarget.min || '0');
              const max = parseFloat(rt.dragRangeTarget.max || '100');
              const step = parseFloat(rt.dragRangeTarget.step || '1');
              const rawVal = min + ratio * (max - min);
              const stepped = Math.round(rawVal / step) * step;
              const clamped = Math.max(min, Math.min(max, Number(stepped.toFixed(4))));
              const nativeSetter = Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype,
                'value'
              )?.set;
              if (nativeSetter) {
                nativeSetter.call(rt.dragRangeTarget, String(clamped));
                rt.dragRangeTarget.dispatchEvent(new Event('input', { bubbles: true }));
                rt.dragRangeTarget.dispatchEvent(new Event('change', { bubbles: true }));
              }
            }
          }
        } else {
          if (rt.wasPinching) {
            if (rt.dragCanvasTarget) {
              dispatchPointer(rt.dragCanvasTarget, 'pointerup', sx, sy, 0);
              dispatchPointer(rt.dragCanvasTarget, 'mouseup', sx, sy, 0);
              rt.dragCanvasTarget = null;
            }
            rt.dragRangeTarget = null;
            rt.wasPinching = false;
          }

          // Secret Gesture D: 3 fingers (Index + Middle + Ring, no thumb, no pinky) hold 820ms = Secret Snapshot
          const h1Tips = frame.tips.filter((tp) => tp.handIndex === 0);
          const isThreeFingerSalute =
            frame.handCount === 1 &&
            h1Tips.length >= 5 &&
            !h1Tips[0].extended &&
            h1Tips[1].extended &&
            h1Tips[2].extended &&
            h1Tips[3].extended &&
            !h1Tips[4].extended;

          if (gesture === 'slice_2') {
            rt.threeStartMs = 0;
            rt.threeTriggered = false;
            nextAction = 'back_hold';
            if (rt.sliceStartMs === 0) {
              rt.sliceStartMs = now;
              rt.sliceTriggered = false;
            }
            const elapsed = now - rt.sliceStartMs;
            const HOLD_MS = 420;
            nextBackPct = Math.min(1, elapsed / HOLD_MS);
            if (!rt.sliceTriggered && elapsed >= HOLD_MS) {
              rt.sliceTriggered = true;
              if (rt.canGoBack && rt.onGoBack) {
                rt.onGoBack();
              } else {
                window.history.back();
              }
            }
          } else if (isThreeFingerSalute) {
            rt.sliceStartMs = 0;
            rt.sliceTriggered = false;
            nextAction = 'snap_hold';
            if (rt.threeStartMs === 0) {
              rt.threeStartMs = now;
              rt.threeTriggered = false;
            }
            const elapsed = now - rt.threeStartMs;
            const HOLD_MS = 820;
            nextBackPct = Math.min(1, elapsed / HOLD_MS);
            if (!rt.threeTriggered && elapsed >= HOLD_MS) {
              rt.threeTriggered = true;
              try {
                // Capture largest visible simulation/3D canvas (skip tiny skeleton overlay), fallback to webcam video
                const allCanvases = Array.from(document.querySelectorAll('canvas')).filter((c) => {
                  if (c === canvasRef.current) return false;
                  const rect = c.getBoundingClientRect();
                  return rect.width >= 220 && rect.height >= 160;
                });
                let dataUrl = '';
                let label = 'Ảnh mô phỏng Synapse';
                if (allCanvases.length > 0) {
                  allCanvases.sort((a, b) => {
                    const ra = a.getBoundingClientRect();
                    const rb = b.getBoundingClientRect();
                    return rb.width * rb.height - ra.width * ra.height;
                  });
                  dataUrl = allCanvases[0].toDataURL('image/png');
                } else if (videoRef.current && videoRef.current.videoWidth > 0) {
                  const snapC = document.createElement('canvas');
                  snapC.width = videoRef.current.videoWidth;
                  snapC.height = videoRef.current.videoHeight;
                  const sctx = snapC.getContext('2d');
                  if (sctx) {
                    sctx.drawImage(videoRef.current, 0, 0);
                    dataUrl = snapC.toDataURL('image/png');
                    label = 'Ảnh chụp WebCam Hand Studio';
                  }
                }
                if (dataUrl) {
                  window.dispatchEvent(
                    new CustomEvent('synapse:secret-snapshot', { detail: { dataUrl, label } })
                  );
                }
              } catch {}
            }
          } else {
            nextAction = 'move';
            rt.sliceStartMs = 0;
            rt.sliceTriggered = false;
            rt.threeStartMs = 0;
            rt.threeTriggered = false;
          }
        }
      }

      if (nextAction !== rt.actionState) {
        rt.actionState = nextAction;
        setActionState(nextAction);
      }

      if (nextAction === 'back_hold' || nextAction === 'snap_hold') {
        if (now - rt.lastBackSyncAt > 40 || nextBackPct >= 1) {
          rt.lastBackSyncAt = now;
          rt.backPct = nextBackPct;
          setBackProgress(nextBackPct);
        }
      } else if (rt.backPct !== 0) {
        rt.backPct = 0;
        setBackProgress(0);
      }

      // Throttled hover readout (~9Hz, no layout thrash on every frame)
      if (now - rt.lastHoverScanAt > 110) {
        rt.lastHoverScanAt = now;
        let labelText = '';
        if (nextAction !== 'scroll') {
          const rawHover = document.elementFromPoint(sx, sy);
          const interactive = findClickableElement(rawHover);
          if (interactive && interactive !== document.body && interactive !== document.documentElement) {
            const text =
              interactive.getAttribute('aria-label') ||
              interactive.getAttribute('title') ||
              interactive.textContent?.trim() ||
              '';
            if (text && text.length <= 42) {
              labelText = text;
            }
          }
        }
        if (labelText !== rt.hoverLabel) {
          rt.hoverLabel = labelText;
          setHoverLabel(labelText);
        }
      }
    },
    [drawMinimalSkeleton]
  );

  // Dedicated 60fps direct-DOM cursor interpolator (zero React re-renders!)
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const tickCursor = () => {
      if (cancelled) return;
      const rt = runtimeRef.current;
      const preset = SENSITIVITY_CONFIG[rt.sensLevel];
      rt.displayX += (rt.targetX - rt.displayX) * preset.lerp;
      rt.displayY += (rt.targetY - rt.displayY) * preset.lerp;

      const el = cursorElRef.current;
      if (el) {
        el.style.transform = `translate3d(${rt.displayX}px, ${rt.displayY}px, 0)`;
      }
      cursorRafRef.current = requestAnimationFrame(tickCursor);
    };

    cursorRafRef.current = requestAnimationFrame(tickCursor);
    return () => {
      cancelled = true;
      if (cursorRafRef.current !== null) {
        cancelAnimationFrame(cursorRafRef.current);
        cursorRafRef.current = null;
      }
    };
  }, [isOpen]);

  // Persistent 24/24 camera & AI worker lifecycle (never restarts during gestures or tab switches)
  useEffect(() => {
    if (!isOpen) {
      stopCameraAndTracker();
      return;
    }

    let cancelled = false;
    let lastScanMs = 0;
    let adaptiveGapMs = 0;

    const scanHands = (nowMs: number) => {
      if (cancelled) return;
      if (document.hidden) {
        scanRafRef.current = null;
        return;
      }

      const v = videoRef.current;
      const tr = trackerRef.current;
      if (v && v.paused && v.srcObject) {
        void v.play().catch(() => {});
      }

      const baseIntervalMs = 1000 / 24;
      const effectiveInterval = Math.max(baseIntervalMs, adaptiveGapMs);

      if (v && tr && v.readyState >= 2 && nowMs - lastScanMs >= effectiveInterval) {
        lastScanMs = nowMs;
        const rt = runtimeRef.current;
        const preset = SENSITIVITY_CONFIG[rt.sensLevel];
        const isWorker = tr.isWorkerActive();
        const t0 = performance.now();

        const opts = {
          mirror: rt.mirror,
          smoothing: preset.smoothing,
          sensitivityX: preset.sensX,
          sensitivityY: preset.sensY,
          pinchSensitivity: 1.28,
          fingerExtendSensitivity: 1.05,
          deadzone: 0.002,
          stabilityFrames: 1,
          gestureHoldMs: 35,
          handMode: 'auto' as const,
          pointerSource: 'palm_center' as const,
          minimalControlMode: true,
          maxInputWidth: 320,
          maxInputHeight: 240
        };

        if (isWorker) {
          tr.enqueueVideoFrame(v, opts);
          const inferDur = tr.getLastInferDurationMs();
          adaptiveGapMs = inferDur > 22 ? Math.min(85, inferDur * 1.7) : 0;
        } else {
          const frame = tr.process(v, opts);
          const inferDur = performance.now() - t0;
          adaptiveGapMs = inferDur > 22 ? Math.min(85, inferDur * 1.7) : 0;
          handleTrackingFrame(frame);
        }
      }

      scanRafRef.current = requestAnimationFrame(scanHands);
    };

    const onVisibility = () => {
      if (!document.hidden && !cancelled && scanRafRef.current === null) {
        scanRafRef.current = requestAnimationFrame(scanHands);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const init = async () => {
      setStatus('starting');
      setErrorMsg('');

      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMsg(
          isEn
            ? 'Browser does not support webcam capture.'
            : 'Trình duyệt không hỗ trợ truy cập Webcam.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 480 },
            height: { ideal: 360 },
            facingMode: 'user',
            frameRate: { ideal: 30, max: 30 }
          },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const tracker = new HandGestureTracker();
        trackerRef.current = tracker;
        tracker.setOnFrameCallback((asyncFrame) => {
          if (!cancelled) {
            handleTrackingFrame(asyncFrame);
          }
        });

        const ok = await tracker.ensureInitialized();
        if (cancelled) return;
        if (!ok) {
          setStatus('error');
          setErrorMsg(
            isEn
              ? 'Could not load hand-tracking AI model.'
              : 'Không tải được mô hình AI nhận diện bàn tay.'
          );
          return;
        }

        setStatus('ready');
        scanRafRef.current = requestAnimationFrame(scanHands);
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        const msg = err instanceof Error ? err.message : '';
        setErrorMsg(
          msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('permission')
            ? isEn
              ? 'Webcam permission denied. Allow camera access and retry.'
              : 'Chưa cấp quyền Webcam. Hãy cho phép camera rồi thử lại.'
            : isEn
            ? 'Unable to start webcam. Check camera connection.'
            : 'Không mở được Webcam. Kiểm tra thiết bị camera rồi thử lại.'
        );
      }
    };

    void init();

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      stopCameraAndTracker();
    };
  }, [handleTrackingFrame, isEn, isOpen, restartTick, stopCameraAndTracker]);

  if (!isOpen || typeof document === 'undefined') return null;

  const statusText =
    actionState === 'pinch'
      ? isEn
        ? 'Pinch · Click / Drag'
        : 'Chụm ngón · Chạm / Kéo'
      : actionState === 'scroll'
      ? isEn
        ? 'Fist · Scroll Page'
        : 'Nắm tay · Cuộn trang'
      : actionState === 'back_hold'
      ? isEn
        ? 'Hold 2 fingers · Back'
        : 'Giữ 2 ngón · Quay lại'
      : actionState === 'snap_hold'
      ? isEn
        ? '3 Fingers · Capturing Snapshot...'
        : 'Giữ 3 ngón · Chụp ảnh bí mật...'
      : handDetected
      ? isEn
        ? 'Open Hand · Move Cursor'
        : 'Mở tay · Di chuyển'
      : isEn
      ? 'Show 1 hand (24/7 Active)'
      : 'Đưa 1 bàn tay vào (Chạy 24/24)';

  return createPortal(
    <>
      {/* Global 60fps Direct-DOM Floating Air Cursor */}
      {status === 'ready' && handDetected && (
        <div
          ref={cursorElRef}
          className="pointer-events-none fixed top-0 left-0 z-[9999] will-change-transform"
          style={{
            transform: `translate3d(${runtimeRef.current.displayX}px, ${runtimeRef.current.displayY}px, 0)`
          }}
        >
          <div className="-translate-x-1/2 -translate-y-1/2 relative flex items-center justify-center">
            {(actionState === 'back_hold' || actionState === 'snap_hold') && (
              <svg className="w-10 h-10 -rotate-90 absolute" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke={actionState === 'snap_hold' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(139, 92, 246, 0.25)'}
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke={actionState === 'snap_hold' ? '#10b981' : '#8b5cf6'}
                  strokeWidth="3"
                  strokeDasharray={94.2}
                  strokeDashoffset={94.2 * (1 - backProgress)}
                  strokeLinecap="round"
                />
              </svg>
            )}

            <div
              className={`rounded-full transition-transform duration-100 flex items-center justify-center ${
                actionState === 'pinch'
                  ? 'w-5 h-5 bg-emerald-500/35 border-2 border-emerald-400 scale-90 shadow-[0_0_12px_rgba(16,185,129,0.65)]'
                  : actionState === 'scroll'
                  ? 'w-7 h-7 bg-amber-500/25 border-2 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                  : actionState === 'back_hold'
                  ? 'w-6 h-6 bg-violet-500/25 border-2 border-violet-400'
                  : actionState === 'snap_hold'
                  ? 'w-6 h-6 bg-emerald-500/30 border-2 border-emerald-400'
                  : 'w-6 h-6 bg-sky-500/15 border-2 border-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.45)]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
            </div>

            {hoverLabel && actionState !== 'scroll' && (
              <div className="absolute top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-[10px] font-medium text-slate-100 whitespace-nowrap max-w-[180px] truncate shadow-lg">
                {hoverLabel}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compact PIP Webcam Hand Controller Card */}
      <div
        className={`fixed top-16 right-3 sm:right-5 z-[300] rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl shadow-2xl transition-[width] duration-200 ${
          minimized ? 'w-[228px]' : 'w-[252px]'
        }`}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 min-w-0">
            <Hand className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
              {isEn ? 'Hand Control' : 'Điều khiển Tay'}
            </span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setMirror((m) => !m)}
              className={`p-1 rounded transition-colors cursor-pointer ${
                mirror
                  ? 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
              title={isEn ? 'Mirror Camera' : 'Lật gương Camera'}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMinimized((m) => !m)}
              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              title={minimized ? (isEn ? 'Expand' : 'Mở rộng') : isEn ? 'Minimize (Keep 24/7)' : 'Thu gọn (Vẫn chạy 24/24)'}
            >
              {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"
              title={isEn ? 'Turn Off Hand Control' : 'Tắt Điều khiển Tay'}
              aria-label={isEn ? 'Close' : 'Đóng'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Camera Stage (kept actively rendering off-screen even when minimized so tracking runs 24/24) */}
        <div
          className={
            minimized
              ? 'pointer-events-none opacity-0 fixed -left-[9999px] top-0 w-40 h-32'
              : 'p-2.5 space-y-2'
          }
        >
          <div className="relative w-full h-[142px] rounded-lg overflow-hidden bg-slate-900 border border-slate-800">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${mirror ? '-scale-x-100' : ''}`}
            />
            <canvas
              ref={canvasRef}
              width={240}
              height={160}
              className="pointer-events-none absolute inset-0 w-full h-full"
            />

            {status === 'starting' && (
              <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center gap-1.5 text-[11px] text-slate-300 px-3 text-center">
                <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                <span>{isEn ? 'Starting webcam & AI...' : 'Đang bật Webcam & AI...'}</span>
              </div>
            )}

            {status === 'error' && (
              <div className="absolute inset-0 bg-slate-950/92 flex flex-col items-center justify-center gap-2 text-[11px] text-slate-300 px-3 text-center">
                <Camera className="w-4 h-4 text-rose-400" />
                <span className="leading-snug">{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setRestartTick((t) => t + 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{isEn ? 'Retry' : 'Thử lại'}</span>
                </button>
              </div>
            )}
          </div>

          {/* 1-Line Live State */}
          <div className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate px-0.5">
            {status === 'ready' ? statusText : isEn ? 'Preparing...' : 'Đang chuẩn bị...'}
          </div>

          {/* Sensitivity Quick Selector */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
            <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {isEn ? 'Speed' : 'Độ nhạy'}
            </span>
            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-0.5">
              {(
                [
                  { id: 'normal', label: isEn ? 'Std' : 'Vừa' },
                  { id: 'high', label: isEn ? 'High' : 'Cao' },
                  { id: 'turbo', label: isEn ? 'Fast' : 'Rất nhạy' }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSensLevel(opt.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    sensLevel === opt.id
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Minimal 4-Gesture Guide */}
          <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-800 text-[10.5px] text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-1.5">
              <span>🖐️</span>
              <span>{isEn ? 'Open: Move' : 'Xòe: Di chuyển'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>🤏</span>
              <span>{isEn ? 'Pinch: Click/Drag' : 'Chụm: Click/Kéo'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>✊</span>
              <span>{isEn ? 'Fist: Scroll' : 'Nắm: Cuộn trang'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>✌️</span>
              <span>{isEn ? '2 Fingers: Back' : '2 ngón: Quay lại'}</span>
            </div>
          </div>
        </div>

        {/* Minimized 1-line compact state (still tracking 24/24) */}
        {minimized && (
          <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate">
            {status === 'ready' ? statusText : isEn ? 'Running 24/7...' : 'Đang chạy 24/24...'}
          </div>
        )}
      </div>
    </>,
    document.body
  );
};
