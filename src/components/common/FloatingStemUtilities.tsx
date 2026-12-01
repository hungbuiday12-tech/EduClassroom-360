import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Atom,
  BookOpen,
  Calculator,
  Check,
  Copy,
  Delete,
  FlaskConical,
  GripVertical,
  History,
  Minus,
  PinOff,
  Search,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '../../context/NavigationContext';
import { useDraggableWidget } from '../../hooks/useDraggableWidget';
import {
  MINI_FORUM_OPEN_EVENT,
  MINI_FORUM_STATE_EVENT,
  MINI_PERIODIC_OPEN_EVENT,
  MINI_PERIODIC_STATE_EVENT,
  MINI_SUBJECT_TOOL_OPEN_EVENT,
  MINI_SUBJECT_TOOL_STATE_EVENT,
  MINI_UTILITIES_OPEN_EVENT,
  MINI_UTILITIES_STATE_EVENT,
  MINI_UTILITIES_STATE_STORAGE_KEY,
  MiniUtilitiesOpenDetail,
  MiniUtilitiesTab,
  MiniWidgetDisplayState,
  readStoredMiniForumState,
  readStoredMiniPeriodicState,
  readStoredMiniUtilitiesState
} from '../../lib/miniWidgetEvents';
import {
  AngleMode,
  STEM_CONSTANTS,
  STEM_UNIT_CATEGORIES,
  convertStemUnit,
  evaluateStemExpression,
  formatNumericReadout
} from '../../lib/stemCalculatorEngine';
import {
  FormulaSubjectId,
  METAL_REACTIVITY_SERIES,
  SOLUBILITY_ANIONS,
  SOLUBILITY_CATIONS,
  STEM_FORMULAS,
  SolubilityCode,
  getSolubilityEntry
} from '../../data/stemFormulaHandbookData';

export type MiniUtilitiesDisplayState = MiniWidgetDisplayState;

interface CalcHistoryEntry {
  id: string;
  expr: string;
  result: string;
  numericValue: number;
}

interface FloatingStemUtilitiesProps {
  hidden?: boolean;
}

const HISTORY_STORAGE_KEY = 'synapse_stem_calc_history_v1';

