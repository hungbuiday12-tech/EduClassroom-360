import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Atom,
  Box,
  ChevronDown,
  Compass,
  Dna,
  FlaskConical,
  Home,
  Infinity as InfinityIcon,
  Layers,
  Microscope,
  Sliders,
  Sparkles,
  Zap
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '../../context/NavigationContext';
import { useBackgroundTheme, PerformanceMode } from '../../context/BackgroundContext';
import { getPhysicsSimCounts } from '../../data/physicsDomainsData';
import { CHEMISTRY_2D_SIMS, CHEMISTRY_3D_SIMS } from '../../data/chemistryDomainsData';
import { BIOLOGY_2D_SIMS, BIOLOGY_3D_SIMS } from '../../data/biologyDomainsData';
import { MINI_PERIODIC_OPEN_EVENT } from '../../lib/miniWidgetEvents';

const PhysicsDomainsPage = lazy(() =>
  import('../physics/PhysicsDomainsPage').then((m) => ({ default: m.PhysicsDomainsPage }))
);
const PhysicsLab = lazy(() =>
  import('../physics/PhysicsLab').then((m) => ({ default: m.PhysicsLab }))
);
const SubjectProLabsPanel = lazy(() =>
  import('../future/SubjectProLabsPanel').then((m) => ({ default: m.SubjectProLabsPanel }))
);
const ChemistrySimulationsPage = lazy(() =>
  import('../chemistry/ChemistrySimulationsPage').then((m) => ({ default: m.ChemistrySimulationsPage }))
);
const BiologySimulationsPage = lazy(() =>
  import('../biology/BiologySimulationsPage').then((m) => ({ default: m.BiologySimulationsPage }))
);
const InfiniteStemCanvas = lazy(() =>
  import('../future/InfiniteStemCanvas').then((m) => ({ default: m.InfiniteStemCanvas }))
);

interface BoxKhtnWorkspaceProps {
  onBack?: () => void;
  onEarnXP?: (xp: number) => void;
}

type KhtnSubjectTab = 'physics' | 'chemistry' | 'biology' | 'canvas';
type KhtnPhysicsMode = 'domains' | 'sim2d' | 'sim3d' | 'pro_labs';

const KhtnHeroAtomEmblem: React.FC<{ perfMode: PerformanceMode }> = ({ perfMode }) => {
  const isSmooth = perfMode === 'smooth';
  return (
    <svg
      viewBox="0 0 112 96"
      className="hidden md:block w-24 h-20 lg:w-28 lg:h-24 shrink-0 select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="khtn-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="1" />
          <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g
        style={{ transformOrigin: '56px 48px' }}
        className={isSmooth ? '' : 'animate-[orbit-spin_18s_linear_infinite]'}
      >
        <ellipse
          cx="56"
          cy="48"
          rx="42"
          ry="16"
          transform="rotate(-34 56 48)"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.6"
          opacity="0.85"
        />
        <circle cx="24" cy="30" r="3" fill="#f59e0b" />
      </g>
      <g
        style={{ transformOrigin: '56px 48px' }}
        className={isSmooth ? '' : 'animate-[orbit-spin_14s_linear_infinite_reverse]'}
      >
        <ellipse
          cx="56"
          cy="48"
          rx="42"
          ry="16"
          transform="rotate(34 56 48)"
          fill="none"
          stroke="#0284c7"
          strokeWidth="1.4"
          opacity="0.78"
        />
        <circle cx="88" cy="66" r="2.6" fill="#34d399" />
      </g>
      <circle cx="56" cy="48" r="14" fill="url(#khtn-core-glow)" />
      <circle cx="56" cy="48" r="5" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.5" />
    </svg>
  );
};

