import React, { Suspense, lazy } from 'react';
import {
  ArrowLeft,
  Atom,
  Box,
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

const KhtnHeaderArt: React.FC<{
  activeSubject: KhtnSubjectTab;
  perfMode: PerformanceMode;
}> = ({ activeSubject, perfMode }) => {
  const isUltra = perfMode === 'ultra';
  const isBalanced = perfMode === 'balanced';

  const primary =
    activeSubject === 'physics'
      ? '#38bdf8'
      : activeSubject === 'chemistry'
      ? '#34d399'
      : activeSubject === 'canvas'
      ? '#a78bfa'
      : '#2dd4bf';
  const secondary =
    activeSubject === 'physics'
      ? '#fbbf24'
      : activeSubject === 'chemistry'
      ? '#a78bfa'
      : activeSubject === 'canvas'
      ? '#34d399'
      : '#38bdf8';

  return (
    <svg viewBox="0 0 180 112" className="hidden md:block w-40 h-24 shrink-0 select-none" aria-hidden="true">
      <g
        style={{ transformOrigin: '90px 56px' }}
        className={isUltra ? 'animate-[orbit-spin_10s_linear_infinite]' : isBalanced ? 'animate-[orbit-spin_20s_linear_infinite]' : ''}
      >
        <ellipse
          cx="90"
          cy="56"
          rx="68"
          ry="24"
          transform="rotate(-18 90 56)"
          fill="none"
          stroke={primary}
          strokeWidth="1.6"
          strokeDasharray={isUltra ? '8 5' : undefined}
          opacity="0.85"
        />
        <circle cx="154" cy="36" r="3.4" fill={primary} />
      </g>
      <g
        style={{ transformOrigin: '90px 56px' }}
        className={isUltra ? 'animate-[orbit-spin_14s_linear_infinite_reverse]' : ''}
      >
        <ellipse
          cx="90"
          cy="56"
          rx="68"
          ry="24"
          transform="rotate(22 90 56)"
          fill="none"
          stroke={secondary}
          strokeWidth="1.4"
          opacity="0.7"
        />
        <circle cx="28" cy="32" r="3" fill={secondary} />
      </g>
      <circle cx="90" cy="56" r={isUltra ? 13 : 10} fill={primary} fillOpacity="0.22" stroke={primary} strokeWidth="1.8" />
      <circle cx="90" cy="56" r="4.5" fill="#f8fafc" />
    </svg>
  );
};

export const BoxKhtnWorkspace: React.FC<BoxKhtnWorkspaceProps> = ({ onBack, onEarnXP }) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { location, navigate, goBack, goClassroom } = useNavigation();
  const { perfMode, openGraphicsModal } = useBackgroundTheme();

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

  const isUltra = perfMode === 'ultra';
  const isBalanced = perfMode === 'balanced';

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

  return (
    <div className="space-y-5 pb-12">
      {/* Tier-Animated KHTN Command Deck */}
      <section
        className={`relative overflow-hidden rounded-[6px] border p-4 sm:p-5 space-y-4 ${
          isUltra
            ? 'sci-frame sci-scan-bar bg-gradient-to-br from-slate-900/95 via-emerald-950/75 to-cyan-950/90 backdrop-blur-md border-emerald-400/50 shadow-[0_20px_56px_-20px_rgba(16,185,129,0.5)] text-white'
            : isBalanced
            ? 'bg-gradient-to-br from-white via-emerald-50/70 to-sky-50/70 dark:from-slate-900/95 dark:via-emerald-950/45 dark:to-slate-900/95 border-emerald-300 dark:border-emerald-500/40 shadow-sm'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-xs'
        }`}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onBack || goBack}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                  isUltra
                    ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isEn ? 'Back' : 'Quay lại'}</span>
              </button>
              <button
                type="button"
                onClick={goClassroom}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[3px] text-xs font-medium border cursor-pointer whitespace-nowrap ${
                  isUltra
                    ? 'bg-white/10 hover:bg-white/20 border-white/20 text-slate-100'
                    : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>{isEn ? 'Classroom' : 'Trang chủ'}</span>
              </button>
              <button
                type="button"
                onClick={openGraphicsModal}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[3px] text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                  isUltra
                    ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-300/50 text-emerald-200'
                    : 'bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>
                  {isEn ? 'Tier:' : 'Đồ họa:'}{' '}
                  {perfMode === 'ultra' ? 'Ultra' : perfMode === 'balanced' ? (isEn ? 'Balanced' : 'Cân bằng') : isEn ? 'Smooth' : 'Mượt'}
                </span>
              </button>
              {activeSubject === 'chemistry' && (
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent(MINI_PERIODIC_OPEN_EVENT, { detail: { state: 'open' } }))
                  }
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[3px] text-xs font-bold bg-teal-600 hover:bg-teal-500 border border-teal-400/60 text-white cursor-pointer whitespace-nowrap"
                >
                  <Atom className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Mini Periodic 118' : 'Bảng Tuần Hoàn Mini'}</span>
                </button>
              )}
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>
                {isEn
                  ? 'Box KHTN · Unified Natural Sciences 2D/3D/4D Simulation Box (Physics · Chemistry · Biology)'
                  : 'Box KHTN · Không Gian Mô Phỏng Hợp Nhất Lí · Hóa · Sinh'}
              </span>
            </h1>
            <p className={`text-xs sm:text-sm max-w-3xl ${isUltra ? 'text-slate-200/90' : 'text-slate-600 dark:text-slate-300'}`}>
              {isEn
                ? '100% hands-on simulation studio (no lectures): every Physics/Chemistry/Biology 2D & 3D lab, all 24 KHTN 3D/4D studios, 30 Megastructures, 118-element Periodic Lab, Human & Animal 3D Anatomy, and the Infinite KHTN Canvas.'
                : 'Không gian thuần mô phỏng & thí nghiệm thực hành (không bài giảng): hội tụ toàn bộ Lab 2D/3D Vật lí · Hóa học · Sinh học, trọn bộ 24 Studio 3D/4D KHTN, 30 Đại Công Trình, Bảng tuần hoàn 118 nguyên tố, Giải phẫu Người & Động vật 3D và Bảng Vô Cực.'}
            </p>
          </div>

          <KhtnHeaderArt activeSubject={activeSubject} perfMode={perfMode} />
        </div>

        {/* 4 Subject / Workspace Switcher Cards */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => switchSubject('physics')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[4px] border text-left transition-all cursor-pointer ${
              activeSubject === 'physics'
                ? 'bg-gradient-to-r from-sky-600 to-blue-600 border-sky-300 text-white shadow-sm'
                : isUltra
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:border-sky-400 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Zap className={`w-4 h-4 shrink-0 ${activeSubject === 'physics' ? 'text-amber-300' : 'text-amber-500'}`} />
              <span className="min-w-0">
                <span className="block text-xs font-extrabold truncate">1. Vật lí (2D/3D &amp; Studio)</span>
                <span className="block text-[10px] opacity-80 tabular-nums">
                  {physicsCounts.total} mô phỏng · 14 Studio · 30ĐCT
                </span>
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchSubject('chemistry')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[4px] border text-left transition-all cursor-pointer ${
              activeSubject === 'chemistry'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-300 text-white shadow-sm'
                : isUltra
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:border-emerald-400 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <FlaskConical className={`w-4 h-4 shrink-0 ${activeSubject === 'chemistry' ? 'text-emerald-200' : 'text-emerald-500'}`} />
              <span className="min-w-0">
                <span className="block text-xs font-extrabold truncate">2. Hóa học (2D/3D &amp; 118)</span>
                <span className="block text-[10px] opacity-80 tabular-nums">
                  {chemCount} mô phỏng · VSEPR · Buret · 4 Studio
                </span>
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchSubject('biology')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[4px] border text-left transition-all cursor-pointer ${
              activeSubject === 'biology'
                ? 'bg-gradient-to-r from-teal-600 to-cyan-600 border-teal-300 text-white shadow-sm'
                : isUltra
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:border-teal-400 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Dna className={`w-4 h-4 shrink-0 ${activeSubject === 'biology' ? 'text-cyan-200' : 'text-teal-500'}`} />
              <span className="min-w-0">
                <span className="block text-xs font-extrabold truncate">3. Sinh học (2D/3D/4D)</span>
                <span className="block text-[10px] opacity-80 tabular-nums">
                  {bioCount} mô phỏng · Giải phẫu Người &amp; ĐV
                </span>
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchSubject('canvas')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[4px] border text-left transition-all cursor-pointer ${
              activeSubject === 'canvas'
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 border-violet-300 text-white shadow-sm'
                : isUltra
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:border-violet-400 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <InfinityIcon className={`w-4 h-4 shrink-0 ${activeSubject === 'canvas' ? 'text-amber-300' : 'text-violet-500'}`} />
              <span className="min-w-0">
                <span className="block text-xs font-extrabold truncate">4. Bảng Vô Cực KHTN</span>
                <span className="block text-[10px] opacity-80">
                  Sơ đồ Công thức · Đồ thị · Khối 3D
                </span>
              </span>
            </span>
          </button>
        </div>

        {/* Sub-mode Bar (Lecture-Free) + Quick KHTN Virtual Lab Shortcuts */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-400/20">
          {activeSubject === 'physics' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'domains' as const, label: isEn ? 'Physics 2D/3D Domains' : 'Tổng hợp Lĩnh vực 2D/3D', icon: <Compass className="w-3.5 h-3.5" /> },
                { id: 'sim2d' as const, label: isEn ? `2D Workbench (${physicsCounts.count2D})` : `Xưởng 2D (${physicsCounts.count2D})`, icon: <Zap className="w-3.5 h-3.5" /> },
                { id: 'sim3d' as const, label: isEn ? `3D Workbench (${physicsCounts.count3D})` : `Xưởng 3D (${physicsCounts.count3D})`, icon: <Box className="w-3.5 h-3.5" /> },
                { id: 'pro_labs' as const, label: isEn ? '14 Studio 3D & 30 Megastructures' : '14 Studio 3D & 30 Đại Công Trình', icon: <Layers className="w-3.5 h-3.5" /> }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPhysicsMode(m.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                    physicsMode === m.id
                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                      : isUltra
                      ? 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-100'
                      : 'bg-white/80 dark:bg-slate-800/90 hover:border-sky-400 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          )}

          {activeSubject === 'chemistry' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  navigate({ subject: 'khtn_box', khtnSubject: 'chemistry', khtnChemMode: 'sims', chemistryView: 'sim2d_hub' })
                }
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-bold border cursor-pointer whitespace-nowrap ${
                  chemMode === 'sims'
                    ? 'bg-emerald-500 border-emerald-300 text-white'
                    : isUltra
                    ? 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-100'
                    : 'bg-white/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{isEn ? 'All Chemistry 2D · 3D · Sandboxes' : 'Toàn bộ Mô phỏng 2D · 3D · Sandbox Hóa'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate({ subject: 'khtn_box', khtnSubject: 'chemistry', khtnChemMode: 'pro_labs', futureTab: 'chem_free_research_3d' })
                }
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-bold border cursor-pointer whitespace-nowrap ${
                  chemMode === 'pro_labs'
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : isUltra
                    ? 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-100'
                    : 'bg-white/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isEn ? '4 Chemistry 3D Studios' : '4 Studio Hóa Học 3D (Buret · VSEPR · 118)'}</span>
              </button>
            </div>
          )}

          {activeSubject === 'biology' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  navigate({ subject: 'khtn_box', khtnSubject: 'biology', khtnBioMode: 'sims', biologyView: 'sim2d_hub' })
                }
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-bold border cursor-pointer whitespace-nowrap ${
                  bioMode === 'sims'
                    ? 'bg-teal-500 border-teal-300 text-white'
                    : isUltra
                    ? 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-100'
                    : 'bg-white/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Microscope className="w-3.5 h-3.5" />
                <span>{isEn ? 'All Biology 2D · 3D · Anatomy 3D' : 'Toàn bộ Mô phỏng 2D · 3D · Giải phẫu Sinh'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate({ subject: 'khtn_box', khtnSubject: 'biology', khtnBioMode: 'pro_labs', futureTab: 'bio_anatomy_explorer_3d' })
                }
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-bold border cursor-pointer whitespace-nowrap ${
                  bioMode === 'pro_labs'
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : isUltra
                    ? 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-100'
                    : 'bg-white/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isEn ? '6 Biology 3D/4D Studios' : '6 Studio Sinh Học (Nanobot 4D · Giải phẫu 3D)'}</span>
              </button>
            </div>
          )}

          {activeSubject === 'canvas' && (
            <div className="text-xs font-medium opacity-90">
              {isEn
                ? 'Infinite STEM Canvas: connect formulas, live parameter graphs, 3D solids, and experimental notes.'
                : 'Bảng Vô Cực KHTN: kéo thả tự do thẻ công thức, đồ thị tham số trực tiếp, khối 3D và ghi chú thực nghiệm.'}
            </div>
          )}

          {/* Flagship Cross-Discipline Virtual Lab Jump Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'physics',
                  khtnPhysicsMode: 'pro_labs',
                  physicsView: 'pro_labs',
                  futureTab: 'megastructures'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/45 font-bold text-indigo-700 dark:text-indigo-200 cursor-pointer whitespace-nowrap"
            >
              30 Đại Công Trình
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'physics',
                  khtnPhysicsMode: 'pro_labs',
                  physicsView: 'pro_labs',
                  futureTab: 'what_if_physics_3d'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/45 font-bold text-amber-700 dark:text-amber-200 cursor-pointer whitespace-nowrap"
            >
              What-If &amp; Hệ Mặt Trời 3D
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'physics',
                  khtnPhysicsMode: 'pro_labs',
                  physicsView: 'pro_labs',
                  futureTab: 'dual_hand_sandbox'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 font-bold text-sky-700 dark:text-sky-200 cursor-pointer whitespace-nowrap"
            >
              Hạt GPU 2 Tay &amp; FFT 3D
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'chemistry',
                  khtnChemMode: 'sims',
                  chemistryView: 'sandbox',
                  chemistrySandboxTab: 'chem_future_periodic_sandbox',
                  futureTab: 'chem_future_periodic_sandbox'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/45 font-bold text-emerald-700 dark:text-emerald-200 cursor-pointer whitespace-nowrap"
            >
              Bảng Tuần Hoàn 3D
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'biology',
                  khtnBioMode: 'sims',
                  biologyView: 'sandbox',
                  biologySandboxTab: 'bio_anatomy_explorer_3d',
                  futureTab: 'bio_anatomy_explorer_3d'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-teal-500/20 hover:bg-teal-500/35 border border-teal-400/45 font-bold text-teal-700 dark:text-teal-200 cursor-pointer whitespace-nowrap"
            >
              Giải phẫu Người 3D
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'biology',
                  khtnBioMode: 'sims',
                  biologyView: 'sandbox',
                  biologySandboxTab: 'bio_animal_anatomy_3d',
                  futureTab: 'bio_animal_anatomy_3d'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 font-bold text-cyan-700 dark:text-cyan-200 cursor-pointer whitespace-nowrap"
            >
              Giải phẫu Động vật 3D
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'physics',
                  khtnPhysicsMode: 'pro_labs',
                  physicsView: 'pro_labs',
                  futureTab: 'circuit_oscilloscope_sandbox'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 font-bold text-sky-700 dark:text-sky-200 cursor-pointer whitespace-nowrap"
            >
              Mạch &amp; Oscilloscope
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'physics',
                  khtnPhysicsMode: 'pro_labs',
                  physicsView: 'pro_labs',
                  futureTab: 'wind_tunnel_fluid_sandbox'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-orange-500/20 hover:bg-orange-500/35 border border-orange-400/45 font-bold text-orange-700 dark:text-orange-200 cursor-pointer whitespace-nowrap"
            >
              Hầm Gió · Kiến Tạo · Âm Học
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'chemistry',
                  khtnChemMode: 'sims',
                  chemistryView: 'sandbox',
                  chemistrySandboxTab: 'organic_synthesis_sandbox',
                  futureTab: 'organic_synthesis_sandbox'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/45 font-bold text-emerald-700 dark:text-emerald-200 cursor-pointer whitespace-nowrap"
            >
              Tổng Hợp Hữu Cơ
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khtn_box',
                  khtnSubject: 'biology',
                  khtnBioMode: 'sims',
                  biologyView: 'sandbox',
                  biologySandboxTab: 'immune_pathogen_sandbox',
                  futureTab: 'immune_pathogen_sandbox'
                })
              }
              className="px-2.5 py-1 rounded-[3px] bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 font-bold text-rose-700 dark:text-rose-200 cursor-pointer whitespace-nowrap"
            >
              Miễn Dịch Tế Bào
            </button>
          </div>
        </div>
      </section>

      {/* Embedded Subject Simulation & Virtual Lab Engine (Zero Lectures) */}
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
            titleVi="Studio Vật Lí 3D Chuyên Sâu, Sandbox & 30 Đại Công Trình"
            titleEn="Advanced Physics 3D Studios, Sandboxes & 30 Megastructures"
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
            titleVi="Studio Hóa Học 3D (Buret · Phản Ứng · Orbital VSEPR · Tuần Hoàn 118)"
            titleEn="Chemistry 3D Studios (Burette · Reactions · VSEPR · Periodic 118)"
          />
        )}

        {activeSubject === 'biology' && bioMode === 'sims' && (
          <BiologySimulationsPage onBack={onBack || goBack} onEarnXP={onEarnXP} />
        )}
        {activeSubject === 'biology' && bioMode === 'pro_labs' && (
          <SubjectProLabsPanel
            subjectZone="biology"
            onEarnXP={onEarnXP}
            titleVi="Studio Sinh Học 3D/4D (Nanobot 4D · Tế bào · CRISPR · Giải phẫu Người & ĐV)"
            titleEn="Biology 3D/4D Studios (Nanobot 4D · Cell · CRISPR · Human & Animal Anatomy)"
          />
        )}

        {activeSubject === 'canvas' && <InfiniteStemCanvas language={language} variant="khtn" />}
      </Suspense>
    </div>
  );
};
