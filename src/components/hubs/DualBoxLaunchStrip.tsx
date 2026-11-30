import React from 'react';
import {
  Atom,
  ArrowRight,
  Binary,
  Box,
  Code2,
  Compass,
  Cpu,
  Dna,
  FlaskConical,
  Sliders,
  Sparkles,
  Terminal,
  Zap
} from 'lucide-react';
import { SubjectType } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { useBackgroundTheme, PerformanceMode } from '../../context/BackgroundContext';
import { useNavigation } from '../../context/NavigationContext';
import { getPhysicsSimCounts } from '../../data/physicsDomainsData';
import { CHEMISTRY_2D_SIMS, CHEMISTRY_3D_SIMS } from '../../data/chemistryDomainsData';
import { BIOLOGY_2D_SIMS, BIOLOGY_3D_SIMS } from '../../data/biologyDomainsData';

interface DualBoxLaunchStripProps {
  onNavigate: (subject: SubjectType) => void;
}

const TIER_LABEL_VI: Record<PerformanceMode, string> = {
  smooth: 'Mượt (Tối giản)',
  balanced: 'Cân bằng (Vừa)',
  ultra: 'Ultra (Full FX)'
};

const TIER_LABEL_EN: Record<PerformanceMode, string> = {
  smooth: 'Smooth (Lite)',
  balanced: 'Balanced',
  ultra: 'Ultra (Full FX)'
};

const KhtnTierEmblem: React.FC<{ perfMode: PerformanceMode }> = ({ perfMode }) => {
  const isBalanced = perfMode === 'balanced';
  const isUltra = perfMode === 'ultra';

  return (
    <svg
      viewBox="0 0 132 104"
      className="w-24 h-20 sm:w-28 sm:h-24 shrink-0 select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="khtn-ring-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#2dd4bf" />
        </linearGradient>
        <linearGradient id="khtn-flask" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* Outer orbital ring */}
      <g
        style={{ transformOrigin: '66px 52px' }}
        className={isUltra ? 'animate-[orbit-spin_11s_linear_infinite]' : isBalanced ? 'animate-[orbit-spin_20s_linear_infinite]' : ''}
      >
        <ellipse
          cx="66"
          cy="52"
          rx="52"
          ry="21"
          transform="rotate(-24 66 52)"
          fill="none"
          stroke="url(#khtn-ring-a)"
          strokeWidth={isUltra ? '1.8' : '1.4'}
          strokeDasharray={isUltra ? '8 5' : undefined}
          opacity={isUltra ? 0.92 : 0.72}
        />
        <circle cx="112" cy="31" r={isUltra ? 3.5 : 2.8} fill="#38bdf8" />
      </g>

      {/* Counter-orbital ring */}
      <g
        style={{ transformOrigin: '66px 52px' }}
        className={isUltra ? 'animate-[orbit-spin_15s_linear_infinite_reverse]' : ''}
      >
        <ellipse
          cx="66"
          cy="52"
          rx="52"
          ry="21"
          transform="rotate(28 66 52)"
          fill="none"
          stroke="#2dd4bf"
          strokeWidth="1.3"
          opacity={isUltra ? 0.85 : 0.55}
        />
        <circle cx="20" cy="30" r="2.7" fill="#34d399" />
      </g>

      {/* Central Chemistry Flask */}
      <g>
        <path
          d="M58 25 H74 M62 25 V40 L48 70 Q46 75 51 77 H81 Q86 75 84 70 L70 40 V25"
          fill="rgba(15,23,42,0.45)"
          stroke="#e2e8f0"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M52 63 L57 53 H75 L80 63 Q82 72 78 74 H54 Q50 72 52 63 Z"
          fill="url(#khtn-flask)"
        />
        {isUltra && (
          <>
            <circle cx="62" cy="66" r="2" fill="#e0f2fe" className="animate-ping" />
            <circle cx="71" cy="60" r="1.6" fill="#a7f3d0" />
          </>
        )}
      </g>

      {/* DNA side accent */}
      <path
        d="M105 56 C113 62, 101 70, 110 78 C117 84, 106 91, 113 96"
        fill="none"
        stroke="#2dd4bf"
        strokeWidth="1.8"
        strokeDasharray={isUltra ? '40' : undefined}
        className={isUltra ? 'animate-[electric-flow_2.8s_linear_infinite]' : ''}
      />
      <path
        d="M115 56 C107 62, 119 70, 110 78 C103 84, 114 91, 107 96"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="1.5"
        opacity="0.85"
      />
    </svg>
  );
};