export const BoxKhtnWorkspace: React.FC<BoxKhtnWorkspaceProps> = ({ onBack, onEarnXP }) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { location, navigate, goBack, goClassroom } = useNavigation();
  const { perfMode, openGraphicsModal } = useBackgroundTheme();

  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const quickMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isQuickMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (quickMenuRef.current && !quickMenuRef.current.contains(e.target as Node)) {
        setIsQuickMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [isQuickMenuOpen]);

  const activeSubject: KhtnSubjectTab =
    location.khtnSubject === 'chemistry' ||
    location.khtnSubject === 'biology' ||
    location.khtnSubject === 'canvas'
      ? location.khtnSubject
      : 'physics';

  const physicsMode: KhtnPhysicsMode =
    location.khtnPhysicsMode === 'sim2d' ||
    location.khtnPhysicsMode === 'sim3d' ||
    location.khtnPhysicsMode === 'pro_labs'
      ? location.khtnPhysicsMode
      : 'domains';
  const chemMode: 'sims' | 'pro_labs' = location.khtnChemMode === 'pro_labs' ? 'pro_labs' : 'sims';
  const bioMode: 'sims' | 'pro_labs' = location.khtnBioMode === 'pro_labs' ? 'pro_labs' : 'sims';

  const physicsCounts = getPhysicsSimCounts();
  const chemCount = CHEMISTRY_2D_SIMS.length + CHEMISTRY_3D_SIMS.length;
  const bioCount = BIOLOGY_2D_SIMS.length + BIOLOGY_3D_SIMS.length;

  const switchSubject = (subj: KhtnSubjectTab) => {
    if (subj === 'physics') {
      navigate({
        subject: 'khtn_box',
        khtnSubject: 'physics',
        khtnPhysicsMode: physicsMode,
        ...(physicsMode === 'sim2d'
          ? { physicsView: 'sim2d_hub' }
          : physicsMode === 'sim3d'
          ? { physicsView: 'sim3d_hub' }
          : physicsMode === 'pro_labs'
          ? { physicsView: 'pro_labs' }
          : { physicsView: 'catalog' })
      });
    } else if (subj === 'chemistry') {
      navigate({
        subject: 'khtn_box',
        khtnSubject: 'chemistry',
        khtnChemMode: chemMode,
        chemistryView:
          location.chemistryView === 'catalog' || location.chemistryView === 'lecture'
            ? 'sim2d_hub'
            : location.chemistryView
      });
    } else if (subj === 'biology') {
      navigate({
        subject: 'khtn_box',
        khtnSubject: 'biology',
        khtnBioMode: bioMode,
        biologyView:
          location.biologyView === 'catalog' || location.biologyView === 'lecture'
            ? 'sim2d_hub'
            : location.biologyView
      });
    } else {
      navigate({
        subject: 'khtn_box',
        khtnSubject: 'canvas'
      });
    }
  };

  const setPhysicsMode = (mode: KhtnPhysicsMode) => {
    navigate({
      subject: 'khtn_box',
      khtnSubject: 'physics',
      khtnPhysicsMode: mode,
      physicsView:
        mode === 'sim2d'
          ? 'sim2d_hub'
          : mode === 'sim3d'
          ? 'sim3d_hub'
          : mode === 'pro_labs'
          ? 'pro_labs'
          : 'catalog'
    });
  };

  const quickLabsBySubject: Record<
    'physics' | 'chemistry' | 'biology' | 'canvas',
    { id: string; label: string; onClick: () => void }[]
  > = {
    physics: [
      {
        id: 'mega',
        label: '30 Đại Công Trình Vật Lí 3D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'physics',
            khtnPhysicsMode: 'pro_labs',
            physicsView: 'pro_labs',
            futureTab: 'megastructures'
          })
      },
      {
        id: 'whatif',
        label: 'What-If & Hệ Mặt Trời 3D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'physics',
            khtnPhysicsMode: 'pro_labs',
            physicsView: 'pro_labs',
            futureTab: 'what_if_physics_3d'
          })
      },
      {
        id: 'dualhand',
        label: 'Hạt GPU 2 Tay & FFT 3D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'physics',
            khtnPhysicsMode: 'pro_labs',
            physicsView: 'pro_labs',
            futureTab: 'dual_hand_sandbox'
          })
      },
      {
        id: 'circuit',
        label: 'Mạch & Oscilloscope 3D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'physics',
            khtnPhysicsMode: 'pro_labs',
            physicsView: 'pro_labs',
            futureTab: 'circuit_oscilloscope_sandbox'
          })
      },
      {
        id: 'wind',
        label: 'Hầm Gió · Kiến Tạo · Âm Học',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'physics',
            khtnPhysicsMode: 'pro_labs',
            physicsView: 'pro_labs',
            futureTab: 'wind_tunnel_fluid_sandbox'
          })
      }
    ],
    chemistry: [
      {
        id: 'periodic3d',
        label: 'Bảng Tuần Hoàn 3D Tương Lai',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'chemistry',
            khtnChemMode: 'sims',
            chemistryView: 'sandbox',
            chemistrySandboxTab: 'chem_future_periodic_sandbox',
            futureTab: 'chem_future_periodic_sandbox'
          })
      },
      {
        id: 'organic',
        label: 'Tổng Hợp Hữu Cơ 3D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'chemistry',
            khtnChemMode: 'sims',
            chemistryView: 'sandbox',
            chemistrySandboxTab: 'organic_synthesis_sandbox',
            futureTab: 'organic_synthesis_sandbox'
          })
      },
      {
        id: 'chem_buret',
        label: 'Thí Nghiệm Hóa Ảo 3D (Buret)',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'chemistry',
            khtnChemMode: 'sims',
            chemistryView: 'sandbox',
            chemistrySandboxTab: 'chem_free_research_3d',
            futureTab: 'chem_free_research_3d'
          })
      },
      {
        id: 'chem_pro_labs',
        label: '4 Studio Hóa Học 3D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'chemistry',
            khtnChemMode: 'pro_labs',
            futureTab: 'chem_free_research_3d'
          })
      }
    ],
    biology: [
      {
        id: 'human_anat',
        label: 'Giải phẫu Người 3D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'biology',
            khtnBioMode: 'sims',
            biologyView: 'sandbox',
            biologySandboxTab: 'bio_anatomy_explorer_3d',
            futureTab: 'bio_anatomy_explorer_3d'
          })
      },
      {
        id: 'animal_anat',
        label: 'Giải phẫu Động vật 3D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'biology',
            khtnBioMode: 'sims',
            biologyView: 'sandbox',
            biologySandboxTab: 'bio_animal_anatomy_3d',
            futureTab: 'bio_animal_anatomy_3d'
          })
      },
      {
        id: 'immune',
        label: 'Miễn Dịch Tế Bào 3D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'biology',
            khtnBioMode: 'sims',
            biologyView: 'sandbox',
            biologySandboxTab: 'immune_pathogen_sandbox',
            futureTab: 'immune_pathogen_sandbox'
          })
      },
      {
        id: 'bio_pro_labs',
        label: '6 Studio Sinh Học 3D/4D',
        onClick: () =>
          navigate({
            subject: 'khtn_box',
            khtnSubject: 'biology',
            khtnBioMode: 'pro_labs',
            futureTab: 'bio_anatomy_explorer_3d'
          })
      }
    ],
    canvas: []
  };

  const quickLabs = quickLabsBySubject[activeSubject];
  const quickMenuLabel =
    activeSubject === 'physics'
      ? isEn
        ? 'Physics Labs'
        : 'Lab Vật lí'
      : activeSubject === 'chemistry'
      ? isEn
        ? 'Chemistry Labs'
        : 'Lab Hóa học'
      : activeSubject === 'biology'
      ? isEn
        ? 'Biology Labs'
        : 'Lab Sinh học'
      : isEn
      ? 'Subject Labs'
      : 'Lab chuyên môn';

  return (
    <div className="space-y-4 pb-10">
      {/* Emerald Hero Banner · Box KHTN */}
      <section className="relative overflow-visible rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-white via-emerald-50/60 to-sky-50/70 dark:from-slate-950/92 dark:via-emerald-950/28 dark:to-sky-950/45 backdrop-blur-md p-4 sm:p-6 shadow-[0_18px_46px_-22px_rgba(16,185,129,0.35)] space-y-4">
        {/* Top Row: Back, Home, Graphics Tier & Subject Quick Labs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBack || goBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700/90 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isEn ? 'Back' : 'Quay lại'}</span>
            </button>

            <button
              type="button"
              onClick={goClassroom}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700/90 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{isEn ? 'Home' : 'Trang chủ'}</span>
            </button>

            <button
              type="button"
              onClick={openGraphicsModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-emerald-500/45 bg-emerald-50/90 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 hover:border-emerald-400 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span>
                {isEn ? 'Graphics:' : 'Đồ họa:'}{' '}
                {perfMode === 'ultra' ? 'Ultra' : perfMode === 'balanced' ? (isEn ? 'Balanced' : 'Cân bằng') : isEn ? 'Smooth' : 'Mượt'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeSubject === 'chemistry' && (
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent(MINI_PERIODIC_OPEN_EVENT, { detail: { state: 'open' } }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-teal-500/45 bg-teal-50/90 dark:bg-teal-950/70 text-teal-700 dark:text-teal-200 hover:border-teal-400 cursor-pointer whitespace-nowrap"
              >
                <Atom className="w-3.5 h-3.5" />
                <span>{isEn ? 'Periodic 118' : 'Tuần hoàn 118'}</span>
              </button>
            )}

            {quickLabs.length > 0 && (
              <div className="relative" ref={quickMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsQuickMenuOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                    isQuickMenuOpen
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-slate-900/95 dark:bg-slate-900/90 border-slate-700 text-white hover:border-emerald-400/70'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{quickMenuLabel}</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                </button>

                {isQuickMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-[min(300px,calc(100vw-24px))] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-2 z-50 space-y-1">
                    <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      {quickMenuLabel}
                    </div>
                    {quickLabs.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setIsQuickMenuOpen(false);
                          item.onClick();
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                      >
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Hero Title + Description + Orbiting Atom Emblem */}
        <div className="flex items-center justify-between gap-6">
          <div className="space-y-2 max-w-4xl min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0" />
              <span>
                {isEn
                  ? 'Box KHTN · Unified Physics, Chemistry & Biology Simulation Hub'
                  : 'Box KHTN · Không Gian Mô Phỏng Hợp Nhất Lí · Hóa · Sinh'}
              </span>
            </h1>
            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
              {isEn
                ? 'Pure hands-on simulation & virtual experiment hub (no textbook clutter): 2D/3D Physics, Chemistry & Biology Labs, all 24 KHTN 3D/4D Studios, 30 Megastructures, 118-Element Periodic Table, 3D Human & Animal Anatomy, and the Infinite STEM Canvas.'
                : 'Không gian thuần mô phỏng & thí nghiệm thực hành (không bài giảng): hội tụ toàn bộ Lab 2D/3D Vật lí · Hóa học · Sinh học, trọn bộ 24 Studio 3D/4D KHTN, 30 Đại Công Trình, Bảng tuần hoàn 118 nguyên tố, Giải phẫu Người & Động vật 3D và Bảng Vô Cực.'}
            </p>
          </div>

          <KhtnHeroAtomEmblem perfMode={perfMode} />
        </div>

        {/* 4 Rich Subject Tab Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => switchSubject('physics')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeSubject === 'physics'
                ? 'bg-gradient-to-r from-sky-600 via-blue-600 to-sky-500 border-sky-300/70 text-white shadow-lg shadow-sky-500/25'
                : 'bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-800/85 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Zap className={`w-4 h-4 shrink-0 ${activeSubject === 'physics' ? 'text-amber-300' : 'text-amber-500'}`} />
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {isEn ? '1. Physics (2D/3D & Studio)' : '1. Vật lí (2D/3D & Studio)'}
              </div>
              <div className={`text-[11px] truncate ${activeSubject === 'physics' ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {isEn ? `${physicsCounts.total} sims · 14 Studios · 30 Mega` : `${physicsCounts.total} mô phỏng · 14 Studio · 30ĐCT`}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => switchSubject('chemistry')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeSubject === 'chemistry'
                ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 border-emerald-300/70 text-white shadow-lg shadow-emerald-500/25'
                : 'bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-800/85 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
            }`}
          >
            <FlaskConical className={`w-4 h-4 shrink-0 ${activeSubject === 'chemistry' ? 'text-emerald-100' : 'text-emerald-500'}`} />
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {isEn ? '2. Chemistry (2D/3D & 118)' : '2. Hóa học (2D/3D & 118)'}
              </div>
              <div className={`text-[11px] truncate ${activeSubject === 'chemistry' ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {isEn ? `${chemCount} sims · VSEPR · Burette · 4 Studio` : `${chemCount} mô phỏng · VSEPR · Buret · 4 Studio`}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => switchSubject('biology')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeSubject === 'biology'
                ? 'bg-gradient-to-r from-teal-600 via-cyan-600 to-teal-500 border-teal-300/70 text-white shadow-lg shadow-teal-500/25'
                : 'bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-800/85 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Dna className={`w-4 h-4 shrink-0 ${activeSubject === 'biology' ? 'text-cyan-100' : 'text-teal-500'}`} />
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {isEn ? '3. Biology (2D/3D/4D)' : '3. Sinh học (2D/3D/4D)'}
              </div>
              <div className={`text-[11px] truncate ${activeSubject === 'biology' ? 'text-cyan-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {isEn ? `${bioCount} sims · Human & Animal 3D` : `${bioCount} mô phỏng · Giải phẫu Người & ĐV`}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => switchSubject('canvas')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeSubject === 'canvas'
                ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 border-indigo-300/70 text-white shadow-lg shadow-indigo-500/25'
                : 'bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-800/85 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
            }`}
          >
            <InfinityIcon className={`w-4 h-4 shrink-0 ${activeSubject === 'canvas' ? 'text-violet-100' : 'text-violet-500'}`} />
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {isEn ? '4. Infinite STEM Canvas' : '4. Bảng Vô Cực KHTN'}
              </div>
              <div className={`text-[11px] truncate ${activeSubject === 'canvas' ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {isEn ? 'Formula Maps · Graphs · 3D Shapes' : 'Sơ đồ Công thức · Đồ thị · Khối 3D'}
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Sub-mode Strip (Sleek Pill Row Below Banner) */}
      {activeSubject !== 'canvas' && (
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5">
          {activeSubject === 'physics' &&
            [
              { id: 'domains' as const, label: isEn ? 'All Domains 2D/3D' : 'Tổng hợp Lĩnh vực 2D/3D', icon: <Compass className="w-3.5 h-3.5" /> },
              { id: 'sim2d' as const, label: isEn ? `2D Workbench (${physicsCounts.count2D})` : `Xưởng 2D (${physicsCounts.count2D})`, icon: <Zap className="w-3.5 h-3.5" /> },
              { id: 'sim3d' as const, label: isEn ? `3D Workbench (${physicsCounts.count3D})` : `Xưởng 3D (${physicsCounts.count3D})`, icon: <Box className="w-3.5 h-3.5" /> },
              { id: 'pro_labs' as const, label: isEn ? '14 Studio 3D & 30 Megastructures' : '14 Studio 3D & 30 Đại Công Trình', icon: <Layers className="w-3.5 h-3.5" /> }
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPhysicsMode(m.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                  physicsMode === m.id
                    ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-white/95 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-amber-400/60'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            ))}

          {activeSubject === 'chemistry' && (
            <>
              <button
                type="button"
                onClick={() =>
                  navigate({ subject: 'khtn_box', khtnSubject: 'chemistry', khtnChemMode: 'sims', chemistryView: 'sim2d_hub' })
                }
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                  chemMode === 'sims'
                    ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'bg-white/95 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-emerald-400/60'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{isEn ? '2D · 3D · Sandboxes' : 'Mô phỏng 2D · 3D · Sandbox'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate({ subject: 'khtn_box', khtnSubject: 'chemistry', khtnChemMode: 'pro_labs', futureTab: 'chem_free_research_3d' })
                }
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                  chemMode === 'pro_labs'
                    ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'bg-white/95 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-emerald-400/60'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isEn ? '4 Chemistry 3D Studios' : '4 Studio Hóa Học 3D'}</span>
              </button>
            </>
          )}

          {activeSubject === 'biology' && (
            <>
              <button
                type="button"
                onClick={() =>
                  navigate({ subject: 'khtn_box', khtnSubject: 'biology', khtnBioMode: 'sims', biologyView: 'sim2d_hub' })
                }
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                  bioMode === 'sims'
                    ? 'bg-teal-500 border-teal-300 text-slate-950 shadow-md shadow-teal-500/20'
                    : 'bg-white/95 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-teal-400/60'
                }`}
              >
                <Microscope className="w-3.5 h-3.5" />
                <span>{isEn ? '2D · 3D · Anatomy' : 'Mô phỏng 2D · 3D · Giải phẫu'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate({ subject: 'khtn_box', khtnSubject: 'biology', khtnBioMode: 'pro_labs', futureTab: 'bio_anatomy_explorer_3d' })
                }
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                  bioMode === 'pro_labs'
                    ? 'bg-teal-500 border-teal-300 text-slate-950 shadow-md shadow-teal-500/20'
                    : 'bg-white/95 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-teal-400/60'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isEn ? '6 Biology 3D/4D Studios' : '6 Studio Sinh Học 3D/4D'}</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Embedded Subject Simulation & Virtual Lab Engine */}
      <Suspense
        fallback={
          <div className="min-h-[38vh] flex items-center justify-center text-xs font-medium text-slate-500 dark:text-slate-300">
            {isEn ? 'Loading Natural Sciences studio...' : 'Đang nạp phòng thí nghiệm KHTN...'}
          </div>
        }
      >
        {activeSubject === 'physics' && physicsMode === 'domains' && (
          <PhysicsDomainsPage onBack={onBack || goBack} onEarnXP={onEarnXP} />
        )}
        {activeSubject === 'physics' && physicsMode === 'pro_labs' && (
          <SubjectProLabsPanel
            subjectZone="physics"
            onEarnXP={onEarnXP}
            titleVi="Studio Vật Lí 3D & 30 Đại Công Trình"
            titleEn="Physics 3D Studios & 30 Megastructures"
          />
        )}
        {activeSubject === 'physics' && (physicsMode === 'sim2d' || physicsMode === 'sim3d') && (
          <PhysicsLab onBack={onBack || goBack} onScoreEarned={onEarnXP} />
        )}

        {activeSubject === 'chemistry' && chemMode === 'sims' && (
          <ChemistrySimulationsPage onBack={onBack || goBack} onEarnXP={onEarnXP} />
        )}
        {activeSubject === 'chemistry' && chemMode === 'pro_labs' && (
          <SubjectProLabsPanel
            subjectZone="chemistry"
            onEarnXP={onEarnXP}
            titleVi="Studio Hóa Học 3D"
            titleEn="Chemistry 3D Studios"
          />
        )}

        {activeSubject === 'biology' && bioMode === 'sims' && (
          <BiologySimulationsPage onBack={onBack || goBack} onEarnXP={onEarnXP} />
        )}
        {activeSubject === 'biology' && bioMode === 'pro_labs' && (
          <SubjectProLabsPanel
            subjectZone="biology"
            onEarnXP={onEarnXP}
            titleVi="Studio Sinh Học 3D/4D"
            titleEn="Biology 3D/4D Studios"
          />
        )}

        {activeSubject === 'canvas' && <InfiniteStemCanvas language={language} variant="khtn" />}
      </Suspense>
    </div>
  );
};
