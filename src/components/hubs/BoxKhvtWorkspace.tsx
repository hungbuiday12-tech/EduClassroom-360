import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Binary,
  Box,
  Camera,
  ChevronDown,
  Code2,
  Compass,
  Cpu,
  Hand,
  Home,
  Infinity as InfinityIcon,
  Keyboard,
  Layers,
  Navigation2,
  Orbit,
  Radar,
  Sliders,
  Smartphone,
  Sparkles,
  Terminal,
  Trophy,
  Wand2,
  Waves
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '../../context/NavigationContext';
import { useBackgroundTheme, PerformanceMode } from '../../context/BackgroundContext';

const MathSimulationsPage = lazy(() =>
  import('../math/MathSimulationsPage').then((m) => ({ default: m.MathSimulationsPage }))
);
const CodeSimulationsPage = lazy(() =>
  import('../cs/CodeSimulationsPage').then((m) => ({ default: m.CodeSimulationsPage }))
);
const SpatialGesture3DLab = lazy(() =>
  import('../spatial3d/SpatialGesture3DLab').then((m) => ({ default: m.SpatialGesture3DLab }))
);
const DualHandGPUParticleLab = lazy(() =>
  import('../future/DualHandGPUParticleLab').then((m) => ({ default: m.DualHandGPUParticleLab }))
);
const PaperToSimPanel = lazy(() =>
  import('../future/PaperToSimPanel').then((m) => ({ default: m.PaperToSimPanel }))
);
const InfiniteStemCanvas = lazy(() =>
  import('../future/InfiniteStemCanvas').then((m) => ({ default: m.InfiniteStemCanvas }))
);
const TextToSimStudio = lazy(() =>
  import('../future/TextToSimStudio').then((m) => ({ default: m.TextToSimStudio }))
);
const NeuralGalaxyTwin3D = lazy(() =>
  import('../future/NeuralGalaxyTwin3D').then((m) => ({ default: m.NeuralGalaxyTwin3D }))
);
const AudioFFT3DLab = lazy(() =>
  import('../future/AudioFFT3DLab').then((m) => ({ default: m.AudioFFT3DLab }))
);
const PhoneSensorPhysicsLab = lazy(() =>
  import('../future/PhoneSensorPhysicsLab').then((m) => ({ default: m.PhoneSensorPhysicsLab }))
);

interface BoxKhvtWorkspaceProps {
  onBack?: () => void;
  onEarnXP?: (xp: number) => void;
}

type KhvtZoneId = 'math_sims' | 'cs_sims' | 'webcam_ar' | 'ai_tools';
type WebcamSubTab = 'spatial' | 'dual_hand' | 'paper_vision';
type AiToolSubTab = 'canvas' | 'text_to_sim' | 'galaxy3d' | 'audio_fft' | 'phone_sensor';

const KhvtHeroCubeEmblem: React.FC<{ perfMode: PerformanceMode }> = ({ perfMode }) => {
  const isSmooth = perfMode === 'smooth';
  return (
    <svg
      viewBox="0 0 112 96"
      className="hidden md:block w-24 h-20 lg:w-28 lg:h-24 shrink-0 select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="khvt-hero-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="50%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path d="M10 26 H28 L38 38 H44" fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.78" />
      <path d="M12 72 H28 L38 60 H44" fill="none" stroke="#818cf8" strokeWidth="1.5" opacity="0.78" />
      <path d="M68 38 H76 L86 26 H102" fill="none" stroke="#f59e0b" strokeWidth="1.5" opacity="0.78" />
      <circle cx="10" cy="26" r="2.5" fill="#38bdf8" />
      <circle cx="12" cy="72" r="2.5" fill="#818cf8" />
      <circle cx="102" cy="26" r="2.5" fill="#f59e0b" />
      <g
        style={{ transformOrigin: '56px 48px' }}
        className={isSmooth ? '' : 'animate-[orbit-spin_18s_linear_infinite]'}
      >
        <polygon
          points="56,22 77,34 77,62 56,74 35,62 35,34"
          fill="rgba(15,23,42,0.35)"
          stroke="url(#khvt-hero-grad)"
          strokeWidth="1.8"
        />
        <polyline points="35,34 56,47 77,34" fill="none" stroke="#93c5fd" strokeWidth="1.3" />
        <line x1="56" y1="47" x2="56" y2="74" stroke="#a5b4fc" strokeWidth="1.3" />
      </g>
    </svg>
  );
};