const KhvtTierEmblem: React.FC<{ perfMode: PerformanceMode }> = ({ perfMode }) => {
  const isBalanced = perfMode === 'balanced';
  const isUltra = perfMode === 'ultra';

  return (
    <svg
      viewBox="0 0 132 104"
      className="w-24 h-20 sm:w-28 sm:h-24 shrink-0 select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="khvt-cube" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="50%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {/* Flowing Neural & Logic Circuit Traces */}
      <path
        d="M12 24 H34 L44 36 H54"
        fill="none"
        stroke="#60a5fa"
        strokeWidth="1.6"
        strokeDasharray={isUltra ? '6 4' : undefined}
        className={isUltra ? 'animate-[electric-flow_2.4s_linear_infinite]' : ''}
        opacity="0.85"
      />
      <path
        d="M16 78 H36 L46 66 H56"
        fill="none"
        stroke="#818cf8"
        strokeWidth="1.6"
        strokeDasharray={isUltra ? '6 4' : undefined}
        className={isUltra ? 'animate-[electric-flow_3s_linear_infinite]' : ''}
        opacity="0.85"
      />
      <path
        d="M84 36 H98 L108 24 H122"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="1.6"
        strokeDasharray={isUltra ? '6 4' : undefined}
        className={isUltra ? 'animate-[electric-flow_2.6s_linear_infinite]' : ''}
        opacity="0.85"
      />
      <circle cx="12" cy="24" r="2.6" fill="#60a5fa" />
      <circle cx="16" cy="78" r="2.6" fill="#818cf8" />
      <circle cx="122" cy="24" r="2.6" fill="#f59e0b" />

      {/* Central Isometric 3D/4D Wireframe Cube */}
      <g
        style={{ transformOrigin: '68px 52px' }}
        className={
          isUltra
            ? 'animate-[orbit-spin_16s_linear_infinite]'
            : isBalanced
            ? 'animate-[orbit-spin_26s_linear_infinite]'
            : ''
        }
      >
        <polygon
          points="68,24 91,37 91,65 68,78 45,65 45,37"
          fill="rgba(30,41,59,0.48)"
          stroke="url(#khvt-cube)"
          strokeWidth="1.8"
        />
        <polyline
          points="45,37 68,50 91,37"
          fill="none"
          stroke="#93c5fd"
          strokeWidth="1.3"
        />
        <line x1="68" y1="50" x2="68" y2="78" stroke="#a5b4fc" strokeWidth="1.3" />
        {isUltra && (
          <polygon
            points="68,35 80,42 80,58 68,65 56,58 56,42"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.2"
            opacity="0.9"
          />
        )}
      </g>

      {/* Function Sine Wave */}
      <path
        d="M84 82 Q96 66 106 82 T124 82"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="1.8"
      />
    </svg>
  );
};

