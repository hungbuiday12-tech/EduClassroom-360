import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  FlaskConical,
  GripVertical,
  Home,
  LineChart,
  Minus,
  PinOff,
  Plus,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useDraggableWidget } from '../../hooks/useDraggableWidget';
import {
  MINI_FORUM_OPEN_EVENT,
  MINI_FORUM_STATE_EVENT,
  MINI_PERIODIC_OPEN_EVENT,
  MINI_PERIODIC_STATE_EVENT,
  MINI_SUBJECT_TOOL_OPEN_EVENT,
  MINI_SUBJECT_TOOL_STATE_EVENT,
  MINI_SUBJECT_TOOL_STATE_STORAGE_KEY,
  MINI_UTILITIES_OPEN_EVENT,
  MINI_UTILITIES_STATE_EVENT,
  MiniWidgetDisplayState,
  readStoredMiniForumState,
  readStoredMiniPeriodicState,
  readStoredMiniSubjectToolState,
  readStoredMiniUtilitiesState
} from '../../lib/miniWidgetEvents';
import {
  BalancedSpecies,
  CHEM_EQUATION_PRESETS,
  balanceChemicalEquation
} from '../../lib/chemEquationBalancer';
import {
  MathAngleMode,
  analyzeVisibleFeatures,
  compileMathExpression
} from '../../lib/mathExpressionGrapher';
import { formatNumericReadout } from '../../lib/stemCalculatorEngine';

export type SubjectMiniZone = 'chemistry' | 'math' | null;

interface FloatingSubjectMiniToolProps {
  activeZone: SubjectMiniZone;
  hidden?: boolean;
}

interface GraphCurveSlot {
  id: string;
  expr: string;
  color: string;
  visible: boolean;
}

const CURVE_COLORS = ['#38bdf8', '#fb7185', '#34d399'] as const;

const MATH_GRAPH_PRESETS: { id: string; label: string; exprs: string[] }[] = [
  { id: 'parabola', label: 'x² − 4x + 3', exprs: ['x^2 - 4x + 3', 'x - 1'] },
  { id: 'cubic', label: 'x³ − 3x', exprs: ['x^3 - 3x'] },
  { id: 'trig', label: 'sin(x) & cos(x)', exprs: ['sin(x)', 'cos(x)'] },
  { id: 'exp', label: '2ˣ & ln(x)', exprs: ['2^x', 'ln(x)'] },
  { id: 'rational', label: '(x+1)/(x−1)', exprs: ['(x+1)/(x-1)'] }
];

function getSubjectToolBubblePosClass(
  forumState: MiniWidgetDisplayState,
  periodicState: MiniWidgetDisplayState,
  utilitiesState: MiniWidgetDisplayState
): string {
  if (utilitiesState === 'open') {
    const extraBubbles =
      (forumState === 'minimized' ? 1 : 0) + (periodicState === 'minimized' ? 1 : 0);
    if (extraBubbles >= 2) {
      return 'bottom-[calc(min(572px,calc(100dvh-160px))+238px)] right-3 sm:right-4 lg:bottom-[calc(min(572px,calc(100dvh-160px))+176px)] lg:right-5';
    }
    if (extraBubbles === 1) {
      return 'bottom-[calc(min(572px,calc(100dvh-160px))+190px)] right-3 sm:right-4 lg:bottom-[calc(min(572px,calc(100dvh-160px))+128px)] lg:right-5';
    }
    return 'bottom-[calc(min(572px,calc(100dvh-160px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(572px,calc(100dvh-160px))+80px)] lg:right-5';
  }
  if (periodicState === 'open') {
    const extraBubbles =
      (forumState === 'minimized' ? 1 : 0) + (utilitiesState === 'minimized' ? 1 : 0);
    if (extraBubbles >= 2) {
      return 'bottom-[calc(min(556px,calc(100dvh-165px))+238px)] right-3 sm:right-4 lg:bottom-[calc(min(556px,calc(100dvh-165px))+176px)] lg:right-5';
    }
    if (extraBubbles === 1) {
      return 'bottom-[calc(min(556px,calc(100dvh-165px))+190px)] right-3 sm:right-4 lg:bottom-[calc(min(556px,calc(100dvh-165px))+128px)] lg:right-5';
    }
    return 'bottom-[calc(min(556px,calc(100dvh-165px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(556px,calc(100dvh-165px))+80px)] lg:right-5';
  }
  if (forumState === 'open') {
    const extraBubbles =
      (periodicState === 'minimized' ? 1 : 0) + (utilitiesState === 'minimized' ? 1 : 0);
    if (extraBubbles >= 2) {
      return 'bottom-[calc(min(450px,calc(100dvh-205px))+238px)] right-3 sm:right-4 lg:bottom-[calc(min(450px,calc(100dvh-205px))+176px)] lg:right-5';
    }
    if (extraBubbles === 1) {
      return 'bottom-[calc(min(450px,calc(100dvh-205px))+190px)] right-3 sm:right-4 lg:bottom-[calc(min(450px,calc(100dvh-205px))+128px)] lg:right-5';
    }
    return 'bottom-[calc(min(450px,calc(100dvh-205px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(450px,calc(100dvh-205px))+80px)] lg:right-5';
  }

  const belowCount =
    (forumState === 'minimized' ? 1 : 0) +
    (periodicState === 'minimized' ? 1 : 0) +
    (utilitiesState === 'minimized' ? 1 : 0);

  if (belowCount >= 3) {
    return 'bottom-[278px] right-3 sm:right-4 lg:bottom-[216px] lg:right-5';
  }
  if (belowCount === 2) {
    return 'bottom-[230px] right-3 sm:right-4 lg:bottom-[168px] lg:right-5';
  }
  if (belowCount === 1) {
    return 'bottom-[182px] right-3 sm:right-4 lg:bottom-[120px] lg:right-5';
  }
  return 'bottom-[134px] right-3 sm:right-4 lg:bottom-[72px] lg:right-5';
}

