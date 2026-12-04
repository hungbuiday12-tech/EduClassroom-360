import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Binary,
  Box,
  Camera,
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

const KhvtHeaderArt: React.FC<{
  activeZone: KhvtZoneId;
  perfMode: PerformanceMode;
}> = ({ activeZone, perfMode }) => {
  const isUltra = perfMode === 'ultra';
  const isBalanced = perfMode === 'balanced';
  const accent =
    activeZone === 'math_sims'
      ? '#38bdf8'
      : activeZone === 'webcam_ar'
      ? '#14b8a6'
      : activeZone === 'ai_tools'
      ? '#f59e0b'
      : '#818cf8';

  return (
    <svg viewBox="0 0 180 112" className="hidden md:block w-40 h-24 shrink-0 select-none" aria-hidden="true">
      {/* Circuit traces */}
      <path
        d="M14 28 H44 L56 42 H70"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="1.6"
        strokeDasharray={isUltra ? '6 4' : undefined}
        className={isUltra ? 'animate-[electric-flow_2.5s_linear_infinite]' : ''}
        opacity="0.8"
      />
      <path
        d="M14 84 H44 L56 70 H70"
        fill="none"
        stroke="#818cf8"
        strokeWidth="1.6"
        strokeDasharray={isUltra ? '6 4' : undefined}
        className={isUltra ? 'animate-[electric-flow_3.1s_linear_infinite]' : ''}
        opacity="0.8"
      />
      <path
        d="M112 42 H128 L140 28 H168"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="1.6"
        strokeDasharray={isUltra ? '6 4' : undefined}
        className={isUltra ? 'animate-[electric-flow_2.8s_linear_infinite]' : ''}
        opacity="0.8"
      />

      {/* Rotating Hypercube Center */}
      <g
        style={{ transformOrigin: '90px 56px' }}
        className={
          isUltra
            ? 'animate-[orbit-spin_14s_linear_infinite]'
            : isBalanced
            ? 'animate-[orbit-spin_24s_linear_infinite]'
            : ''
        }
      >
        <polygon
          points="90,26 116,41 116,71 90,86 64,71 64,41"
          fill="rgba(15,23,42,0.42)"
          stroke={accent}
          strokeWidth="1.8"
        />
        <polyline points="64,41 90,56 116,41" fill="none" stroke="#93c5fd" strokeWidth="1.3" />
        <line x1="90" y1="56" x2="90" y2="86" stroke="#a5b4fc" strokeWidth="1.3" />
        {isUltra && (
          <polygon
            points="90,37 103,45 103,67 90,75 77,67 77,45"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.2"
          />
        )}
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

  const isUltra = perfMode === 'ultra';
  const isBalanced = perfMode === 'balanced';

  const openFullCodingIDE = (mode: 'judge' | 'custom') => {
    navigate({ subject: 'cs', csViewMode: mode, tutorOpen: false });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Tier-Animated KHVT Command Deck */}
      <section
        className={`relative overflow-hidden rounded-[6px] border p-4 sm:p-5 space-y-4 ${
          isUltra
            ? 'sci-frame sci-scan-bar bg-gradient-to-br from-slate-900/95 via-indigo-950/78 to-blue-950/92 backdrop-blur-md border-sky-400/50 shadow-[0_20px_56px_-20px_rgba(56,189,248,0.5)] text-white'
            : isBalanced
            ? 'bg-gradient-to-br from-white via-sky-50/75 to-indigo-50/75 dark:from-slate-900/95 dark:via-indigo-950/45 dark:to-slate-900/95 border-sky-300 dark:border-sky-500/40 shadow-sm'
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
                    ? 'bg-sky-500/20 hover:bg-sky-500/30 border-sky-300/50 text-sky-200'
                    : 'bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 border-sky-300 dark:border-sky-500/40 text-sky-700 dark:text-sky-300'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>
                  {isEn ? 'Tier:' : 'Đồ họa:'}{' '}
                  {perfMode === 'ultra' ? 'Ultra' : perfMode === 'balanced' ? (isEn ? 'Balanced' : 'Cân bằng') : isEn ? 'Smooth' : 'Mượt'}
                </span>
              </button>
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2.5">
              <Cpu className="w-5 h-5 text-sky-400 shrink-0" />
              <span>
                {isEn
                  ? 'Box KHVT · Computing Science, Math 2D/3D/4D, WebCam AR & AI Studios'
                  : 'Box KHVT · Toán Học, Khoa Học Vi Tính, WebCam 2D/3D & Studio AI'}
              </span>
            </h1>
            <p className={`text-xs sm:text-sm max-w-3xl ${isUltra ? 'text-slate-200/90' : 'text-slate-600 dark:text-slate-300'}`}>
              {isEn
                ? 'Lecture-free hands-on studio: Math 2D/3D/4D, 16 CS Algos + 10 WebGL 3D + 6-DOF Robot + Neural + SynFox Typing, WebCam 2D/3D 10-Fingertip & WebAR, Infinite STEM Canvas, AI Text-to-Sim, and full-screen Online Judge & Sublime Studio.'
                : 'Không gian thuần mô phỏng & công cụ thực hành (không bài giảng): Toán 2D/3D/4D, Tin học 16 Thuật toán 2D · 10 WebGL 3D · Robot 6-DOF · Neural · Luyện gõ SynFox, WebCam 2D/3D 10 Ngón tay & WebAR, Bảng Vô Cực, AI Sinh Mô Phỏng cùng Online Judge & Sublime Studio full-screen.'}
            </p>
          </div>

          <KhvtHeaderArt activeZone={activeZone} perfMode={perfMode} />
        </div>

        {/* 4 Dedicated Simulation & Virtual Lab Zones (Zero Lectures) */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() =>
              navigate({
                subject: 'khvt_box',
                khvtZone: 'math_sims',
                mathTab: location.mathTab === 'lectures' ? 'grapher' : location.mathTab
              })
            }
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] border text-left transition-all cursor-pointer ${
              activeZone === 'math_sims'
                ? 'bg-gradient-to-r from-blue-600 to-sky-600 border-sky-300 text-white shadow-sm'
                : isUltra
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:border-sky-400 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Compass className={`w-4 h-4 shrink-0 ${activeZone === 'math_sims' ? 'text-cyan-200' : 'text-sky-500'}`} />
            <span className="min-w-0">
              <span className="block text-xs font-extrabold truncate">Khu 1 · Mô phỏng Toán</span>
              <span className="block text-[10px] opacity-80">Đồ thị 2D · Vẽ Hình · Oxyz 3D · 4D</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate({ subject: 'khvt_box', khvtZone: 'cs_sims', csSimTab: location.csSimTab || 'viz3d' })
            }
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] border text-left transition-all cursor-pointer ${
              activeZone === 'cs_sims'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 border-indigo-300 text-white shadow-sm'
                : isUltra
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:border-indigo-400 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Binary className={`w-4 h-4 shrink-0 ${activeZone === 'cs_sims' ? 'text-indigo-200' : 'text-indigo-500'}`} />
            <span className="min-w-0">
              <span className="block text-xs font-extrabold truncate">Khu 2 · Mô phỏng Tin &amp; Robot</span>
              <span className="block text-[10px] opacity-80">16 Algos 2D · 10 WebGL 3D · Robot · SynFox</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate({ subject: 'khvt_box', khvtZone: 'webcam_ar' })}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] border text-left transition-all cursor-pointer ${
              activeZone === 'webcam_ar'
                ? 'bg-gradient-to-r from-teal-600 to-cyan-600 border-teal-300 text-white shadow-sm'
                : isUltra
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:border-teal-400 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Hand className={`w-4 h-4 shrink-0 ${activeZone === 'webcam_ar' ? 'text-cyan-200' : 'text-teal-500'}`} />
            <span className="min-w-0">
              <span className="block text-xs font-extrabold truncate">Khu 3 · WebCam 2D/3D &amp; AR</span>
              <span className="block text-[10px] opacity-80">10 Ngón Tay · WebAR · Hạt 2 Tay · Vision</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate({ subject: 'khvt_box', khvtZone: 'ai_tools' })}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] border text-left transition-all cursor-pointer ${
              activeZone === 'ai_tools'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 border-amber-300 text-slate-950 shadow-sm'
                : isUltra
                ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:border-amber-400 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Sparkles className={`w-4 h-4 shrink-0 ${activeZone === 'ai_tools' ? 'text-slate-950' : 'text-amber-500'}`} />
            <span className="min-w-0">
              <span className="block text-xs font-extrabold truncate">Khu 4 · Bảng Vô Cực &amp; Lab AI</span>
              <span className="block text-[10px] opacity-80">Bảng Vô Cực · Text→3D · Thiên Hà · FFT</span>
            </span>
          </button>
        </div>

        {/* Full CS Feature Launchers (Preserves Full-Screen Rule for Coding Modes) */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-400/20">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => openFullCodingIDE('judge')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/60 text-white font-bold cursor-pointer whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Online Judge (Full Screen)</span>
            </button>
            <button
              type="button"
              onClick={() => openFullCodingIDE('custom')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] bg-amber-500 hover:bg-amber-400 border border-amber-300/70 text-slate-950 font-extrabold cursor-pointer whitespace-nowrap"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Sublime Studio Monokai (Full Screen)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khvt_box',
                  khvtZone: 'cs_sims',
                  csSimTab: 'labs3d',
                  futureTab: 'typing_parroto_sandbox'
                })
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border font-bold cursor-pointer whitespace-nowrap ${
                isUltra
                  ? 'bg-orange-500/20 hover:bg-orange-500/35 border-orange-400/50 text-orange-200'
                  : 'bg-orange-50 dark:bg-orange-950/60 hover:bg-orange-100 border-orange-300 dark:border-orange-500/40 text-orange-700 dark:text-orange-200'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Luyện gõ SynFox</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khvt_box',
                  khvtZone: 'cs_sims',
                  csSimTab: 'labs3d',
                  futureTab: 'robotics_ik_3d'
                })
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border font-bold cursor-pointer whitespace-nowrap ${
                isUltra
                  ? 'bg-cyan-500/20 hover:bg-cyan-500/35 border-cyan-400/50 text-cyan-200'
                  : 'bg-cyan-50 dark:bg-cyan-950/60 hover:bg-cyan-100 border-cyan-300 dark:border-cyan-500/40 text-cyan-700 dark:text-cyan-200'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>Robot 6-DOF · Neural · Algo City</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWebcamSubTab('spatial');
                navigate({ subject: 'khvt_box', khvtZone: 'webcam_ar' });
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border font-bold cursor-pointer whitespace-nowrap ${
                isUltra
                  ? 'bg-teal-500/20 hover:bg-teal-500/35 border-teal-400/50 text-teal-200'
                  : 'bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 border-teal-300 dark:border-teal-500/40 text-teal-700 dark:text-teal-200'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>WebCam 2D/3D (10 Ngón)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khvt_box',
                  khvtZone: 'cs_sims',
                  csSimTab: 'labs3d',
                  futureTab: 'tech_teardown_3d'
                })
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border font-bold cursor-pointer whitespace-nowrap ${
                isUltra
                  ? 'bg-violet-500/20 hover:bg-violet-500/35 border-violet-400/50 text-violet-200'
                  : 'bg-violet-50 dark:bg-violet-950/60 hover:bg-violet-100 border-violet-300 dark:border-violet-500/40 text-violet-700 dark:text-violet-200'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Phẫu thuật Thiết bị 3D</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khvt_box',
                  khvtZone: 'cs_sims',
                  csSimTab: 'labs3d',
                  futureTab: 'autonomous_lidar_3d'
                })
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border font-bold cursor-pointer whitespace-nowrap ${
                isUltra
                  ? 'bg-cyan-500/25 hover:bg-cyan-500/40 border-cyan-300/60 text-cyan-100'
                  : 'bg-cyan-50 dark:bg-cyan-950/70 hover:bg-cyan-100 border-cyan-400/60 text-cyan-700 dark:text-cyan-200'
              }`}
            >
              <Radar className="w-3.5 h-3.5" />
              <span>Xe Tự Hành LiDAR 3D</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khvt_box',
                  khvtZone: 'cs_sims',
                  csSimTab: 'labs3d',
                  futureTab: 'swarm_evolution_3d'
                })
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border font-bold cursor-pointer whitespace-nowrap ${
                isUltra
                  ? 'bg-purple-500/25 hover:bg-purple-500/40 border-purple-300/60 text-purple-100'
                  : 'bg-purple-50 dark:bg-purple-950/70 hover:bg-purple-100 border-purple-400/60 text-purple-700 dark:text-purple-200'
              }`}
            >
              <Navigation2 className="w-3.5 h-3.5" />
              <span>Bầy Đàn &amp; Tiến Hóa AI 3D</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({
                  subject: 'khvt_box',
                  khvtZone: 'math_sims',
                  mathTab: 'labs4d',
                  futureTab: 'four_d_lectures'
                })
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border font-bold cursor-pointer whitespace-nowrap ${
                isUltra
                  ? 'bg-sky-500/20 hover:bg-sky-500/35 border-sky-400/50 text-sky-200'
                  : 'bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 border-sky-300 dark:border-sky-500/40 text-sky-700 dark:text-sky-200'
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              <span>Không gian 4D &amp; Toán</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => navigate({ subject: 'showcase' })}
              className="flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/45 font-bold text-indigo-700 dark:text-indigo-200 cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Thư viện Sáng tạo Code</span>
            </button>
            <button
              type="button"
              onClick={() => navigate({ subject: 'arena' })}
              className="flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/45 font-bold text-amber-700 dark:text-amber-200 cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Đấu trường Tuần</span>
            </button>
          </div>
        </div>
      </section>

      {/* Embedded Zone Content (Lecture-Free) */}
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5">
              {(
                [
                  {
                    id: 'spatial' as const,
                    label: isEn ? 'WebCam 2D/3D (10 Fingers) & WebAR Desk' : 'WebCam 2D/3D (10 Ngón tay) & WebAR Bàn học',
                    icon: <Hand className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'dual_hand' as const,
                    label: isEn ? 'Dual-Hand 28K GPU Particle Field' : 'Trường Hạt GPU 3D Điều Khiển 2 Tay',
                    icon: <Sparkles className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'paper_vision' as const,
                    label: isEn ? 'Paper → 3D Sim Vision Camera' : 'Camera Quét Giấy Nháp → Mô Hình 3D',
                    icon: <Camera className="w-3.5 h-3.5" />
                  }
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWebcamSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    webcamSubTab === t.id
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5">
              {(
                [
                  {
                    id: 'canvas' as const,
                    label: isEn ? 'Infinite STEM Canvas' : 'Bảng Vô Cực STEM',
                    icon: <InfinityIcon className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'text_to_sim' as const,
                    label: isEn ? 'Text → 3D Simulation AI' : 'Sinh Mô Phỏng 3D AI',
                    icon: <Wand2 className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'galaxy3d' as const,
                    label: isEn ? '3D Neural Galaxy Twin' : 'Vũ Trụ Tri Thức 3D',
                    icon: <Orbit className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'audio_fft' as const,
                    label: isEn ? 'Audio FFT 3D Lab' : 'Phổ Sóng Âm FFT 3D',
                    icon: <Waves className="w-3.5 h-3.5" />
                  },
                  {
                    id: 'phone_sensor' as const,
                    label: isEn ? 'Phone Sensor QR 3D' : 'Cảm Biến Điện Thoại QR 3D',
                    icon: <Smartphone className="w-3.5 h-3.5" />
                  }
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAiSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    aiSubTab === t.id
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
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