function normalizeLookup(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function getUtilitiesBubblePosClass(
  forumState: MiniWidgetDisplayState,
  periodicState: MiniWidgetDisplayState,
  subjectToolState: MiniWidgetDisplayState
): string {
  if (subjectToolState === 'open') {
    const belowCount =
      (forumState === 'minimized' ? 1 : 0) + (periodicState === 'minimized' ? 1 : 0);
    if (belowCount >= 2) {
      return 'bottom-[calc(min(572px,calc(100dvh-160px))+238px)] right-3 sm:right-4 lg:bottom-[calc(min(572px,calc(100dvh-160px))+176px)] lg:right-5';
    }
    if (belowCount === 1) {
      return 'bottom-[calc(min(572px,calc(100dvh-160px))+190px)] right-3 sm:right-4 lg:bottom-[calc(min(572px,calc(100dvh-160px))+128px)] lg:right-5';
    }
    return 'bottom-[calc(min(572px,calc(100dvh-160px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(572px,calc(100dvh-160px))+80px)] lg:right-5';
  }
  if (periodicState === 'open') {
    if (forumState === 'minimized') {
      return 'bottom-[calc(min(556px,calc(100dvh-165px))+190px)] right-3 sm:right-4 lg:bottom-[calc(min(556px,calc(100dvh-165px))+128px)] lg:right-5';
    }
    return 'bottom-[calc(min(556px,calc(100dvh-165px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(556px,calc(100dvh-165px))+80px)] lg:right-5';
  }
  if (forumState === 'open') {
    if (periodicState === 'minimized') {
      return 'bottom-[calc(min(450px,calc(100dvh-205px))+190px)] right-3 sm:right-4 lg:bottom-[calc(min(450px,calc(100dvh-205px))+128px)] lg:right-5';
    }
    return 'bottom-[calc(min(450px,calc(100dvh-205px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(450px,calc(100dvh-205px))+80px)] lg:right-5';
  }

  const belowCount =
    (forumState === 'minimized' ? 1 : 0) + (periodicState === 'minimized' ? 1 : 0);

  if (belowCount === 2) {
    return 'bottom-[230px] right-3 sm:right-4 lg:bottom-[168px] lg:right-5';
  }
  if (belowCount === 1) {
    return 'bottom-[182px] right-3 sm:right-4 lg:bottom-[120px] lg:right-5';
  }
  return 'bottom-[134px] right-3 sm:right-4 lg:bottom-[72px] lg:right-5';
}

export const FloatingStemUtilities: React.FC<FloatingStemUtilitiesProps> = ({ hidden = false }) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { location, navigate } = useNavigation();

  const [displayState, setDisplayState] = useState<MiniWidgetDisplayState>(
    readStoredMiniUtilitiesState
  );
  const [forumState, setForumState] = useState<MiniWidgetDisplayState>(readStoredMiniForumState);
  const [periodicState, setPeriodicState] = useState<MiniWidgetDisplayState>('closed');
  const [subjectToolState, setSubjectToolState] = useState<MiniWidgetDisplayState>('closed');
  const [activeTab, setActiveTab] = useState<MiniUtilitiesTab>('calc');

  // Draggable positioning when drawer is open
  const {
    containerRef,
    position,
    isDragging,
    isCustomPositioned,
    handleDragStart,
    resetPosition
  } = useDraggableWidget({ storageKey: 'synapse_widget_pos_utilities_v1' });

  // --- Calculator state ---
  const [expression, setExpression] = useState<string>('24.79 * 0.25');
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [ansValue, setAnsValue] = useState<number>(0);
  const [explicitError, setExplicitError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [history, setHistory] = useState<CalcHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
    } catch {
      return [];
    }
  });
  const exprInputRef = useRef<HTMLInputElement | null>(null);

  // --- Converter state ---
  const [unitCatId, setUnitCatId] = useState<string>('pressure');
  const [unitInputStr, setUnitInputStr] = useState<string>('1');
  const [fromUnitId, setFromUnitId] = useState<string>('atm');
  const [toUnitId, setToUnitId] = useState<string>('kPa');

  // --- Solubility & Chemistry ref state ---
  const [solubilityFilter, setSolubilityFilter] = useState<'all' | SolubilityCode>('all');
  const [selectedIonPair, setSelectedIonPair] = useState<{
    cation: (typeof SOLUBILITY_CATIONS)[number];
    anion: (typeof SOLUBILITY_ANIONS)[number];
  }>({ cation: 'Ba²⁺', anion: 'SO₄²⁻' });

  // --- Formula Handbook state ---
  const [formulaSubject, setFormulaSubject] = useState<'all' | FormulaSubjectId>('all');
  const [formulaQuery, setFormulaQuery] = useState<string>('');

  const updateDisplayState = useCallback((next: MiniWidgetDisplayState) => {
    setDisplayState(next);
    try {
      localStorage.setItem(MINI_UTILITIES_STATE_STORAGE_KEY, next);
    } catch {}
    window.dispatchEvent(new CustomEvent(MINI_UTILITIES_STATE_EVENT, { detail: { state: next } }));
    if (next === 'open') {
      window.dispatchEvent(
        new CustomEvent(MINI_FORUM_OPEN_EVENT, { detail: { state: 'minimized', onlyIfOpen: true } })
      );
      window.dispatchEvent(
        new CustomEvent(MINI_PERIODIC_OPEN_EVENT, { detail: { state: 'minimized', onlyIfOpen: true } })
      );
      window.dispatchEvent(
        new CustomEvent(MINI_SUBJECT_TOOL_OPEN_EVENT, {
          detail: { state: 'minimized', onlyIfOpen: true }
        })
      );
    }
  }, []);

  // Track forum, periodic, and subject tool states so bubbles & panels never collide
  useEffect(() => {
    const onForumState = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setForumState(next);
    };
    const onPeriodicState = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setPeriodicState(next);
    };
    const onSubjectToolState = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setSubjectToolState(next);
    };
    window.addEventListener(MINI_FORUM_STATE_EVENT, onForumState);
    window.addEventListener(MINI_PERIODIC_STATE_EVENT, onPeriodicState);
    window.addEventListener(MINI_SUBJECT_TOOL_STATE_EVENT, onSubjectToolState);
    return () => {
      window.removeEventListener(MINI_FORUM_STATE_EVENT, onForumState);
      window.removeEventListener(MINI_PERIODIC_STATE_EVENT, onPeriodicState);
      window.removeEventListener(MINI_SUBJECT_TOOL_STATE_EVENT, onSubjectToolState);
    };
  }, []);

  // Listen for external open/minimize/close events (Header, Sidebar, other widgets)
  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      const detail = (e as CustomEvent<MiniUtilitiesOpenDetail>)?.detail;
      const next: MiniWidgetDisplayState =
        detail?.state === 'minimized' || detail?.state === 'closed' || detail?.state === 'open'
          ? detail.state
          : 'open';

      if (detail?.onlyIfOpen) {
        setDisplayState((prev) => {
          if (prev !== 'open') return prev;
          try {
            localStorage.setItem(MINI_UTILITIES_STATE_STORAGE_KEY, next);
          } catch {}
          window.dispatchEvent(
            new CustomEvent(MINI_UTILITIES_STATE_EVENT, { detail: { state: next } })
          );
          return next;
        });
        return;
      }

      if (detail?.tab) {
        setActiveTab(detail.tab);
      }
      updateDisplayState(next);
    };

    window.addEventListener(MINI_UTILITIES_OPEN_EVENT, handleOpenEvent);
    return () => window.removeEventListener(MINI_UTILITIES_OPEN_EVENT, handleOpenEvent);
  }, [updateDisplayState]);

  const copyText = useCallback((text: string, id: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 1500);
  }, []);

  // --- Calculator Evaluation ---
  const liveCalc = useMemo(
    () => evaluateStemExpression(expression, { angleMode, ans: ansValue }),
    [expression, angleMode, ansValue]
  );

  const insertTokenToExpression = useCallback((token: string) => {
    setExplicitError(null);
    const input = exprInputRef.current;
    if (!input) {
      setExpression((prev) => prev + token);
      return;
    }
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    setExpression((prev) => {
      const next = prev.slice(0, start) + token + prev.slice(end);
      return next;
    });
    window.requestAnimationFrame(() => {
      try {
        input.focus();
        const cursor = start + token.length;
        input.setSelectionRange(cursor, cursor);
      } catch {}
    });
  }, []);

  const handleCommitCalculation = useCallback(() => {
    const trimmed = expression.trim();
    if (!trimmed) return;
    const res = evaluateStemExpression(trimmed, { angleMode, ans: ansValue });
    if (!res.ok || res.value === undefined) {
      setExplicitError(res.error || (isEn ? 'Invalid expression' : 'Biểu thức chưa hợp lệ'));
      return;
    }
    setExplicitError(null);
    setAnsValue(res.value);
    const entry: CalcHistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      expr: trimmed,
      result: res.formatted,
      numericValue: res.value
    };
    setHistory((prev) => {
      const deduped = prev.filter((item) => item.expr !== trimmed);
      const next = [entry, ...deduped].slice(0, 12);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setExpression(res.formatted);
  }, [expression, angleMode, ansValue, isEn]);

  const handleBackspace = useCallback(() => {
    setExplicitError(null);
    const input = exprInputRef.current;
    if (!input) {
      setExpression((prev) => prev.slice(0, -1));
      return;
    }
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    if (start !== end) {
      setExpression((prev) => prev.slice(0, start) + prev.slice(end));
      window.requestAnimationFrame(() => {
        try {
          input.focus();
          input.setSelectionRange(start, start);
        } catch {}
      });
    } else if (start > 0) {
      setExpression((prev) => prev.slice(0, start - 1) + prev.slice(start));
      window.requestAnimationFrame(() => {
        try {
          input.focus();
          input.setSelectionRange(start - 1, start - 1);
        } catch {}
      });
    }
  }, []);

  // --- Converter Logic ---
  const activeUnitCat = useMemo(
    () => STEM_UNIT_CATEGORIES.find((c) => c.id === unitCatId) || STEM_UNIT_CATEGORIES[0],
    [unitCatId]
  );

  const handleSelectUnitCategory = (catId: string) => {
    setUnitCatId(catId);
    const cat = STEM_UNIT_CATEGORIES.find((c) => c.id === catId);
    if (cat && cat.units.length >= 2) {
      setFromUnitId(cat.units[0].id);
      setToUnitId(cat.units[1].id);
    }
  };

  const convertedNumeric = useMemo(() => {
    const val = Number(unitInputStr.replace(',', '.'));
    if (!unitInputStr.trim() || !Number.isFinite(val)) return null;
    return convertStemUnit(val, fromUnitId, toUnitId, activeUnitCat.id);
  }, [unitInputStr, fromUnitId, toUnitId, activeUnitCat.id]);

  const convertedReadout = useMemo(
    () => (convertedNumeric !== null ? formatNumericReadout(convertedNumeric) : '—'),
    [convertedNumeric]
  );

  // --- Solubility Inspector ---
  const selectedSolubility = useMemo(
    () => getSolubilityEntry(selectedIonPair.cation, selectedIonPair.anion),
    [selectedIonPair]
  );

  // --- Formula Search ---
  const filteredFormulas = useMemo(() => {
    const q = normalizeLookup(formulaQuery);
    return STEM_FORMULAS.filter((item) => {
      if (formulaSubject !== 'all' && item.subject !== formulaSubject) return false;
      if (!q) return true;
      const haystack = normalizeLookup(
        `${item.titleVi} ${item.titleEn} ${item.topicVi} ${item.topicEn} ${item.formula} ${item.variablesVi} ${item.keywords}`
      );
      return haystack.includes(q);
    });
  }, [formulaSubject, formulaQuery]);

  if (hidden || displayState === 'closed') return null;

  // MINIMIZED: Stacked floating bubble neatly aligned on far-right edge
  if (displayState === 'minimized') {
    const bubblePosClass = getUtilitiesBubblePosClass(forumState, periodicState, subjectToolState);

    return (
      <div className={`fixed z-[86] ${bubblePosClass} flex items-center gap-1.5 select-none`}>
        <button
          type="button"
          onClick={() => updateDisplayState('closed')}
          title={isEn ? 'Turn off Floating STEM Utilities' : 'Tắt Bộ Tiện ích STEM Nổi'}
          aria-label={isEn ? 'Turn off Floating STEM Utilities' : 'Tắt Bộ Tiện ích STEM Nổi'}
          className="w-7 h-7 rounded-full bg-slate-900/90 hover:bg-rose-600 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          data-no-lift="true"
          onClick={() => updateDisplayState('open')}
          title={
            isEn
              ? 'Open Floating STEM Utilities (Calculator, Unit Converter, Formulas)'
              : 'Mở Bộ Tiện ích Nổi (Máy tính, Đổi đơn vị, Tính tan, Công thức)'
          }
          className="flex items-center gap-2 pl-3 pr-3.5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:brightness-110 text-slate-950 border border-amber-200/75 shadow-[0_14px_34px_-8px_rgba(245,158,11,0.55)] text-xs font-extrabold cursor-pointer transition-all whitespace-nowrap"
        >
          <Calculator className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">{isEn ? 'STEM Tools' : 'Tiện ích Nổi'}</span>
          <span className="px-1.5 py-0.5 rounded-full bg-slate-950/20 text-[10px] font-mono font-bold tabular-nums">
            fx
          </span>
        </button>
      </div>
    );
  }

  // OPEN: Draggable floating STEM utility drawer
  return (
    <aside
      ref={containerRef}
      style={position ? { left: `${position.x}px`, top: `${position.y}px` } : undefined}
      aria-label={isEn ? 'Floating STEM Utilities' : 'Bộ Tiện ích STEM Nổi'}
      className={`fixed z-[88] ${
        position
          ? ''
          : 'bottom-[134px] right-3 sm:right-4 lg:bottom-[72px] lg:right-5'
      } w-[min(456px,calc(100vw-24px))] h-[min(572px,calc(100dvh-160px))] rounded-2xl bg-white/97 dark:bg-slate-950/97 backdrop-blur-xl border border-amber-500/45 dark:border-amber-400/35 shadow-[0_24px_64px_-14px_rgba(15,23,42,0.65)] flex flex-col overflow-hidden`}
    >
      {/* Draggable Header Bar */}
      <div
        onPointerDown={handleDragStart}
        className={`px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 text-white flex items-center justify-between gap-2 shrink-0 select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        title={isEn ? 'Drag to reposition anywhere on screen' : 'Kéo để di chuyển vị trí bất kỳ'}
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <div className="w-6 h-6 rounded-md bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Calculator className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold leading-tight truncate text-slate-100">
              {isEn ? 'Floating STEM Utilities' : 'Bộ Tiện ích STEM Nổi'}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {isEn
                ? 'Calculator · Units · Solubility · Formulas'
                : 'Máy tính · Đổi đơn vị · Tính tan · Công thức'}
            </div>
          </div>
        </div>

        <div
          className="flex items-center gap-1 shrink-0"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {isCustomPositioned && (
            <button
              type="button"
              onClick={resetPosition}
              title={isEn ? 'Reset to corner dock' : 'Ghim lại góc mặc định'}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white cursor-pointer"
            >
              <PinOff className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => updateDisplayState('minimized')}
            title={isEn ? 'Minimize to bubble' : 'Ẩn thành bong bóng'}
            aria-label={isEn ? 'Minimize Floating Utilities' : 'Thu gọn Tiện ích Nổi'}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateDisplayState('closed')}
            title={isEn ? 'Turn off Floating Utilities' : 'Tắt Bộ Tiện ích Nổi'}
            aria-label={isEn ? 'Turn off Floating Utilities' : 'Tắt Bộ Tiện ích Nổi'}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500 text-slate-200 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4-Tab Segmented Switcher */}
      <div className="grid grid-cols-4 gap-1 p-1.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 text-[11px] font-bold">
        {[
          {
            id: 'calc' as const,
            labelVi: 'Máy tính',
            labelEn: 'Calc',
            icon: <Calculator className="w-3.5 h-3.5 shrink-0" />
          },
          {
            id: 'convert' as const,
            labelVi: 'Đổi đơn vị',
            labelEn: 'Units',
            icon: <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
          },
          {
            id: 'chem' as const,
            labelVi: 'Tính tan',
            labelEn: 'Chem',
            icon: <FlaskConical className="w-3.5 h-3.5 shrink-0" />
          },
          {
            id: 'formulas' as const,
            labelVi: 'Công thức',
            labelEn: 'Formulas',
            icon: <BookOpen className="w-3.5 h-3.5 shrink-0" />
          }
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-1.5 px-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-colors truncate ${
                active
                  ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.icon}
              <span className="truncate">{isEn ? tab.labelEn : tab.labelVi}</span>
            </button>
          );
        })}
      </div>

      {/* BODY CONTENT */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2.5 text-xs">
        {/* ================= TAB 1: SCIENTIFIC CALCULATOR ================= */}
        {activeTab === 'calc' && (
          <div className="space-y-2.5">
            {/* Mode & Quick Actions Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-0.5">
                {(['DEG', 'RAD'] as AngleMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAngleMode(mode)}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                      angleMode === mode
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => insertTokenToExpression('Ans')}
                  className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 text-[10px] font-mono text-slate-700 dark:text-slate-300 cursor-pointer truncate tabular-nums"
                  title={isEn ? 'Insert previous answer' : 'Chèn kết quả gần nhất (Ans)'}
                >
                  Ans = {formatNumericReadout(ansValue)}
                </button>
              </div>
            </div>

            {/* Expression & Live Output Screen */}
            <div className="rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 space-y-1.5">
              <input
                ref={exprInputRef}
                type="text"
                value={expression}
                onChange={(e) => {
                  setExplicitError(null);
                  setExpression(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCommitCalculation();
                  }
                }}
                placeholder={isEn ? 'Enter math expression...' : 'Nhập biểu thức (vd: 2*sin(30)+sqrt(16))...'}
                aria-label={isEn ? 'Scientific calculator expression' : 'Biểu thức máy tính khoa học'}
                className="w-full bg-transparent font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none tabular-nums"
              />

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80 dark:border-slate-800">
                <div className="min-w-0 flex-1">
                  {explicitError ? (
                    <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      {explicitError}
                    </span>
                  ) : liveCalc.ok ? (
                    <div className="font-mono text-lg font-extrabold text-amber-600 dark:text-amber-300 truncate tabular-nums">
                      = {liveCalc.formatted}
                    </div>
                  ) : (
                    <div className="font-mono text-sm text-slate-400 tabular-nums">
                      {expression.trim() ? '...' : '= 0'}
                    </div>
                  )}
                </div>

                {liveCalc.ok && (
                  <button
                    type="button"
                    onClick={() => copyText(liveCalc.formatted, 'calc-result')}
                    className="px-2 py-1 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {copiedId === 'calc-result' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span>{isEn ? 'Copied' : 'Đã chép'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>{isEn ? 'Copy' : 'Chép'}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Quick Constants Insert Strip */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              <span className="text-[10px] font-semibold text-slate-400 shrink-0 mr-0.5">
                {isEn ? 'Const:' : 'Hằng số:'}
              </span>
              {[
                { label: 'π', token: 'pi' },
                { label: 'e', token: 'e' },
                { label: 'g=9.81', token: '9.81' },
                { label: 'Vₘ=24.79', token: '24.79' },
                { label: 'R=8.314', token: '8.31446' },
                { label: 'Nₐ', token: '6.02214076e23' }
              ].map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => insertTokenToExpression(c.token)}
                  className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0 tabular-nums"
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Scientific Keypad */}
            <div className="grid grid-cols-5 gap-1.5">
              {[
                { label: 'sin', token: 'sin(', kind: 'fn' },
                { label: 'cos', token: 'cos(', kind: 'fn' },
                { label: 'tan', token: 'tan(', kind: 'fn' },
                { label: 'ln', token: 'ln(', kind: 'fn' },
                { label: 'log', token: 'log(', kind: 'fn' },

                { label: 'x²', token: '^2', kind: 'fn' },
                { label: '√', token: 'sqrt(', kind: 'fn' },
                { label: 'xʸ', token: '^', kind: 'fn' },
                { label: '(', token: '(', kind: 'fn' },
                { label: ')', token: ')', kind: 'fn' },

                { label: '7', token: '7', kind: 'num' },
                { label: '8', token: '8', kind: 'num' },
                { label: '9', token: '9', kind: 'num' },
                { label: 'DEL', action: 'del', kind: 'danger' },
                { label: 'AC', action: 'clear', kind: 'danger' },

                { label: '4', token: '4', kind: 'num' },
                { label: '5', token: '5', kind: 'num' },
                { label: '6', token: '6', kind: 'num' },
                { label: '×', token: '*', kind: 'op' },
                { label: '÷', token: '/', kind: 'op' },

                { label: '1', token: '1', kind: 'num' },
                { label: '2', token: '2', kind: 'num' },
                { label: '3', token: '3', kind: 'num' },
                { label: '+', token: '+', kind: 'op' },
                { label: '−', token: '-', kind: 'op' },

                { label: '0', token: '0', kind: 'num' },
                { label: '.', token: '.', kind: 'num' },
                { label: '×10ⁿ', token: 'e', kind: 'fn' },
                { label: '%', token: '%', kind: 'op' },
                { label: '=', action: 'eval', kind: 'equals' }
              ].map((key) => {
                const baseCls =
                  key.kind === 'equals'
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold border-amber-400'
                    : key.kind === 'danger'
                    ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border-rose-500/30 font-bold'
                    : key.kind === 'op'
                    ? 'bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-500/25 font-bold text-sm'
                    : key.kind === 'fn'
                    ? 'bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 font-mono text-[11px]'
                    : 'bg-white dark:bg-slate-900/95 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 font-mono font-bold text-sm';

                return (
                  <button
                    key={key.label}
                    type="button"
                    onClick={() => {
                      if (key.action === 'eval') {
                        handleCommitCalculation();
                      } else if (key.action === 'clear') {
                        setExplicitError(null);
                        setExpression('');
                      } else if (key.action === 'del') {
                        handleBackspace();
                      } else if (key.token) {
                        insertTokenToExpression(key.token);
                      }
                    }}
                    className={`h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer select-none tabular-nums ${baseCls}`}
                  >
                    {key.action === 'del' ? <Delete className="w-3.5 h-3.5" /> : key.label}
                  </button>
                );
              })}
            </div>

            {/* Calculation History */}
            {history.length > 0 && (
              <div className="pt-1 border-t border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span className="flex items-center gap-1">
                    <History className="w-3 h-3" />
                    {isEn ? 'Recent History' : 'Lịch sử tính'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      try {
                        localStorage.removeItem(HISTORY_STORAGE_KEY);
                      } catch {}
                    }}
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{isEn ? 'Clear' : 'Xóa'}</span>
                  </button>
                </div>

                <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setExplicitError(null);
                        setExpression(item.expr);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {item.expr}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-300 shrink-0 tabular-nums">
                        = {item.result}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2: UNIT CONVERTER & CONSTANTS ================= */}
        {activeTab === 'convert' && (
          <div className="space-y-3">
            {/* Dimension Selector */}
            <div className="grid grid-cols-4 gap-1">
              {STEM_UNIT_CATEGORIES.map((cat) => {
                const selected = cat.id === activeUnitCat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectUnitCategory(cat.id)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold truncate cursor-pointer transition-colors ${
                      selected
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-400/60'
                    }`}
                  >
                    {isEn ? cat.labelEn : cat.labelVi}
                  </button>
                );
              })}
            </div>

            {/* Converter Card */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
              {/* From */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isEn ? 'From' : 'Giá trị gốc'}
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={unitInputStr}
                    onChange={(e) => setUnitInputStr(e.target.value)}
                    className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-mono text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 tabular-nums"
                  />
                  <select
                    value={fromUnitId}
                    onChange={(e) => setFromUnitId(e.target.value)}
                    className="w-36 px-2 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    {activeUnitCat.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label} — {isEn ? u.nameEn : u.nameVi}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Swap & Send to Calc */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFromUnitId(toUnitId);
                    setToUnitId(fromUnitId);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-amber-500" />
                  <span>{isEn ? 'Swap units' : 'Đảo chiều đơn vị'}</span>
                </button>

                {convertedNumeric !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setExpression(convertedReadout);
                      setActiveTab('calc');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                  >
                    {isEn ? 'Use in Calc →' : 'Đưa vào Máy tính →'}
                  </button>
                )}
              </div>

              {/* To */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isEn ? 'Result' : 'Kết quả quy đổi'}
                </label>
                <div className="flex gap-1.5 items-stretch">
                  <div className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-amber-500/40 font-mono text-sm font-extrabold text-amber-600 dark:text-amber-300 flex items-center justify-between gap-2 tabular-nums">
                    <span className="truncate">{convertedReadout}</span>
                    {convertedNumeric !== null && (
                      <button
                        type="button"
                        onClick={() => copyText(convertedReadout, 'unit-out')}
                        className="text-slate-400 hover:text-amber-500 shrink-0 cursor-pointer"
                        title={isEn ? 'Copy value' : 'Sao chép kết quả'}
                      >
                        {copiedId === 'unit-out' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                  <select
                    value={toUnitId}
                    onChange={(e) => setToUnitId(e.target.value)}
                    className="w-36 px-2 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    {activeUnitCat.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label} — {isEn ? u.nameEn : u.nameVi}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Scientific Constants Reference */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {isEn ? 'Fundamental Constants (Click to insert)' : 'Hằng số Vật lí & Hóa học (Bấm để nạp)'}
              </div>
              <div className="space-y-1">
                {STEM_CONSTANTS.map((c) => (
                  <div
                    key={c.id}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-extrabold text-amber-600 dark:text-amber-300">
                          {c.symbol}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {isEn ? c.nameEn : c.nameVi}
                        </span>
                      </div>
                      <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {c.displayValue} {c.unit}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyText(c.insertValue, `const-${c.id}`)}
                        className="p-1.5 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        title={isEn ? 'Copy value' : 'Chép giá trị'}
                      >
                        {copiedId === `const-${c.id}` ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('calc');
                          insertTokenToExpression(c.insertValue);
                        }}
                        className="px-2 py-1 rounded bg-amber-500/15 border border-amber-500/35 text-[10px] font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                      >
                        {isEn ? 'Calc' : 'Nạp'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: SOLUBILITY TABLE & METAL SERIES ================= */}
        {activeTab === 'chem' && (
          <div className="space-y-3">
            {/* Filter & Quick Link to Periodic Table */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'all', labelVi: 'Tất cả', labelEn: 'All' },
                    { id: 'T', labelVi: 'Tan (T)', labelEn: 'Soluble' },
                    { id: 'I', labelVi: 'Ít tan (I)', labelEn: 'Slight' },
                    { id: 'K', labelVi: 'Kết tủa (K)', labelEn: 'Insol.' }
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSolubilityFilter(f.id)}
                    className={`px-2 py-1 rounded-md text-[10.5px] font-bold border cursor-pointer transition-colors ${
                      solubilityFilter === f.id
                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-transparent'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isEn ? f.labelEn : f.labelVi}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const inChem =
                    location.subject === 'chemistry' ||
                    location.subject === 'chemistry_sims' ||
                    (location.subject === 'khtn_box' && location.khtnSubject === 'chemistry');
                  if (!inChem) {
                    if (location.subject === 'khtn_box') {
                      navigate({ subject: 'khtn_box', khtnSubject: 'chemistry' });
                    } else {
                      navigate({ subject: 'chemistry_sims' });
                    }
                  }
                  window.dispatchEvent(
                    new CustomEvent(MINI_PERIODIC_OPEN_EVENT, { detail: { state: 'open' } })
                  );
                }}
                className="px-2 py-1 rounded-md bg-teal-500/15 border border-teal-500/40 text-teal-700 dark:text-teal-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-teal-500/25"
              >
                <Atom className="w-3 h-3" />
                <span>{isEn ? '118 Periodic' : 'Bảng 118 NT'}</span>
              </button>
            </div>

            {/* Selected Ion Pair Inspector */}
            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                    {selectedSolubility.formula}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-extrabold ${
                      selectedSolubility.code === 'T'
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : selectedSolubility.code === 'I'
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : selectedSolubility.code === 'K'
                        ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        : 'bg-slate-500/20 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {selectedSolubility.code === 'T'
                      ? isEn ? 'Soluble' : 'Tan'
                      : selectedSolubility.code === 'I'
                      ? isEn ? 'Slightly soluble' : 'Ít tan'
                      : selectedSolubility.code === 'K'
                      ? isEn ? 'Precipitate' : 'Kết tủa'
                      : isEn ? 'Hydrolyzes' : 'Thủy phân'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {isEn ? selectedSolubility.noteEn : selectedSolubility.noteVi}
                </div>
              </div>
              <div className="text-[10px] font-mono text-slate-400 shrink-0">
                {selectedIonPair.cation} + {selectedIonPair.anion}
              </div>
            </div>

            {/* Interactive Solubility Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-[10px] font-mono">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                    <th className="p-1.5 text-left font-bold text-slate-500 sticky left-0 bg-slate-100 dark:bg-slate-900">
                      Ion
                    </th>
                    {SOLUBILITY_ANIONS.map((anion) => (
                      <th
                        key={anion}
                        className="p-1 text-center font-extrabold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                      >
                        {anion}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SOLUBILITY_CATIONS.map((cation) => (
                    <tr
                      key={cation}
                      className="border-b border-slate-100 dark:border-slate-800/80 last:border-b-0"
                    >
                      <td className="px-1.5 py-1 font-extrabold text-slate-800 dark:text-slate-200 sticky left-0 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">
                        {cation}
                      </td>
                      {SOLUBILITY_ANIONS.map((anion) => {
                        const entry = getSolubilityEntry(cation, anion);
                        const isSelected =
                          selectedIonPair.cation === cation && selectedIonPair.anion === anion;
                        const dimmed =
                          solubilityFilter !== 'all' && entry.code !== solubilityFilter;
                        const cellTone =
                          entry.code === 'T'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : entry.code === 'I'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : entry.code === 'K'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'bg-slate-100 dark:bg-slate-900 text-slate-400';

                        return (
                          <td key={anion} className="p-0.5 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedIonPair({ cation, anion })}
                              title={`${entry.formula}: ${isEn ? entry.noteEn : entry.noteVi}`}
                              className={`w-full py-1 rounded font-extrabold cursor-pointer transition-opacity ${cellTone} ${
                                isSelected ? 'ring-2 ring-amber-500 dark:ring-amber-300' : ''
                              } ${dimmed ? 'opacity-20' : 'opacity-100'}`}
                            >
                              {entry.code}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Metal Reactivity Series */}
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  {isEn ? 'Metal Reactivity Series' : 'Dãy hoạt động hóa học kim loại'}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {isEn ? 'Strongest → Weakest' : 'Mạnh → Yếu'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {METAL_REACTIVITY_SERIES.map((m) => {
                  const tone =
                    m.group === 'alkali_water'
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                      : m.group === 'acid_reactive'
                      ? 'bg-sky-500/15 border-sky-500/35 text-sky-700 dark:text-sky-300'
                      : m.group === 'hydrogen'
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-200/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300';
                  return (
                    <span
                      key={m.symbol}
                      title={`${m.nameVi} (${m.mnemonicVi})`}
                      className={`px-1.5 py-0.5 rounded border text-[10.5px] font-mono font-bold ${tone}`}
                    >
                      {m.isHydrogen ? '(H)' : m.symbol}
                    </span>
                  );
                })}
              </div>

              <div className="text-[10.5px] text-slate-600 dark:text-slate-300 leading-snug">
                <span className="font-semibold text-slate-800 dark:text-slate-100">Mẹo nhớ: </span>
                Khi Nào Bạn Cần May Áo Giáp Sắt Nhớ Sang Phố Hỏi Cửa Hàng Á Phi Âu.
                <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  • K, Na, Ba, Ca: Tác dụng H₂O ở nhiệt độ thường · Mg→Pb: Đẩy H₂ khỏi HCl/H₂SO₄ loãng · Cu→Au: Không đẩy H₂.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: FORMULA HANDBOOK ================= */}
        {activeTab === 'formulas' && (
          <div className="space-y-2.5">
            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={formulaQuery}
                onChange={(e) => setFormulaQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search formulas (Ohm, mol, DNA, quadratic)...'
                    : 'Tìm công thức (Ôm, mol, pH, Pytago, ADN)...'
                }
                className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
              />
              {formulaQuery && (
                <button
                  type="button"
                  onClick={() => setFormulaQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Subject Filter */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'all', labelVi: 'Tất cả', labelEn: 'All' },
                  { id: 'physics', labelVi: 'Vật lí', labelEn: 'Physics' },
                  { id: 'chemistry', labelVi: 'Hóa học', labelEn: 'Chem' },
                  { id: 'math', labelVi: 'Toán', labelEn: 'Math' },
                  { id: 'biology', labelVi: 'Sinh học', labelEn: 'Bio' }
                ] as const
              ).map((subj) => (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => setFormulaSubject(subj.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer shrink-0 transition-colors ${
                    formulaSubject === subj.id
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isEn ? subj.labelEn : subj.labelVi}
                </button>
              ))}
            </div>

            {/* Formula Cards */}
            {filteredFormulas.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                {isEn ? 'No matching formula found.' : 'Không tìm thấy công thức phù hợp.'}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredFormulas.map((item) => {
                  const subjTag =
                    item.subject === 'physics'
                      ? { label: isEn ? 'Physics' : 'Vật lí', cls: 'text-sky-600 dark:text-sky-400' }
                      : item.subject === 'chemistry'
                      ? { label: isEn ? 'Chemistry' : 'Hóa học', cls: 'text-teal-600 dark:text-teal-400' }
                      : item.subject === 'math'
                      ? { label: isEn ? 'Math' : 'Toán học', cls: 'text-amber-600 dark:text-amber-400' }
                      : { label: isEn ? 'Biology' : 'Sinh học', cls: 'text-emerald-600 dark:text-emerald-400' };

                  return (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                            <span className={subjTag.cls}>{subjTag.label}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-500 dark:text-slate-400 truncate">
                              {isEn ? item.topicEn : item.topicVi}
                            </span>
                          </div>
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                            {isEn ? item.titleEn : item.titleVi}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => copyText(item.formula, item.id)}
                          className="p-1.5 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500 shrink-0 cursor-pointer"
                          title={isEn ? 'Copy formula' : 'Chép công thức'}
                        >
                          {copiedId === item.id ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      <div className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 font-mono text-[11.5px] font-bold text-slate-900 dark:text-amber-200 overflow-x-auto whitespace-nowrap">
                        {item.formula}
                      </div>

                      <div className="text-[10.5px] text-slate-600 dark:text-slate-400 leading-snug">
                        {isEn ? item.variablesEn : item.variablesVi}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
