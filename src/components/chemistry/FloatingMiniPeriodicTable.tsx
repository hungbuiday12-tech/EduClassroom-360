import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Atom,
  FlaskConical,
  Grid3X3,
  List,
  Minus,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import {
  CATEGORY_META,
  ElementCategory,
  PERIODIC_ELEMENTS_118,
  PeriodicElement118
} from '../../data/periodicElements118';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '../../context/NavigationContext';
import {
  MINI_FORUM_OPEN_EVENT,
  MINI_FORUM_STATE_EVENT,
  MINI_PERIODIC_OPEN_EVENT,
  MINI_PERIODIC_STATE_EVENT,
  MINI_PERIODIC_STATE_STORAGE_KEY,
  MINI_SUBJECT_TOOL_OPEN_EVENT,
  MINI_SUBJECT_TOOL_STATE_EVENT,
  MINI_UTILITIES_OPEN_EVENT,
  MINI_UTILITIES_STATE_EVENT,
  MiniWidgetDisplayState,
  readStoredMiniForumState,
  readStoredMiniPeriodicState,
  readStoredMiniUtilitiesState
} from '../../lib/miniWidgetEvents';

export type MiniPeriodicDisplayState = MiniWidgetDisplayState;

export {
  MINI_PERIODIC_STATE_STORAGE_KEY,
  MINI_PERIODIC_OPEN_EVENT,
  MINI_PERIODIC_STATE_EVENT
};

export interface MiniPeriodicOpenDetail {
  state?: MiniPeriodicDisplayState;
  query?: string;
  z?: number;
  onlyIfOpen?: boolean;
}

export function getInitialMiniPeriodicState(): MiniPeriodicDisplayState {
  return readStoredMiniPeriodicState();
}