export const BoxKhvtWorkspace: React.FC<BoxKhvtWorkspaceProps> = ({ onBack, onEarnXP }) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { location, navigate, selectSubject, goBack, goClassroom } = useNavigation();
  const { perfMode, openGraphicsModal } = useBackgroundTheme();

  const activeZone: KhvtZoneId =
    location.khvtZone === 'math_sims' ||
    location.khvtZone === 'webcam_ar' ||
    location.khvtZone === 'ai_tools'
      ? location.khvtZone
      : 'cs_sims';

  const [webcamSubTab, setWebcamSubTab] = useState<WebcamSubTab>('spatial');
  const [aiSubTab, setAiSubTab] = useState<AiToolSubTab>('canvas');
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

  useEffect(() => {
    if (location.futureTab === 'dual_hand_sandbox') {
      setWebcamSubTab('dual_hand');
    } else if (location.futureTab === 'paper_to_sim') {
      setWebcamSubTab('paper_vision');
    } else if (location.futureTab === 'spatial_gesture_3d') {
      setWebcamSubTab('spatial');
    } else if (location.futureTab === 'text_to_sim') {
      setAiSubTab('text_to_sim');
    } else if (location.futureTab === 'galaxy3d') {
      setAiSubTab('galaxy3d');
    } else if (location.futureTab === 'audio_fft') {
      setAiSubTab('audio_fft');
    } else if (location.futureTab === 'phone_sensor_lab') {
      setAiSubTab('phone_sensor');
    } else if (location.futureTab === 'infinite_canvas') {
      setAiSubTab('canvas');
    }
  }, [location.futureTab]);

  const openFullCodingIDE = (mode: 'judge' | 'custom') => {
    setIsQuickMenuOpen(false);
    navigate({ subject: 'cs', csViewMode: mode, tutorOpen: false });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const quickShortcuts: { id: string; label: string; icon: React.ReactNode; onClick: () => void }[] = [
    {
      id: 'judge',
      label: 'Online Judge (Full Screen)',
      icon: <Code2 className="w-3.5 h-3.5 text-emerald-500" />,
      onClick: () => openFullCodingIDE('judge')
    },
    {
      id: 'sublime',
      label: 'Sublime Studio Monokai',
      icon: <Terminal className="w-3.5 h-3.5 text-amber-500" />,
      onClick: () => openFullCodingIDE('custom')
    },
    {
      id: 'lidar',
      label: 'Xe Tự Hành LiDAR 3D',
      icon: <Radar className="w-3.5 h-3.5 text-cyan-500" />,
      onClick: () =>
        navigate({
          subject: 'khvt_box',
          khvtZone: 'cs_sims',
          csSimTab: 'labs3d',
          futureTab: 'autonomous_lidar_3d'
        })
    },
    {
      id: 'swarm',
      label: 'Bầy Đàn & Tiến Hóa AI 3D',
      icon: <Navigation2 className="w-3.5 h-3.5 text-purple-500" />,
      onClick: () =>
        navigate({
          subject: 'khvt_box',
          khvtZone: 'cs_sims',
          csSimTab: 'labs3d',
          futureTab: 'swarm_evolution_3d'
        })
    },
    {
      id: 'robot',
      label: 'Robot 6-DOF · Neural · Algo City',
      icon: <Box className="w-3.5 h-3.5 text-sky-500" />,
      onClick: () =>
        navigate({
          subject: 'khvt_box',
          khvtZone: 'cs_sims',
          csSimTab: 'labs3d',
          futureTab: 'robotics_ik_3d'
        })
    },
    {
      id: 'teardown',
      label: 'Phẫu thuật Thiết bị 3D',
      icon: <Cpu className="w-3.5 h-3.5 text-violet-500" />,
      onClick: () =>
        navigate({
          subject: 'khvt_box',
          khvtZone: 'cs_sims',
          csSimTab: 'labs3d',
          futureTab: 'tech_teardown_3d'
        })
    },
    {
      id: 'typing',
      label: 'Luyện gõ SynFox',
      icon: <Keyboard className="w-3.5 h-3.5 text-orange-500" />,
      onClick: () =>
        navigate({
          subject: 'khvt_box',
          khvtZone: 'cs_sims',
          csSimTab: 'labs3d',
          futureTab: 'typing_parroto_sandbox'
        })
    },
    {
      id: 'webcam',
      label: 'WebCam 2D/3D (10 Ngón)',
      icon: <Hand className="w-3.5 h-3.5 text-teal-500" />,
      onClick: () => {
        setWebcamSubTab('spatial');
        navigate({ subject: 'khvt_box', khvtZone: 'webcam_ar' });
      }
    },
    {
      id: '4d',
      label: 'Không gian 4D & Toán',
      icon: <Orbit className="w-3.5 h-3.5 text-sky-500" />,
      onClick: () =>
        navigate({
          subject: 'khvt_box',
          khvtZone: 'math_sims',
          mathTab: 'labs4d',
          futureTab: 'four_d_lectures'
        })
    },
    {
      id: 'showcase',
      label: 'Thư viện Sáng tạo Code',
      icon: <Layers className="w-3.5 h-3.5 text-indigo-500" />,
      onClick: () => navigate({ subject: 'showcase' })
    },
    {
      id: 'arena',
      label: 'Đấu trường Tuần',
      icon: <Trophy className="w-3.5 h-3.5 text-amber-500" />,
      onClick: () => navigate({ subject: 'arena' })
    }
  ];

  return (
    <div className="space-y-4 pb-10">
      {/* Sky/Indigo Hero Banner · Box KHVT */}
      <section className="relative overflow-visible rounded-2xl border border-sky-500/35 bg-gradient-to-br from-white via-sky-50/65 to-indigo-50/70 dark:from-slate-950/92 dark:via-indigo-950/32 dark:to-sky-950/48 backdrop-blur-md p-4 sm:p-6 shadow-[0_18px_46px_-22px_rgba(56,189,248,0.35)] space-y-4">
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-sky-500/45 bg-sky-50/90 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 hover:border-sky-400 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
              <span>
                {isEn ? 'Graphics:' : 'Đồ họa:'}{' '}
                {perfMode === 'ultra' ? 'Ultra' : perfMode === 'balanced' ? (isEn ? 'Balanced' : 'Cân bằng') : isEn ? 'Smooth' : 'Mượt'}
              </span>
            </button>
          </div>

          <div className="relative shrink-0" ref={quickMenuRef}>
            <button
              type="button"
              onClick={() => setIsQuickMenuOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                isQuickMenuOpen
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-900/95 dark:bg-slate-900/90 border-slate-700 text-white hover:border-sky-400/70'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{isEn ? 'Quick Launch' : 'Mở nhanh Lab / IDE'}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            </button>

            {isQuickMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-[min(320px,calc(100vw-24px))] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-2 z-50 space-y-1">
                <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  {isEn ? 'Direct Lab & IDE Shortcuts' : 'Phím tắt IDE & Phòng Lab nổi bật'}
                </div>
                {quickShortcuts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setIsQuickMenuOpen(false);
                      item.onClick();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Hero Title + Description + Isometric Cube Emblem */}
        <div className="flex items-center justify-between gap-6">
          <div className="space-y-2 max-w-4xl min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
              <Cpu className="w-5 h-5 text-sky-500 dark:text-sky-400 shrink-0" />
              <span>
                {isEn
                  ? 'Box KHVT · Unified Math, CS, WebCam AR & AI Studio Hub'
                  : 'Box KHVT · Không Gian Mô Phỏng Toán Học, Tin Học, WebCam & AI'}
              </span>
            </h1>
            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
              {isEn
                ? 'Pure interactive engineering hub: Math 2D/3D/4D visualizers, 16 Algorithms + 10 WebGL 3D Labs + Robot 6-DOF + LiDAR + Neural Chip + SynFox Typing, WebCam 2D/3D 10-Fingertip & WebAR, Infinite Canvas, plus Online Judge & Sublime Studio.'
                : 'Không gian thuần mô phỏng & lập trình thực hành: hội tụ trọn bộ Toán học 2D/3D/4D, 16 Thuật toán 2D · 10 Phòng Lab WebGL 3D · Robot 6-DOF · Xe LiDAR · Luyện gõ SynFox, WebCam 2D/3D 10 Ngón & WebAR, Bảng Vô Cực cùng Online Judge & Sublime Studio.'}
            </p>
          </div>

          <KhvtHeroCubeEmblem perfMode={perfMode} />
        </div>

        {/* 4 Rich Zone Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() =>
              navigate({
                subject: 'khvt_box',
                khvtZone: 'math_sims',
                mathTab: location.mathTab === 'lectures' ? 'grapher' : location.mathTab
              })
            }
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeZone === 'math_sims'
                ? 'bg-gradient-to-r from-sky-600 via-blue-600 to-sky-500 border-sky-300/70 text-white shadow-lg shadow-sky-500/25'
                : 'bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-800/85 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Compass className={`w-4 h-4 shrink-0 ${activeZone === 'math_sims' ? 'text-sky-100' : 'text-sky-500'}`} />
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {isEn ? '1. Math 2D/3D/4D' : '1. Mô phỏng Toán'}
              </div>
              <div className={`text-[11px] truncate ${activeZone === 'math_sims' ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {isEn ? 'Grapher · Solids · 4D Space' : 'Đồ thị · Hình khối · Không gian 4D'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate({ subject: 'khvt_box', khvtZone: 'cs_sims', csSimTab: location.csSimTab || 'viz3d' })
            }
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeZone === 'cs_sims'
                ? 'bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-500 border-indigo-300/70 text-white shadow-lg shadow-indigo-500/25'
                : 'bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-800/85 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Binary className={`w-4 h-4 shrink-0 ${activeZone === 'cs_sims' ? 'text-indigo-100' : 'text-indigo-500'}`} />
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {isEn ? '2. CS, Robot & IDE' : '2. Tin học & Robot 3D'}
              </div>
              <div className={`text-[11px] truncate ${activeZone === 'cs_sims' ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {isEn ? '16 Algos · 10 WebGL · Judge · Sublime' : '16 Thuật toán · 10 WebGL · IDE'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate({ subject: 'khvt_box', khvtZone: 'webcam_ar' })}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeZone === 'webcam_ar'
                ? 'bg-gradient-to-r from-teal-600 via-cyan-600 to-teal-500 border-teal-300/70 text-white shadow-lg shadow-teal-500/25'
                : 'bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-800/85 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Hand className={`w-4 h-4 shrink-0 ${activeZone === 'webcam_ar' ? 'text-teal-100' : 'text-teal-500'}`} />
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {isEn ? '3. WebCam 2D/3D & AR' : '3. WebCam 10 Ngón & AR'}
              </div>
              <div className={`text-[11px] truncate ${activeZone === 'webcam_ar' ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {isEn ? 'Spatial AR · Dual-Hand · Vision' : 'WebAR · GPU 2 Tay · Quét giấy'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate({ subject: 'khvt_box', khvtZone: 'ai_tools' })}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeZone === 'ai_tools'
                ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-500 border-amber-300/70 text-white shadow-lg shadow-amber-500/25'
                : 'bg-white/80 dark:bg-slate-900/70 hover:bg-white dark:hover:bg-slate-800/85 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Sparkles className={`w-4 h-4 shrink-0 ${activeZone === 'ai_tools' ? 'text-amber-100' : 'text-amber-500'}`} />
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {isEn ? '4. Infinite Canvas & AI' : '4. Bảng Vô Cực & AI'}
              </div>
              <div className={`text-[11px] truncate ${activeZone === 'ai_tools' ? 'text-amber-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {isEn ? 'Text→Sim · Galaxy · FFT · Sensor' : 'Text→Sim · Vũ trụ · FFT · QR'}
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Embedded Zone Content */}
      <Suspense
        fallback={
          <div className="min-h-[38vh] flex items-center justify-center text-xs font-medium text-slate-500 dark:text-slate-300">
            {isEn ? 'Loading Computing Science studio...' : 'Đang nạp không gian Box KHVT...'}
          </div>
        }
      >
        {activeZone === 'math_sims' && (
          <MathSimulationsPage onBack={onBack || goBack} onEarnXP={onEarnXP} />
        )}

        {activeZone === 'cs_sims' && (
          <CodeSimulationsPage onBack={onBack || goBack} onEarnXP={onEarnXP} />
        )}

        {activeZone === 'webcam_ar' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5">
              {(
                [
                  {
                    id: 'spatial' as const,
                    label: isEn ? 'WebCam 2D/3D (10 Fingers)' : 'WebCam 2D/3D (10 Ngón) & WebAR',
                    icon: <Hand className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'dual_hand' as const,
                    label: isEn ? 'Dual-Hand 28K GPU Field' : 'Trường Hạt GPU 2 Tay',
                    icon: <Sparkles className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'paper_vision' as const,
                    label: isEn ? 'Paper → 3D Vision Camera' : 'Giấy Nháp → Mô Hình 3D',
                    icon: <Camera className="w-3.5 h-3.5" />
                  }
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWebcamSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    webcamSubTab === t.id
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {webcamSubTab === 'spatial' && (
              <SpatialGesture3DLab
                onNavigate={selectSubject}
                onEarnXP={onEarnXP}
                initialCoopRoomCode={location.coopRoomCode}
                coopInviteMeta={location.coopInviteMeta}
                onConsumeCoopRoom={() =>
                  navigate({ coopRoomCode: null, coopInviteMeta: null }, { replace: true })
                }
              />
            )}
            {webcamSubTab === 'dual_hand' && <DualHandGPUParticleLab />}
            {webcamSubTab === 'paper_vision' && <PaperToSimPanel language={language} />}
          </div>
        )}

        {activeZone === 'ai_tools' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5">
              {(
                [
                  {
                    id: 'canvas' as const,
                    label: isEn ? 'Infinite STEM Canvas' : 'Bảng Vô Cực KHVT',
                    icon: <InfinityIcon className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'text_to_sim' as const,
                    label: isEn ? 'Text → 3D Sim AI' : 'Sinh Mô Phỏng 3D AI',
                    icon: <Wand2 className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'galaxy3d' as const,
                    label: isEn ? '3D Neural Galaxy' : 'Vũ Trụ Tri Thức 3D',
                    icon: <Orbit className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'audio_fft' as const,
                    label: isEn ? 'Audio FFT 3D' : 'Phổ Sóng Âm FFT 3D',
                    icon: <Waves className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'phone_sensor' as const,
                    label: isEn ? 'Phone Sensor QR 3D' : 'Cảm Biến ĐT QR 3D',
                    icon: <Smartphone className="w-3.5 h-3.5" />
                  }
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAiSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    aiSubTab === t.id
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {aiSubTab === 'canvas' && <InfiniteStemCanvas language={language} variant="khvt" />}
            {aiSubTab === 'text_to_sim' && <TextToSimStudio language={language} />}
            {aiSubTab === 'galaxy3d' && <NeuralGalaxyTwin3D language={language} />}
            {aiSubTab === 'audio_fft' && <AudioFFT3DLab language={language} />}
            {aiSubTab === 'phone_sensor' && (
              <PhoneSensorPhysicsLab initialRoomCode={location.sensorRoomCode} />
            )}
          </div>
        )}
      </Suspense>
    </div>
  );
};