export const DualBoxLaunchStrip: React.FC<DualBoxLaunchStripProps> = ({ onNavigate }) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { perfMode, openGraphicsModal } = useBackgroundTheme();
  const { navigate } = useNavigation();

  const physicsTotal = getPhysicsSimCounts().total;
  const chemTotal = CHEMISTRY_2D_SIMS.length + CHEMISTRY_3D_SIMS.length;
  const bioTotal = BIOLOGY_2D_SIMS.length + BIOLOGY_3D_SIMS.length;
  const khtnSimTotal = physicsTotal + chemTotal + bioTotal;

  const isUltra = perfMode === 'ultra';
  const isBalanced = perfMode === 'balanced';

  const handleOpenKhtn = () => {
    navigate({
      subject: 'khtn_box',
      khtnSubject: 'physics',
      khtnPhysicsMode: 'domains',
      tutorOpen: false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenKhvt = () => {
    navigate({
      subject: 'khvt_box',
      khvtZone: 'cs_sims',
      csSimTab: 'viz3d',
      tutorOpen: false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      aria-label={isEn ? 'STEM Integrated Command Boxes' : 'Cổng Truy Cập Nhanh Box KHTN & Box KHVT'}
      className="space-y-3"
    >
      {/* Compact Header Strip with Graphics Tier Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
          <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />
          <span>
            {isEn
              ? 'Integrated STEM Boxes · Instant 2D / 3D / IDE Access'
              : 'Hai Khu Chuyên Biệt Hợp Nhất · Toàn Bộ Mô Phỏng 2D/3D & Công Cụ'}
          </span>
        </div>

        <button
          type="button"
          onClick={openGraphicsModal}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-slate-300/80 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 hover:border-sky-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          title={isEn ? 'Adjust graphics & animation tier' : 'Tùy chỉnh cấp độ đồ họa & animation'}
        >
          <Sliders className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <span>
            {isEn ? 'Graphics:' : 'Đồ họa:'}{' '}
            <strong className="text-sky-600 dark:text-sky-400">
              {isEn ? TIER_LABEL_EN[perfMode] : TIER_LABEL_VI[perfMode]}
            </strong>
          </span>
        </button>
      </div>

      {/* Two Prominent Entry Cards/Buttons directly above AcademicCredibilityCover */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. BOX KHTN (VẬT LÍ · HÓA HỌC · SINH HỌC) */}
        <div
          className={`group relative overflow-hidden rounded-[6px] border transition-all duration-200 p-4 sm:p-5 flex flex-col justify-between gap-4 ${
            isUltra
              ? 'sci-frame sci-scan-bar bg-gradient-to-br from-slate-900/92 via-emerald-950/88 to-sky-950/92 dark:from-slate-950/92 dark:via-emerald-950/80 dark:to-cyan-950/88 backdrop-blur-md border-emerald-400/55 shadow-[0_18px_48px_-18px_rgba(16,185,129,0.55)] hover:-translate-y-0.5 hover:border-emerald-300'
              : isBalanced
              ? 'bg-gradient-to-br from-white via-emerald-50/75 to-sky-50/75 dark:from-slate-900/95 dark:via-emerald-950/55 dark:to-sky-950/60 border-emerald-400/60 dark:border-emerald-500/45 shadow-md hover:-translate-y-0.5 hover:border-emerald-400'
              : 'bg-white dark:bg-slate-900 border-emerald-400/70 dark:border-emerald-600/60 shadow-xs'
          }`}
        >
          {isUltra && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-emerald-400/18 blur-2xl group-hover:bg-cyan-400/28 transition-colors"
            />
          )}

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border ${
                    isUltra
                      ? 'bg-emerald-500/20 border-emerald-300/50 text-emerald-200'
                      : 'bg-emerald-100/90 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  <Atom className="w-3 h-3" />
                  <span>BOX KHTN · 3 MÔN</span>
                </span>
                <span
                  className={`tabular-nums font-bold ${
                    isUltra ? 'text-cyan-200' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {khtnSimTotal}+ Lab 2D/3D
                </span>
              </div>

              <h2
                className={`font-display text-lg sm:text-xl font-extrabold tracking-tight ${
                  isUltra ? 'text-white' : 'text-slate-900 dark:text-white'
                }`}
              >
                {isEn
                  ? 'Natural Sciences Box (Physics · Chemistry · Biology)'
                  : 'Box KHTN · Vật lí · Hóa học · Sinh học'}
              </h2>

              <p
                className={`text-xs leading-relaxed ${
                  isUltra ? 'text-slate-200/90' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {isEn
                  ? 'All 2D/3D subject simulations, 30 Megastructures, 118-element Periodic Lab, Freeform Optics, Chladni Plate, and 3D Human & Animal Anatomy in one studio.'
                  : 'Hội tụ toàn bộ mô phỏng 2D/3D cả 3 môn, 30 Đại Công Trình, Bảng tuần hoàn 118 nguyên tố, Quang học Raytracing, Giải phẫu Người & Động vật 3D.'}
              </p>
            </div>

            <KhtnTierEmblem perfMode={perfMode} />
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-emerald-500/20">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span
                className={`inline-flex items-center gap-1 ${
                  isUltra ? 'text-amber-300' : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Vật lí 2D/3D
              </span>
              <span className="opacity-40">·</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  isUltra ? 'text-emerald-300' : 'text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Hóa học 118
              </span>
              <span className="opacity-40">·</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  isUltra ? 'text-teal-300' : 'text-teal-700 dark:text-teal-300'
                }`}
              >
                <Dna className="w-3.5 h-3.5" />
                Sinh học 3D
              </span>
            </div>

            <button
              type="button"
              data-ripple="true"
              onClick={handleOpenKhtn}
              className="cs-deck-btn inline-flex items-center gap-2 px-4 py-2 rounded-[4px] bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:brightness-110 border border-emerald-300/60 text-white text-xs font-extrabold shadow-sm cursor-pointer whitespace-nowrap"
            >
              <span>{isEn ? 'Enter KHTN Box' : 'Vào Box KHTN'}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        {/* 2. BOX KHVT (TOÁN HỌC · TIN HỌC & KHOA HỌC VI TÍNH) */}
        <div
          className={`group relative overflow-hidden rounded-[6px] border transition-all duration-200 p-4 sm:p-5 flex flex-col justify-between gap-4 ${
            isUltra
              ? 'sci-frame sci-scan-bar bg-gradient-to-br from-slate-900/92 via-indigo-950/88 to-blue-950/92 dark:from-slate-950/92 dark:via-indigo-950/80 dark:to-slate-900/92 backdrop-blur-md border-sky-400/55 shadow-[0_18px_48px_-18px_rgba(56,189,248,0.55)] hover:-translate-y-0.5 hover:border-sky-300'
              : isBalanced
              ? 'bg-gradient-to-br from-white via-sky-50/75 to-indigo-50/75 dark:from-slate-900/95 dark:via-indigo-950/55 dark:to-slate-900/95 border-sky-400/60 dark:border-sky-500/45 shadow-md hover:-translate-y-0.5 hover:border-sky-400'
              : 'bg-white dark:bg-slate-900 border-sky-400/70 dark:border-sky-600/60 shadow-xs'
          }`}
        >
          {isUltra && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-indigo-400/20 blur-2xl group-hover:bg-sky-400/28 transition-colors"
            />
          )}

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border ${
                    isUltra
                      ? 'bg-sky-500/20 border-sky-300/50 text-sky-200'
                      : 'bg-sky-100/90 dark:bg-sky-950/70 border-sky-300 dark:border-sky-500/40 text-sky-800 dark:text-sky-300'
                  }`}
                >
                  <Cpu className="w-3 h-3" />
                  <span>BOX KHVT · TOÁN TIN</span>
                </span>
                <span
                  className={`tabular-nums font-bold ${
                    isUltra ? 'text-amber-300' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  2D/3D/4D + WebCam AR + IDE
                </span>
              </div>

              <h2
                className={`font-display text-lg sm:text-xl font-extrabold tracking-tight ${
                  isUltra ? 'text-white' : 'text-slate-900 dark:text-white'
                }`}
              >
                {isEn
                  ? 'Computing Science Box (Mathematics · Informatics)'
                  : 'Box KHVT · Toán học & Khoa học Vi tính'}
              </h2>

              <p
                className={`text-xs leading-relaxed ${
                  isUltra ? 'text-slate-200/90' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {isEn
                  ? 'Pure simulation & lab hub: Math 2D/3D/4D, 16 Algos + 10 WebGL 3D + Robot 6-DOF + Neural + SynFox Typing, WebCam 2D/3D 10-Fingertip & WebAR, Infinite Canvas, plus full-screen Online Judge & Sublime Studio.'
                  : 'Toàn bộ mô phỏng Toán 2D/3D/4D, Tin học 16 Thuật toán 2D · 10 WebGL 3D · Robot 6-DOF · Neural · Luyện gõ SynFox, WebCam 2D/3D 10 Ngón & WebAR, Bảng Vô Cực cùng Online Judge & Sublime Studio.'}
              </p>
            </div>

            <KhvtTierEmblem perfMode={perfMode} />
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-sky-500/20">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span
                className={`inline-flex items-center gap-1 ${
                  isUltra ? 'text-sky-300' : 'text-blue-700 dark:text-sky-300'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                Toán 2D/3D/4D
              </span>
              <span className="opacity-40">·</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  isUltra ? 'text-indigo-300' : 'text-indigo-700 dark:text-indigo-300'
                }`}
              >
                <Binary className="w-3.5 h-3.5" />
                Code &amp; Robot 3D
              </span>
              <span className="opacity-40">·</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  isUltra ? 'text-amber-300' : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                Judge &amp; Sublime
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('cs')}
                className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-[4px] border text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  isUltra
                    ? 'bg-white/10 hover:bg-white/20 border-white/20 text-slate-100'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>IDE</span>
              </button>
              <button
                type="button"
                data-ripple="true"
                onClick={handleOpenKhvt}
                className="cs-deck-btn inline-flex items-center gap-2 px-4 py-2 rounded-[4px] bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-600 hover:brightness-110 border border-sky-300/60 text-white text-xs font-extrabold shadow-sm cursor-pointer whitespace-nowrap"
              >
                <Box className="w-3.5 h-3.5" />
                <span>{isEn ? 'Enter KHVT Box' : 'Vào Box KHVT'}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