function niceTickStep(span: number): number {
  const rough = span / 6;
  if (!(rough > 0)) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / pow;
  if (norm < 1.5) return pow;
  if (norm < 3.5) return 2 * pow;
  if (norm < 7.5) return 5 * pow;
  return 10 * pow;
}

export const FloatingSubjectMiniTool: React.FC<FloatingSubjectMiniToolProps> = ({
  activeZone,
  hidden = false
}) => {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [displayState, setDisplayState] = useState<MiniWidgetDisplayState>(
    readStoredMiniSubjectToolState
  );
  const [forumState, setForumState] = useState<MiniWidgetDisplayState>(readStoredMiniForumState);
  const [periodicState, setPeriodicState] = useState<MiniWidgetDisplayState>('closed');
  const [utilitiesState, setUtilitiesState] = useState<MiniWidgetDisplayState>(
    readStoredMiniUtilitiesState
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const {
    containerRef,
    position,
    isDragging,
    isCustomPositioned,
    handleDragStart,
    resetPosition
  } = useDraggableWidget({ storageKey: 'synapse_widget_pos_subject_tool_v1' });

  // Track dark mode reactively for the canvas grapher
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const obs = new MutationObserver(() => {
      setIsDarkTheme(document.documentElement.classList.contains('dark'));
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  // Broadcast effective visibility so sibling widgets never leave phantom space outside Hóa/Toán
  const isVisibleZone = activeZone !== null && !hidden;

  useEffect(() => {
    const effective: MiniWidgetDisplayState = isVisibleZone ? displayState : 'closed';
    window.dispatchEvent(
      new CustomEvent(MINI_SUBJECT_TOOL_STATE_EVENT, { detail: { state: effective } })
    );
  }, [isVisibleZone, displayState]);

  const updateDisplayState = useCallback(
    (next: MiniWidgetDisplayState) => {
      setDisplayState(next);
      try {
        localStorage.setItem(MINI_SUBJECT_TOOL_STATE_STORAGE_KEY, next);
      } catch {}
      const effective: MiniWidgetDisplayState = isVisibleZone ? next : 'closed';
      window.dispatchEvent(
        new CustomEvent(MINI_SUBJECT_TOOL_STATE_EVENT, { detail: { state: effective } })
      );
      if (next === 'open' && isVisibleZone) {
        window.dispatchEvent(
          new CustomEvent(MINI_FORUM_OPEN_EVENT, { detail: { state: 'minimized', onlyIfOpen: true } })
        );
        window.dispatchEvent(
          new CustomEvent(MINI_PERIODIC_OPEN_EVENT, {
            detail: { state: 'minimized', onlyIfOpen: true }
          })
        );
        window.dispatchEvent(
          new CustomEvent(MINI_UTILITIES_OPEN_EVENT, {
            detail: { state: 'minimized', onlyIfOpen: true }
          })
        );
      }
    },
    [isVisibleZone]
  );

  // Sync sibling states
  useEffect(() => {
    const onForum = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setForumState(next);
    };
    const onPeriodic = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setPeriodicState(next);
    };
    const onUtilities = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setUtilitiesState(next);
    };
    window.addEventListener(MINI_FORUM_STATE_EVENT, onForum);
    window.addEventListener(MINI_PERIODIC_STATE_EVENT, onPeriodic);
    window.addEventListener(MINI_UTILITIES_STATE_EVENT, onUtilities);
    return () => {
      window.removeEventListener(MINI_FORUM_STATE_EVENT, onForum);
      window.removeEventListener(MINI_PERIODIC_STATE_EVENT, onPeriodic);
      window.removeEventListener(MINI_UTILITIES_STATE_EVENT, onUtilities);
    };
  }, []);

  // Listen for external open/minimize/close events
  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ state?: MiniWidgetDisplayState; onlyIfOpen?: boolean }>)
        ?.detail;
      const next: MiniWidgetDisplayState =
        detail?.state === 'minimized' || detail?.state === 'closed' || detail?.state === 'open'
          ? detail.state
          : 'open';

      if (detail?.onlyIfOpen) {
        setDisplayState((prev) => {
          if (prev !== 'open') return prev;
          try {
            localStorage.setItem(MINI_SUBJECT_TOOL_STATE_STORAGE_KEY, next);
          } catch {}
          window.dispatchEvent(
            new CustomEvent(MINI_SUBJECT_TOOL_STATE_EVENT, {
              detail: { state: isVisibleZone ? next : 'closed' }
            })
          );
          return next;
        });
        return;
      }
      updateDisplayState(next);
    };

    window.addEventListener(MINI_SUBJECT_TOOL_OPEN_EVENT, handleOpenEvent);
    return () => window.removeEventListener(MINI_SUBJECT_TOOL_OPEN_EVENT, handleOpenEvent);
  }, [isVisibleZone, updateDisplayState]);

  const copyText = useCallback((text: string, id: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 1500);
  }, []);

  // ================= CHEMISTRY BALANCER & STOICHIOMETRY STATE =================
  const [chemInput, setChemInput] = useState<string>('Al + HNO3 -> Al(NO3)3 + NO + H2O');
  const [anchorIndex, setAnchorIndex] = useState<number>(0);
  const [anchorMode, setAnchorMode] = useState<'mol' | 'mass' | 'gas'>('mol');
  const [anchorValueStr, setAnchorValueStr] = useState<string>('0.2');

  const balancedResult = useMemo(() => balanceChemicalEquation(chemInput), [chemInput]);

  const allBalancedSpecies: BalancedSpecies[] = useMemo(
    () => (balancedResult.ok ? [...balancedResult.reactants, ...balancedResult.products] : []),
    [balancedResult]
  );

  useEffect(() => {
    if (anchorIndex >= allBalancedSpecies.length) {
      setAnchorIndex(0);
    }
  }, [allBalancedSpecies.length, anchorIndex]);

  const stoichRows = useMemo(() => {
    if (allBalancedSpecies.length === 0) return [];
    const safeIdx = Math.min(anchorIndex, allBalancedSpecies.length - 1);
    const anchor = allBalancedSpecies[safeIdx];
    const rawVal = Number(anchorValueStr.replace(',', '.'));
    if (!Number.isFinite(rawVal) || rawVal < 0) {
      return allBalancedSpecies.map((sp) => ({
        ...sp,
        mol: null as number | null,
        mass: null as number | null,
        gasVol: null as number | null
      }));
    }

    let anchorMol = rawVal;
    if (anchorMode === 'mass') {
      anchorMol = anchor.molarMass > 0 ? rawVal / anchor.molarMass : 0;
    } else if (anchorMode === 'gas') {
      anchorMol = rawVal / 24.79;
    }

    const extent = anchor.coefficient > 0 ? anchorMol / anchor.coefficient : 0;
    return allBalancedSpecies.map((sp) => {
      const mol = extent * sp.coefficient;
      const mass = mol * sp.molarMass;
      const gasVol = mol * 24.79;
      return { ...sp, mol, mass, gasVol };
    });
  }, [allBalancedSpecies, anchorIndex, anchorMode, anchorValueStr]);

  // ================= MATH QUICK GRAPHER STATE =================
  const [curves, setCurves] = useState<GraphCurveSlot[]>([
    { id: 'c1', expr: 'x^2 - 4x + 3', color: CURVE_COLORS[0], visible: true },
    { id: 'c2', expr: 'x - 1', color: CURVE_COLORS[1], visible: true }
  ]);
  const [graphAngleMode, setGraphAngleMode] = useState<MathAngleMode>('RAD');
  const [viewCenter, setViewCenter] = useState<{ cx: number; cy: number }>({ cx: 1.5, cy: 0.5 });
  const [pxPerUnit, setPxPerUnit] = useState<number>(36);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const panStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startCx: number;
    startCy: number;
  } | null>(null);

  const compiledCurves = useMemo(
    () =>
      curves.map((slot) => ({
        ...slot,
        compiled: compileMathExpression(slot.expr, graphAngleMode)
      })),
    [curves, graphAngleMode]
  );

  // Visible features on primary visible curve
  const primaryFeatures = useMemo(() => {
    const primary = compiledCurves.find((c) => c.visible && c.compiled.ok);
    if (!primary) return [];
    const halfWidthUnits = 200 / Math.max(8, pxPerUnit);
    return analyzeVisibleFeatures(
      primary.compiled.evaluate,
      viewCenter.cx - halfWidthUnits,
      viewCenter.cx + halfWidthUnits
    );
  }, [compiledCurves, viewCenter.cx, pxPerUnit]);

  // Render interactive 2D graph on canvas
  useEffect(() => {
    if (!isVisibleZone || displayState !== 'open' || activeZone !== 'math') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(240, Math.round(rect.width || 400));
    const cssH = Math.max(180, Math.round(rect.height || 240));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = isDarkTheme ? '#090f1d' : '#f8fafc';
    ctx.fillRect(0, 0, cssW, cssH);

    const toScreenX = (mx: number) => cssW * 0.5 + (mx - viewCenter.cx) * pxPerUnit;
    const toScreenY = (my: number) => cssH * 0.5 - (my - viewCenter.cy) * pxPerUnit;

    const xMin = viewCenter.cx - cssW / (2 * pxPerUnit);
    const xMax = viewCenter.cx + cssW / (2 * pxPerUnit);
    const yMin = viewCenter.cy - cssH / (2 * pxPerUnit);
    const yMax = viewCenter.cy + cssH / (2 * pxPerUnit);

    const step = niceTickStep(xMax - xMin);

    // Grid lines
    ctx.lineWidth = 1;
    ctx.strokeStyle = isDarkTheme ? 'rgba(148, 163, 184, 0.12)' : 'rgba(100, 116, 139, 0.15)';
    ctx.beginPath();
    const firstTickX = Math.floor(xMin / step) * step;
    for (let tx = firstTickX; tx <= xMax + step * 0.5; tx += step) {
      const sx = Math.round(toScreenX(tx)) + 0.5;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, cssH);
    }
    const firstTickY = Math.floor(yMin / step) * step;
    for (let ty = firstTickY; ty <= yMax + step * 0.5; ty += step) {
      const sy = Math.round(toScreenY(ty)) + 0.5;
      ctx.moveTo(0, sy);
      ctx.lineTo(cssW, sy);
    }
    ctx.stroke();

    // Axes
    const originX = toScreenX(0);
    const originY = toScreenY(0);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = isDarkTheme ? 'rgba(203, 213, 225, 0.45)' : 'rgba(51, 65, 85, 0.55)';
    ctx.beginPath();
    if (originX >= 0 && originX <= cssW) {
      ctx.moveTo(originX, 0);
      ctx.lineTo(originX, cssH);
    }
    if (originY >= 0 && originY <= cssH) {
      ctx.moveTo(0, originY);
      ctx.lineTo(cssW, originY);
    }
    ctx.stroke();

    // Tick Labels
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = isDarkTheme ? 'rgba(148, 163, 184, 0.85)' : 'rgba(71, 85, 105, 0.85)';
    const labelYPos = Math.min(cssH - 12, Math.max(12, originY + 12));
    for (let tx = firstTickX; tx <= xMax + step * 0.5; tx += step) {
      if (Math.abs(tx) < step * 0.01) continue;
      const sx = toScreenX(tx);
      if (sx < 14 || sx > cssW - 18) continue;
      ctx.fillText(formatNumericReadout(Number(tx.toFixed(4))), sx + 2, labelYPos);
    }
    const labelXPos = Math.min(cssW - 26, Math.max(4, originX + 5));
    for (let ty = firstTickY; ty <= yMax + step * 0.5; ty += step) {
      if (Math.abs(ty) < step * 0.01) continue;
      const sy = toScreenY(ty);
      if (sy < 12 || sy > cssH - 8) continue;
      ctx.fillText(formatNumericReadout(Number(ty.toFixed(4))), labelXPos, sy - 3);
    }

    // Plot curves
    for (const slot of compiledCurves) {
      if (!slot.visible || !slot.compiled.ok) continue;
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = slot.color;
      ctx.beginPath();
      let started = false;
      let prevSy: number | null = null;
      const samples = cssW * 1.5;
      for (let i = 0; i <= samples; i += 1) {
        const sx = (i / samples) * cssW;
        const mx = viewCenter.cx + (sx - cssW * 0.5) / pxPerUnit;
        const my = slot.compiled.evaluate(mx);
        if (!Number.isFinite(my)) {
          started = false;
          prevSy = null;
          continue;
        }
        const sy = toScreenY(my);
        // Guard against vertical asymptote jumps
        if (prevSy !== null && Math.abs(sy - prevSy) > cssH * 0.85) {
          started = false;
        }
        if (sy < -cssH * 2 || sy > cssH * 3) {
          started = false;
          prevSy = null;
          continue;
        }
        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
        prevSy = sy;
      }
      ctx.stroke();
    }

    // Highlight roots & extrema points of primary curve
    for (const feat of primaryFeatures) {
      const sx = toScreenX(feat.x);
      const sy = toScreenY(feat.y);
      if (sx < 0 || sx > cssW || sy < 0 || sy > cssH) continue;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = feat.kind === 'root' ? '#fbbf24' : '#a78bfa';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = isDarkTheme ? '#090f1d' : '#ffffff';
      ctx.stroke();
    }

    // Hover crosshair
    if (hoverPoint) {
      const sx = toScreenX(hoverPoint.x);
      const sy = toScreenY(hoverPoint.y);
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = isDarkTheme ? 'rgba(248, 250, 252, 0.35)' : 'rgba(15, 23, 42, 0.3)';
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, cssH);
      ctx.moveTo(0, sy);
      ctx.lineTo(cssW, sy);
      ctx.stroke();
      ctx.setLineDash([]);

      if (sy >= 0 && sy <= cssH) {
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
      }
    }

    ctx.restore();
  }, [
    activeZone,
    compiledCurves,
    displayState,
    hoverPoint,
    isDarkTheme,
    isVisibleZone,
    primaryFeatures,
    pxPerUnit,
    viewCenter.cx,
    viewCenter.cy
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isVisibleZone || displayState !== 'open' || activeZone !== 'math') return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      setPxPerUnit((p) => Math.max(8, Math.min(240, p * factor)));
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [activeZone, displayState, isVisibleZone]);

  if (!isVisibleZone || displayState === 'closed') return null;

  const isChem = activeZone === 'chemistry';

  // MINIMIZED: Stacked floating bubble visible ONLY in Khu Hóa or Khu Toán
  if (displayState === 'minimized') {
    const bubblePosClass = getSubjectToolBubblePosClass(forumState, periodicState, utilitiesState);

    return (
      <div className={`fixed z-[86] ${bubblePosClass} flex items-center gap-1.5 select-none`}>
        <button
          type="button"
          onClick={() => updateDisplayState('closed')}
          title={
            isChem
              ? isEn ? 'Turn off Equation Balancer' : 'Tắt Cân bằng PTHH nhanh'
              : isEn ? 'Turn off Quick Grapher' : 'Tắt Đồ thị Hàm số nhanh'
          }
          aria-label={isChem ? 'Tắt Cân bằng PTHH' : 'Tắt Đồ thị nhanh'}
          className="w-7 h-7 rounded-full bg-slate-900/90 hover:bg-rose-600 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          data-no-lift="true"
          onClick={() => updateDisplayState('open')}
          title={
            isChem
              ? isEn
                ? 'Open Chemical Equation Balancer & Stoichiometry'
                : 'Mở Cân bằng PTHH & Tính Mol nhanh'
              : isEn
              ? 'Open Quick Function Grapher'
              : 'Mở Vẽ Đồ thị Hàm số nhanh'
          }
          className={`flex items-center gap-2 pl-3 pr-3.5 py-2.5 rounded-full text-white border shadow-lg text-xs font-extrabold cursor-pointer transition-all whitespace-nowrap hover:brightness-110 ${
            isChem
              ? 'bg-gradient-to-r from-teal-600 via-emerald-600 to-cyan-600 border-emerald-300/60 shadow-[0_14px_34px_-8px_rgba(16,185,129,0.55)]'
              : 'bg-gradient-to-r from-blue-600 via-sky-600 to-indigo-600 border-sky-300/60 shadow-[0_14px_34px_-8px_rgba(37,99,235,0.55)]'
          }`}
        >
          {isChem ? (
            <FlaskConical className="w-4 h-4 shrink-0" />
          ) : (
            <LineChart className="w-4 h-4 shrink-0" />
          )}
          <span className="hidden sm:inline">
            {isChem
              ? isEn ? 'Eq. Balancer' : 'Cân bằng PTHH'
              : isEn ? 'Quick Graph' : 'Đồ thị f(x)'}
          </span>
          <span className="px-1.5 py-0.5 rounded-full bg-slate-950/30 text-[10px] font-mono font-bold">
            {isChem ? '→' : 'y(x)'}
          </span>
        </button>
      </div>
    );
  }

  // OPEN: Subject-scoped Floating Mini Drawer
  return (
    <aside
      ref={containerRef}
      style={position ? { left: `${position.x}px`, top: `${position.y}px` } : undefined}
      aria-label={
        isChem
          ? isEn ? 'Chemical Equation Balancer' : 'Cân bằng PTHH & Tính Mol'
          : isEn ? 'Quick Function Grapher' : 'Vẽ Đồ thị Hàm số Nhanh'
      }
      className={`fixed z-[88] ${
        position
          ? ''
          : 'bottom-[134px] right-3 sm:right-4 lg:bottom-[72px] lg:right-5'
      } w-[min(480px,calc(100vw-24px))] h-[min(572px,calc(100dvh-160px))] rounded-2xl bg-white/97 dark:bg-slate-950/97 backdrop-blur-xl border ${
        isChem
          ? 'border-emerald-500/45 dark:border-teal-400/40'
          : 'border-sky-500/45 dark:border-sky-400/40'
      } shadow-[0_24px_64px_-14px_rgba(15,23,42,0.65)] flex flex-col overflow-hidden`}
    >
      {/* Draggable Header */}
      <div
        onPointerDown={handleDragStart}
        className={`px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 text-white flex items-center justify-between gap-2 shrink-0 select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        title={isEn ? 'Drag to reposition anywhere' : 'Kéo để di chuyển vị trí bất kỳ'}
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <div
            className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
              isChem
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                : 'bg-sky-500/20 border-sky-400/40 text-sky-300'
            }`}
          >
            {isChem ? <FlaskConical className="w-3.5 h-3.5" /> : <LineChart className="w-3.5 h-3.5" />}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold leading-tight truncate text-slate-100">
              {isChem
                ? isEn ? 'Chem Equation Balancer & Mol' : 'Cân bằng PTHH & Tính Mol'
                : isEn ? 'Quick Function Grapher' : 'Vẽ Đồ thị Hàm số Nhanh'}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {isChem
                ? isEn ? 'Chemistry Zone Tool' : 'Tiện ích chuyên Khu Hóa học'
                : isEn ? 'Mathematics Zone Tool' : 'Tiện ích chuyên Khu Toán học'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0" onPointerDown={(e) => e.stopPropagation()}>
          {isCustomPositioned && (
            <button
              type="button"
              onClick={resetPosition}
              title={isEn ? 'Reset corner dock' : 'Ghim lại góc mặc định'}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white cursor-pointer"
            >
              <PinOff className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => updateDisplayState('minimized')}
            title={isEn ? 'Minimize to bubble' : 'Ẩn thành bong bóng'}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateDisplayState('closed')}
            title={isEn ? 'Close tool' : 'Tắt công cụ'}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500 text-slate-200 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* BODY */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ==================== CHEMISTRY: EQUATION BALANCER & STOICH ==================== */}
        {isChem && (
          <>
            {/* Quick Equation Presets */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {CHEM_EQUATION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setChemInput(preset.equation)}
                  className={`px-2 py-1 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer transition-colors ${
                    chemInput.trim() === preset.equation
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  {isEn ? preset.labelEn : preset.labelVi}
                </button>
              ))}
            </div>

            {/* Equation Input */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {isEn
                  ? 'Enter unbalanced reaction (use -> or =)'
                  : 'Nhập sơ đồ phản ứng (dùng -> hoặc =)'}
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={chemInput}
                  onChange={(e) => setChemInput(e.target.value)}
                  placeholder="Fe + HCl -> FeCl2 + H2"
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
                {chemInput && (
                  <button
                    type="button"
                    onClick={() => setChemInput('')}
                    className="px-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 cursor-pointer"
                    title={isEn ? 'Clear' : 'Xóa'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Balanced Result Card */}
            {balancedResult.ok ? (
              <div className="rounded-xl bg-emerald-500/10 dark:bg-emerald-950/35 border border-emerald-500/35 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    {isEn ? 'Balanced Equation' : 'Phương trình đã cân bằng'}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(balancedResult.formattedEquation, 'chem-eq')}
                    className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === 'chem-eq' ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>{isEn ? 'Copied' : 'Đã chép'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>{isEn ? 'Copy' : 'Chép PTHH'}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-white leading-relaxed flex flex-wrap items-center gap-1">
                  {balancedResult.reactants.map((sp, i) => (
                    <React.Fragment key={`r-${i}-${sp.rawFormula}`}>
                      {i > 0 && <span className="text-slate-400 mx-0.5">+</span>}
                      <span>
                        {sp.coefficient > 1 && (
                          <span className="text-emerald-600 dark:text-emerald-300 mr-0.5 tabular-nums">
                            {sp.coefficient}
                          </span>
                        )}
                        <span>{sp.displayFormula}</span>
                      </span>
                    </React.Fragment>
                  ))}
                  <span className="text-emerald-500 mx-1">→</span>
                  {balancedResult.products.map((sp, i) => (
                    <React.Fragment key={`p-${i}-${sp.rawFormula}`}>
                      {i > 0 && <span className="text-slate-400 mx-0.5">+</span>}
                      <span>
                        {sp.coefficient > 1 && (
                          <span className="text-emerald-600 dark:text-emerald-300 mr-0.5 tabular-nums">
                            {sp.coefficient}
                          </span>
                        )}
                        <span>{sp.displayFormula}</span>
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                {isEn ? balancedResult.errorEn : balancedResult.errorVi}
              </div>
            )}

            {/* Stoichiometry Calculator Table */}
            {balancedResult.ok && allBalancedSpecies.length > 0 && (
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isEn
                    ? 'Stoichiometry Calculator (Click any row to set known substance)'
                    : 'Tính nhanh theo phương trình (Bấm dòng chất đã biết số liệu)'}
                </div>

                {/* Anchor Controls */}
                <div className="grid grid-cols-12 gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="col-span-4">
                    <select
                      value={Math.min(anchorIndex, allBalancedSpecies.length - 1)}
                      onChange={(e) => setAnchorIndex(Number(e.target.value))}
                      className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-white"
                    >
                      {allBalancedSpecies.map((sp, idx) => (
                        <option key={`${sp.side}-${idx}`} value={idx}>
                          {sp.displayFormula}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-4">
                    <select
                      value={anchorMode}
                      onChange={(e) => setAnchorMode(e.target.value as 'mol' | 'mass' | 'gas')}
                      className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
                    >
                      <option value="mol">n (mol)</option>
                      <option value="mass">m (gam)</option>
                      <option value="gas">V ĐKC (L)</option>
                    </select>
                  </div>
                  <div className="col-span-4">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={anchorValueStr}
                      onChange={(e) => setAnchorValueStr(e.target.value)}
                      placeholder="0.2"
                      className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-emerald-500/50 font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Result Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full border-collapse text-[11px] font-mono tabular-nums">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] text-slate-500">
                        <th className="py-1.5 px-2 text-left font-bold">{isEn ? 'Species' : 'Chất'}</th>
                        <th className="py-1.5 px-1.5 text-right font-bold">HS</th>
                        <th className="py-1.5 px-1.5 text-right font-bold">M</th>
                        <th className="py-1.5 px-1.5 text-right font-bold">n (mol)</th>
                        <th className="py-1.5 px-1.5 text-right font-bold">m (g)</th>
                        <th className="py-1.5 px-2 text-right font-bold">V_đkc (L)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stoichRows.map((row, idx) => {
                        const isAnchor = idx === anchorIndex;
                        return (
                          <tr
                            key={`${row.side}-${idx}`}
                            onClick={() => setAnchorIndex(idx)}
                            className={`border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 cursor-pointer transition-colors ${
                              isAnchor
                                ? 'bg-emerald-500/12 dark:bg-emerald-950/40'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-900/70'
                            }`}
                          >
                            <td className="py-1.5 px-2 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                              <span
                                className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${
                                  row.side === 'reactant' ? 'bg-sky-500' : 'bg-emerald-500'
                                }`}
                              />
                              {row.displayFormula}
                            </td>
                            <td className="py-1.5 px-1.5 text-right text-slate-500">
                              {row.coefficient}
                            </td>
                            <td className="py-1.5 px-1.5 text-right text-slate-600 dark:text-slate-300">
                              {row.molarMass > 0 ? row.molarMass.toFixed(2) : '—'}
                            </td>
                            <td className="py-1.5 px-1.5 text-right font-bold text-emerald-700 dark:text-emerald-300">
                              {row.mol !== null ? Number(row.mol.toPrecision(4)) : '—'}
                            </td>
                            <td className="py-1.5 px-1.5 text-right text-slate-900 dark:text-slate-100">
                              {row.mass !== null && row.molarMass > 0
                                ? Number(row.mass.toPrecision(4))
                                : '—'}
                            </td>
                            <td className="py-1.5 px-2 text-right text-slate-500 dark:text-slate-400">
                              {row.gasVol !== null ? Number(row.gasVol.toPrecision(4)) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* ==================== MATH: QUICK FUNCTION GRAPHER ==================== */}
        {!isChem && (
          <>
            {/* Quick Presets */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {MATH_GRAPH_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setCurves(
                      preset.exprs.map((ex, idx) => ({
                        id: `p-${idx}-${Date.now()}`,
                        expr: ex,
                        color: CURVE_COLORS[idx % CURVE_COLORS.length],
                        visible: true
                      }))
                    );
                    setViewCenter({ cx: 0, cy: 0 });
                    setPxPerUnit(36);
                  }}
                  className="px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-400 font-mono text-[10.5px] font-bold text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Function Slots (up to 3 curves) */}
            <div className="space-y-1.5">
              {compiledCurves.map((slot, idx) => (
                <div key={slot.id} className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      style={{ backgroundColor: slot.color }}
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                    />
                    <span className="font-mono text-[11px] font-bold text-slate-500 shrink-0">
                      y{idx + 1}=
                    </span>
                    <input
                      type="text"
                      value={slot.expr}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCurves((prev) =>
                          prev.map((c) => (c.id === slot.id ? { ...c, expr: val } : c))
                        );
                      }}
                      placeholder="x^2 - 4x + 3"
                      className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCurves((prev) =>
                          prev.map((c) => (c.id === slot.id ? { ...c, visible: !c.visible } : c))
                        )
                      }
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      title={slot.visible ? (isEn ? 'Hide curve' : 'Ẩn đồ thị') : (isEn ? 'Show curve' : 'Hiện đồ thị')}
                    >
                      {slot.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    {curves.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCurves((prev) => prev.filter((c) => c.id !== slot.id))
                        }
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title={isEn ? 'Remove function' : 'Xóa hàm'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {slot.expr.trim() && !slot.compiled.ok && (
                    <div className="pl-7 text-[10px] text-rose-500">{slot.compiled.error}</div>
                  )}
                </div>
              ))}

              <div className="flex items-center justify-between gap-2 pt-0.5">
                {curves.length < 3 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurves((prev) => [
                        ...prev,
                        {
                          id: `c-${Date.now()}`,
                          expr: '2*sin(x)',
                          color: CURVE_COLORS[prev.length % CURVE_COLORS.length],
                          visible: true
                        }
                      ])
                    }
                    className="px-2 py-1 rounded-md bg-sky-500/12 border border-sky-500/35 text-sky-700 dark:text-sky-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-sky-500/20"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isEn ? 'Add f(x)' : 'Thêm hàm số'}</span>
                  </button>
                ) : (
                  <span />
                )}

                {/* Graph Controls */}
                <div className="flex items-center gap-1">
                  <div className="inline-flex rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-0.5 mr-1">
                    {(['RAD', 'DEG'] as MathAngleMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setGraphAngleMode(m)}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold cursor-pointer ${
                          graphAngleMode === m
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPxPerUnit((p) => Math.min(200, Math.round(p * 1.25)))}
                    className="p-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-sky-400 cursor-pointer"
                    title={isEn ? 'Zoom in' : 'Phóng to'}
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPxPerUnit((p) => Math.max(8, Math.round(p * 0.8)))}
                    className="p-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-sky-400 cursor-pointer"
                    title={isEn ? 'Zoom out' : 'Thu nhỏ'}
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewCenter({ cx: 0, cy: 0 });
                      setPxPerUnit(36);
                    }}
                    className="p-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-sky-400 cursor-pointer"
                    title={isEn ? 'Reset origin' : 'Về gốc tọa độ O(0,0)'}
                  >
                    <Home className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Canvas Viewport */}
            <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950">
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  panStateRef.current = {
                    active: true,
                    pointerId: e.pointerId,
                    startX: e.clientX,
                    startY: e.clientY,
                    startCx: viewCenter.cx,
                    startCy: viewCenter.cy
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  const canvas = canvasRef.current;
                  if (!canvas) return;
                  const rect = canvas.getBoundingClientRect();
                  const pan = panStateRef.current;
                  if (pan && pan.active && pan.pointerId === e.pointerId) {
                    const dx = e.clientX - pan.startX;
                    const dy = e.clientY - pan.startY;
                    setViewCenter({
                      cx: pan.startCx - dx / pxPerUnit,
                      cy: pan.startCy + dy / pxPerUnit
                    });
                    return;
                  }
                  const sx = e.clientX - rect.left;
                  const mx = viewCenter.cx + (sx - rect.width * 0.5) / pxPerUnit;
                  const primary = compiledCurves.find((c) => c.visible && c.compiled.ok);
                  if (primary) {
                    const my = primary.compiled.evaluate(mx);
                    if (Number.isFinite(my)) {
                      setHoverPoint({ x: mx, y: my });
                      return;
                    }
                  }
                  setHoverPoint(null);
                }}
                onPointerUp={(e) => {
                  if (panStateRef.current?.pointerId === e.pointerId) {
                    panStateRef.current = null;
                  }
                }}
                onPointerLeave={() => setHoverPoint(null)}
                className="w-full h-[230px] block touch-none cursor-grab active:cursor-grabbing"
              />

              {/* Live Hover Readout */}
              {hoverPoint && (
                <div className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/85 border border-slate-700 text-[10px] font-mono font-bold text-sky-300 tabular-nums">
                  x = {hoverPoint.x.toFixed(2)}, y₁ = {hoverPoint.y.toFixed(2)}
                </div>
              )}
            </div>

            {/* Auto-Detected Roots & Extrema */}
            {primaryFeatures.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isEn
                    ? 'Roots & Extrema on primary curve (Click to center)'
                    : 'Nghiệm & Cực trị đường y₁ (Bấm để căn giữa)'}
                </div>
                <div className="flex flex-wrap gap-1">
                  {primaryFeatures.map((f, idx) => (
                    <button
                      key={`${f.kind}-${idx}`}
                      type="button"
                      onClick={() => setViewCenter({ cx: f.x, cy: f.y })}
                      className={`px-2 py-1 rounded border text-[10.5px] font-mono font-bold tabular-nums cursor-pointer ${
                        f.kind === 'root'
                          ? 'bg-amber-500/12 border-amber-500/35 text-amber-700 dark:text-amber-300'
                          : 'bg-violet-500/12 border-violet-500/35 text-violet-700 dark:text-violet-300'
                      }`}
                    >
                      {f.kind === 'root' ? 'Nghiệm' : 'Cực trị'} ({Number(f.x.toFixed(2))},{' '}
                      {Number(f.y.toFixed(2))})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