function normalizeLookup(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

const CATEGORY_FILTERS: { id: 'all' | ElementCategory; labelVi: string; labelEn: string }[] = [
  { id: 'all', labelVi: 'Tất cả (118)', labelEn: 'All (118)' },
  { id: 'nonmetal', labelVi: 'Phi kim', labelEn: 'Nonmetals' },
  { id: 'alkali', labelVi: 'Kiềm (IA)', labelEn: 'Alkali' },
  { id: 'alkaline_earth', labelVi: 'Kiềm thổ', labelEn: 'Alkaline' },
  { id: 'transition', labelVi: 'Chuyển tiếp', labelEn: 'Transition' },
  { id: 'post_transition', labelVi: 'Sau CT', labelEn: 'Post-trans' },
  { id: 'metalloid', labelVi: 'Á kim', labelEn: 'Metalloid' },
  { id: 'halogen', labelVi: 'Halogen', labelEn: 'Halogen' },
  { id: 'noble_gas', labelVi: 'Khí hiếm', labelEn: 'Noble gas' },
  { id: 'lanthanide', labelVi: 'Lanthan', labelEn: 'Lanthanide' },
  { id: 'actinide', labelVi: 'Actinide', labelEn: 'Actinide' }
];

interface FloatingMiniPeriodicTableProps {
  hidden?: boolean;
}

export const FloatingMiniPeriodicTable: React.FC<FloatingMiniPeriodicTableProps> = ({
  hidden = false
}) => {
  const { language } = useLanguage();
  const { navigate } = useNavigation();
  const isEn = language === 'en';

  const [displayState, setDisplayState] = useState<MiniPeriodicDisplayState>(
    getInitialMiniPeriodicState
  );
  const [forumState, setForumState] = useState<MiniWidgetDisplayState>(readStoredMiniForumState);
  const [utilitiesState, setUtilitiesState] = useState<MiniWidgetDisplayState>(
    readStoredMiniUtilitiesState
  );
  const [subjectToolState, setSubjectToolState] = useState<MiniWidgetDisplayState>('closed');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ElementCategory>('all');
  const [selectedZ, setSelectedZ] = useState<number>(26); // Default to Fe (Iron)
  const [showReactions, setShowReactions] = useState(false);

  useEffect(() => {
    const effective: MiniPeriodicDisplayState = hidden ? 'closed' : displayState;
    window.dispatchEvent(new CustomEvent(MINI_PERIODIC_STATE_EVENT, { detail: { state: effective } }));
  }, [hidden, displayState]);

  const updateDisplayState = useCallback(
    (next: MiniPeriodicDisplayState) => {
      setDisplayState(next);
      try {
        localStorage.setItem(MINI_PERIODIC_STATE_STORAGE_KEY, next);
      } catch {}
      const effective: MiniPeriodicDisplayState = hidden ? 'closed' : next;
      window.dispatchEvent(new CustomEvent(MINI_PERIODIC_STATE_EVENT, { detail: { state: effective } }));
      if (next === 'open' && !hidden) {
        window.dispatchEvent(
          new CustomEvent(MINI_FORUM_OPEN_EVENT, { detail: { state: 'minimized', onlyIfOpen: true } })
        );
        window.dispatchEvent(
          new CustomEvent(MINI_UTILITIES_OPEN_EVENT, {
            detail: { state: 'minimized', onlyIfOpen: true }
          })
        );
        window.dispatchEvent(
          new CustomEvent(MINI_SUBJECT_TOOL_OPEN_EVENT, {
            detail: { state: 'minimized', onlyIfOpen: true }
          })
        );
      }
    },
    [hidden]
  );

  // Track Mini Forum, Floating Utilities & Subject Tool state so bubbles & drawers never collide on screen
  useEffect(() => {
    const onForumState = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setForumState(next);
    };
    const onUtilitiesState = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setUtilitiesState(next);
    };
    const onSubjectToolState = (e: Event) => {
      const next = (e as CustomEvent<{ state?: MiniWidgetDisplayState }>).detail?.state;
      if (next) setSubjectToolState(next);
    };
    window.addEventListener(MINI_FORUM_STATE_EVENT, onForumState);
    window.addEventListener(MINI_UTILITIES_STATE_EVENT, onUtilitiesState);
    window.addEventListener(MINI_SUBJECT_TOOL_STATE_EVENT, onSubjectToolState);
    return () => {
      window.removeEventListener(MINI_FORUM_STATE_EVENT, onForumState);
      window.removeEventListener(MINI_UTILITIES_STATE_EVENT, onUtilitiesState);
      window.removeEventListener(MINI_SUBJECT_TOOL_STATE_EVENT, onSubjectToolState);
    };
  }, []);

  // Listen for external open/minimize/close events (Header, Sidebar, Voice OS)
  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      const detail = (e as CustomEvent<MiniPeriodicOpenDetail>)?.detail;
      const next: MiniPeriodicDisplayState =
        detail?.state === 'minimized' || detail?.state === 'closed' || detail?.state === 'open'
          ? detail.state
          : 'open';
      if (detail?.onlyIfOpen) {
        setDisplayState((prev) => {
          if (prev !== 'open') return prev;
          try {
            localStorage.setItem(MINI_PERIODIC_STATE_STORAGE_KEY, next);
          } catch {}
          window.dispatchEvent(new CustomEvent(MINI_PERIODIC_STATE_EVENT, { detail: { state: next } }));
          return next;
        });
        return;
      }
      updateDisplayState(next);

      if (typeof detail?.z === 'number') {
        const byZ = PERIODIC_ELEMENTS_118.find((el) => el.z === detail.z);
        if (byZ) {
          setSelectedZ(byZ.z);
          setCategoryFilter('all');
          setSearchQuery('');
          return;
        }
      }

      if (detail?.query && detail.query.trim()) {
        const q = normalizeLookup(detail.query);
        const exactMatch =
          PERIODIC_ELEMENTS_118.find(
            (el) =>
              String(el.z) === q ||
              normalizeLookup(el.sym) === q ||
              normalizeLookup(el.nameVi) === q ||
              normalizeLookup(el.nameEn) === q
          ) ||
          PERIODIC_ELEMENTS_118.find(
            (el) =>
              normalizeLookup(el.nameVi).includes(q) ||
              normalizeLookup(el.nameEn).includes(q) ||
              normalizeLookup(el.sym).includes(q)
          );
        if (exactMatch) {
          setSelectedZ(exactMatch.z);
          setCategoryFilter('all');
          setSearchQuery(detail.query.trim());
        } else {
          setSearchQuery(detail.query.trim());
        }
      }
    };

    window.addEventListener(MINI_PERIODIC_OPEN_EVENT, handleOpenEvent);
    return () => window.removeEventListener(MINI_PERIODIC_OPEN_EVENT, handleOpenEvent);
  }, [updateDisplayState]);

  const matchingZSet = useMemo(() => {
    const q = normalizeLookup(searchQuery);
    const set = new Set<number>();
    for (const el of PERIODIC_ELEMENTS_118) {
      const matchesCat = categoryFilter === 'all' || el.category === categoryFilter;
      if (!matchesCat) continue;
      if (!q) {
        set.add(el.z);
        continue;
      }
      const matchesQuery =
        String(el.z) === q ||
        String(el.z).includes(q) ||
        normalizeLookup(el.sym).includes(q) ||
        normalizeLookup(el.nameVi).includes(q) ||
        normalizeLookup(el.nameEn).includes(q) ||
        normalizeLookup(CATEGORY_META[el.category].labelVi).includes(q);
      if (matchesQuery) set.add(el.z);
    }
    return set;
  }, [searchQuery, categoryFilter]);

  const filteredElements = useMemo(
    () => PERIODIC_ELEMENTS_118.filter((el) => matchingZSet.has(el.z)),
    [matchingZSet]
  );

  // Auto-select top match when searching narrows results and current isn't in match
  useEffect(() => {
    if ((searchQuery.trim() || categoryFilter !== 'all') && filteredElements.length > 0) {
      if (!matchingZSet.has(selectedZ)) {
        setSelectedZ(filteredElements[0].z);
      }
    }
  }, [searchQuery, categoryFilter, filteredElements, matchingZSet, selectedZ]);

  const selectedElement: PeriodicElement118 = useMemo(
    () => PERIODIC_ELEMENTS_118.find((el) => el.z === selectedZ) || PERIODIC_ELEMENTS_118[0],
    [selectedZ]
  );

  const selectedCatMeta = CATEGORY_META[selectedElement.category];
  const hasActiveFilter = Boolean(searchQuery.trim()) || categoryFilter !== 'all';

  const openFullPeriodicSandbox = () => {
    updateDisplayState('minimized');
    navigate({
      subject: 'chemistry_sims',
      chemistryView: 'sandbox',
      chemistrySandboxTab: 'chem_future_periodic_sandbox',
      futureTab: 'chem_future_periodic_sandbox',
      tutorOpen: false
    });
  };

  if (hidden || displayState === 'closed') return null;

  // MINIMIZED: Messenger-style floating bubble neatly stacked on far-right edge without overlapping page controls
  if (displayState === 'minimized') {
    const bubblePosClass =
      subjectToolState === 'open' || utilitiesState === 'open'
        ? forumState === 'minimized'
          ? 'bottom-[calc(min(572px,calc(100dvh-160px))+190px)] right-3 sm:right-4 lg:bottom-[calc(min(572px,calc(100dvh-160px))+128px)] lg:right-5'
          : 'bottom-[calc(min(572px,calc(100dvh-160px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(572px,calc(100dvh-160px))+80px)] lg:right-5'
        : forumState === 'closed'
        ? 'bottom-[134px] right-3 sm:right-4 lg:bottom-[72px] lg:right-5'
        : forumState === 'open'
        ? 'bottom-[calc(min(450px,calc(100dvh-205px))+142px)] right-3 sm:right-4 lg:bottom-[calc(min(450px,calc(100dvh-205px))+80px)] lg:right-5'
        : 'bottom-[182px] right-3 sm:right-4 lg:bottom-[120px] lg:right-5';

    return (
      <div className={`fixed z-[86] ${bubblePosClass} flex items-center gap-1.5 select-none`}>
        <button
          type="button"
          onClick={() => updateDisplayState('closed')}
          title={isEn ? 'Turn off Mini Periodic Table' : 'Tắt Bảng Tuần Hoàn Mini'}
          aria-label={isEn ? 'Turn off Mini Periodic Table' : 'Tắt Bảng Tuần Hoàn Mini'}
          className="w-7 h-7 rounded-full bg-slate-900/90 hover:bg-rose-600 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          data-no-lift="true"
          onClick={() => updateDisplayState('open')}
          title={isEn ? 'Open Mini Periodic Table (118 Elements)' : 'Mở Bảng Tuần Hoàn Mini (118 nguyên tố)'}
          className="relative group flex items-center gap-2 pl-3 pr-3.5 py-2.5 rounded-full bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:brightness-110 text-white border border-emerald-300/60 shadow-[0_14px_34px_-8px_rgba(16,185,129,0.6)] text-xs font-extrabold cursor-pointer transition-all whitespace-nowrap"
        >
          <Atom className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">
            {isEn ? 'Periodic Table' : 'Bảng Tuần Hoàn'}
          </span>
          <span className="px-1.5 py-0.5 rounded-full bg-slate-950/35 text-[10px] font-mono font-bold tabular-nums">
            118
          </span>
        </button>
      </div>
    );
  }

  // OPEN: Floating Messenger-style Mini Periodic Table docked cleanly at far-right edge
  return (
    <aside
      aria-label={isEn ? 'Mini Periodic Table' : 'Bảng Tuần Hoàn Mini'}
      className="fixed z-[87] bottom-[134px] right-3 sm:right-4 lg:bottom-[72px] lg:right-5 w-[min(516px,calc(100vw-24px))] h-[min(556px,calc(100dvh-165px))] rounded-2xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border border-emerald-500/45 dark:border-teal-500/45 shadow-[0_24px_64px_-14px_rgba(15,23,42,0.55)] flex flex-col overflow-hidden"
    >
      {/* Top Bar */}
      <div className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <FlaskConical className="w-4 h-4 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold leading-tight truncate">
              {isEn ? 'Mini Periodic Table' : 'Bảng Tuần Hoàn Mini'}
            </div>
            <div className="text-[10px] text-emerald-100/90 truncate tabular-nums">
              {isEn
                ? `118 Elements · ${filteredElements.length} shown`
                : `118 nguyên tố · Đang hiện ${filteredElements.length}`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={openFullPeriodicSandbox}
            title={isEn ? 'Open 3D Periodic Sandbox' : 'Mở Phòng Lab Bảng Tuần Hoàn 3D'}
            className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>{isEn ? '3D Lab' : 'Lab 3D'}</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => updateDisplayState('minimized')}
            title={isEn ? 'Minimize to bubble' : 'Ẩn thành bong bóng'}
            aria-label={isEn ? 'Minimize Mini Periodic Table' : 'Thu nhỏ Bảng Tuần Hoàn'}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateDisplayState('closed')}
            title={isEn ? 'Turn off Mini Periodic Table' : 'Tắt Bảng Tuần Hoàn Mini'}
            aria-label={isEn ? 'Turn off Mini Periodic Table' : 'Tắt Bảng Tuần Hoàn Mini'}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-rose-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Search & View Switcher */}
      <div className="p-2 bg-slate-100/90 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-1.5 shrink-0">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn ? 'Search Z, symbol (Fe), or name...' : 'Tìm Z, kí hiệu (Fe), tên nguyên tố...'
              }
              className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                aria-label={isEn ? 'Clear search' : 'Xóa tìm kiếm'}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title={isEn ? '18-column Table View' : 'Dạng bảng 18 cột'}
              className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === 'grid'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Grid3X3 className="w-3 h-3" />
              <span>{isEn ? 'Grid' : 'Bảng'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              title={isEn ? 'Compact List View' : 'Danh sách chi tiết'}
              className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === 'list'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="w-3 h-3" />
              <span>{isEn ? 'List' : 'List'}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
          {CATEGORY_FILTERS.map((cat) => {
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active
                    ? 'bg-teal-600 border-teal-500 text-white'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-400/60'
                }`}
              >
                {isEn ? cat.labelEn : cat.labelVi}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area: 18-Column Grid OR Filterable List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-2 space-y-2">
        {viewMode === 'grid' ? (
          <div className="overflow-x-auto pb-1">
            <div
              className="grid gap-[2px] min-w-[432px]"
              style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
            >
              {PERIODIC_ELEMENTS_118.map((el) => {
                const isSelected = el.z === selectedElement.z;
                const isMatch = matchingZSet.has(el.z);
                const meta = CATEGORY_META[el.category];
                return (
                  <button
                    key={el.z}
                    type="button"
                    onClick={() => setSelectedZ(el.z)}
                    style={{
                      gridColumn: el.col,
                      gridRow: el.row,
                      borderColor: isSelected ? '#ffffff' : meta.borderHex
                    }}
                    title={`${el.z} · ${el.sym} · ${isEn ? el.nameEn : el.nameVi} (${el.mass})`}
                    className={`relative h-[25px] rounded-[3px] border flex flex-col items-center justify-center leading-none transition-all cursor-pointer select-none ${
                      isSelected
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 ring-2 ring-teal-400 z-10 scale-105 shadow-md'
                        : `bg-gradient-to-b ${meta.tileBg} text-white hover:brightness-125`
                    } ${hasActiveFilter && !isMatch ? 'opacity-20' : 'opacity-100'}`}
                  >
                    <span className="text-[6.5px] font-mono opacity-85 tabular-nums leading-none">
                      {el.z}
                    </span>
                    <span className="text-[9.5px] font-extrabold tracking-tight leading-none mt-[1px]">
                      {el.sym}
                    </span>
                  </button>
                );
              })}

              {/* F-block Markers in Period 6 & 7 Col 3 */}
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('lanthanide');
                  setSelectedZ(57);
                }}
                style={{ gridColumn: 3, gridRow: 6 }}
                title="Họ Lanthan (57–71)"
                className="h-[25px] rounded-[3px] border border-pink-400/55 bg-pink-950/75 text-pink-200 text-[6.5px] font-mono font-bold flex flex-col items-center justify-center leading-[1.05] cursor-pointer hover:brightness-125 tabular-nums"
              >
                <span>57–</span>
                <span>71</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('actinide');
                  setSelectedZ(89);
                }}
                style={{ gridColumn: 3, gridRow: 7 }}
                title="Họ Actinide (89–103)"
                className="h-[25px] rounded-[3px] border border-orange-400/55 bg-orange-950/75 text-orange-200 text-[6.5px] font-mono font-bold flex flex-col items-center justify-center leading-[1.05] cursor-pointer hover:brightness-125 tabular-nums"
              >
                <span>89–</span>
                <span>103</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredElements.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                {isEn ? 'No matching chemical element found.' : 'Không tìm thấy nguyên tố phù hợp.'}
              </div>
            ) : (
              filteredElements.map((el) => {
                const isSelected = el.z === selectedElement.z;
                const meta = CATEGORY_META[el.category];
                return (
                  <button
                    key={el.z}
                    type="button"
                    onClick={() => setSelectedZ(el.z)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-500 text-slate-900 dark:text-white'
                        : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-teal-400/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        style={{ borderColor: meta.borderHex }}
                        className={`w-8 h-8 rounded-md border bg-gradient-to-b ${meta.tileBg} text-white flex flex-col items-center justify-center shrink-0 leading-none`}
                      >
                        <span className="text-[7px] font-mono opacity-80 tabular-nums">{el.z}</span>
                        <span className="text-[11px] font-extrabold">{el.sym}</span>
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {isEn ? el.nameEn : el.nameVi}
                          <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                            {isEn ? el.nameVi : el.nameEn}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {el.config}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] font-mono font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                        {el.mass}
                      </div>
                      <div className="text-[9px] text-slate-400 tabular-nums">
                        CK {el.period} · N{el.group}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Selected Element Quick Detail Card */}
      <div className="p-2.5 bg-slate-50 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 space-y-1.5 shrink-0">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              style={{ borderColor: selectedCatMeta.borderHex }}
              className={`w-12 h-12 rounded-xl border-2 bg-gradient-to-b ${selectedCatMeta.tileBg} text-white flex flex-col items-center justify-center shrink-0 shadow-md`}
            >
              <span className="text-[9px] font-mono opacity-85 tabular-nums leading-none">
                {selectedElement.z}
              </span>
              <span className="text-base font-black tracking-tight leading-tight">
                {selectedElement.sym}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {isEn ? selectedElement.nameEn : selectedElement.nameVi}
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  ({isEn ? selectedElement.nameVi : selectedElement.nameEn})
                </span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                {selectedCatMeta.labelVi} · {selectedElement.state} · {isEn ? 'Block' : 'Phân lớp'}{' '}
                <span className="font-mono font-bold uppercase">{selectedElement.block}</span>
              </div>
              <div className="text-[10.5px] font-mono text-teal-700 dark:text-teal-300 font-semibold truncate">
                {selectedElement.config}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-xs font-mono font-extrabold text-slate-900 dark:text-white tabular-nums">
              {selectedElement.mass} u
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
              CK {selectedElement.period} · N{selectedElement.group}
            </div>
            <button
              type="button"
              onClick={() => setShowReactions((v) => !v)}
              className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
            >
              <Sparkles className="w-2.5 h-2.5" />
              <span>{showReactions ? (isEn ? 'Hide notes' : 'Ẩn ghi chú') : (isEn ? 'Properties' : 'Tính chất')}</span>
            </button>
          </div>
        </div>

        {/* Compact Key Properties Grid */}
        <div className="grid grid-cols-3 gap-1.5 text-[10px]">
          <div className="px-2 py-1 rounded-md bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-400">{isEn ? 'Oxidation' : 'Số oxi hóa'}</div>
            <div className="font-mono font-bold text-slate-900 dark:text-slate-100 truncate">
              {selectedElement.oxidation}
            </div>
          </div>
          <div className="px-2 py-1 rounded-md bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-400">{isEn ? 'Electroneg.' : 'Độ âm điện'}</div>
            <div className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {selectedElement.en !== null ? selectedElement.en : '—'}
            </div>
          </div>
          <div className="px-2 py-1 rounded-md bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-400">{isEn ? 'Shells' : 'Lớp e'}</div>
            <div className="font-mono font-bold text-slate-900 dark:text-slate-100 truncate tabular-nums">
              {selectedElement.shells.join('·')}
            </div>
          </div>
        </div>

        {showReactions && (
          <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[10.5px] space-y-1 text-slate-700 dark:text-slate-300 leading-snug">
            <div>
              <span className="font-bold text-teal-700 dark:text-teal-300">
                {isEn ? 'Temp (mp / bp): ' : 'Nhiệt độ (nc / sôi): '}
              </span>
              <span className="font-mono tabular-nums">
                {selectedElement.meltC !== null ? `${selectedElement.meltC}°C` : '—'} /{' '}
                {selectedElement.boilC !== null ? `${selectedElement.boilC}°C` : '—'}
              </span>
            </div>
            <div>
              <span className="font-bold text-amber-700 dark:text-amber-300">
                {isEn ? 'Chemistry: ' : 'Phản ứng: '}
              </span>
              <span>{selectedElement.reactionVi}</span>
            </div>
            <div>
              <span className="font-bold text-sky-700 dark:text-sky-300">
                {isEn ? 'Applications: ' : 'Ứng dụng: '}
              </span>
              <span>{selectedElement.applicationVi}</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
