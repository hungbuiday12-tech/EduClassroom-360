import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Cpu,
  Info,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigation } from '../../context/NavigationContext';
import { useRemoteController } from '../../context/RemoteControllerContext';
import { FutureLabTabId, SubjectType } from '../../types';
import { PRE_STUDIOS, PreSubjectZoneId } from '../../data/preLabsData';
import { RecordVideoButton, useCanvasRecorder } from '../common/SimProToolkit';
import { SynapseV2Studio } from '../synapsev2/SynapseV2Studio';
import { NeuralGalaxyTwin3D } from './NeuralGalaxyTwin3D';
import { TextToSimStudio } from './TextToSimStudio';
import { PaperToSimPanel } from './PaperToSimPanel';
import { AudioFFT3DLab } from './AudioFFT3DLab';
import { SiliconNeuralPlayground } from './SiliconNeuralPlayground';
import { PhoneSensorPhysicsLab } from './PhoneSensorPhysicsLab';
import { DualHandGPUParticleLab } from './DualHandGPUParticleLab';
import { CannonBallistics3DLab } from './CannonBallistics3DLab';
import { RocketLaunch3DLab } from './RocketLaunch3DLab';
import { JetPropulsion3DLab } from './JetPropulsion3DLab';
import { FourDLecture3DLab } from './FourDLecture3DLab';
import { RoboticsIK3DLab } from './RoboticsIK3DLab';
import { QuantumHolodeck3DLab } from './QuantumHolodeck3DLab';
import { UniverseForge3DLab } from './UniverseForge3DLab';
import { NanobotBioSwarm4DLab } from './NanobotBioSwarm4DLab';
import { TimeMachineHolo3DLab } from './TimeMachineHolo3DLab';
import { WhatIfPhysics3DLab } from './WhatIfPhysics3DLab';
import { AlgoCity3DLab } from './AlgoCity3DLab';

const SpatialGesture3DLab = lazy(() =>
  import('../spatial3d/SpatialGesture3DLab').then((m) => ({ default: m.SpatialGesture3DLab }))
);
const TechTeardown3DLab = lazy(() =>
  import('./TechTeardown3DLab').then((m) => ({ default: m.TechTeardown3DLab }))
);
const AssemblyStudio3DLab = lazy(() =>
  import('./AssemblyStudio3DLab').then((m) => ({ default: m.AssemblyStudio3DLab }))
);
const SolarSystem3DLab = lazy(() =>
  import('./SolarSystem3DLab').then((m) => ({ default: m.SolarSystem3DLab }))
);
const TypingParrotoSandbox = lazy(() =>
  import('./TypingParrotoSandbox').then((m) => ({ default: m.TypingParrotoSandbox }))
);
const ChemReaction3DLab = lazy(() =>
  import('./ChemReaction3DLab').then((m) => ({ default: m.ChemReaction3DLab }))
);
const ChemOrbitalVsepr3DLab = lazy(() =>
  import('./ChemOrbitalVsepr3DLab').then((m) => ({ default: m.ChemOrbitalVsepr3DLab }))
);
const BioCellAtlas3DLab = lazy(() =>
  import('./BioCellAtlas3DLab').then((m) => ({ default: m.BioCellAtlas3DLab }))
);
const BioDnaCrispr3DLab = lazy(() =>
  import('./BioDnaCrispr3DLab').then((m) => ({ default: m.BioDnaCrispr3DLab }))
);
const BiologySandboxes = lazy(() =>
  import('../biology/BiologySandboxes').then((m) => ({ default: m.BiologySandboxes }))
);
const BiologyLifeSandboxLab = lazy(() =>
  import('../biology/BiologyLifeSandboxLab').then((m) => ({ default: m.BiologyLifeSandboxLab }))
);
const MathSandboxSuite = lazy(() =>
  import('./MathSandboxSuite').then((m) => ({ default: m.MathSandboxSuite }))
);
const ChemFuturePeriodicSandbox = lazy(() =>
  import('./ChemFuturePeriodicSandbox').then((m) => ({ default: m.ChemFuturePeriodicSandbox }))
);
const ChemFreeResearch3DSandbox = lazy(() =>
  import('./ChemFreeResearch3DSandbox').then((m) => ({ default: m.ChemFreeResearch3DSandbox }))
);
const BioAnatomyExplorer3DSandbox = lazy(() =>
  import('./BioAnatomyExplorer3DSandbox').then((m) => ({ default: m.BioAnatomyExplorer3DSandbox }))
);

interface SubjectProLabsPanelProps {
  subjectZone: PreSubjectZoneId;
  onEarnXP?: (xp: number) => void;
  onNavigateSubject?: (subject: SubjectType) => void;
  titleVi?: string;
  titleEn?: string;
}

const STUDIO_GUIDE_STEPS: Partial<Record<FutureLabTabId, { vi: string[]; en: string[] }>> = {
  what_if_physics_3d: {
    vi: [
      'Chọn 1 trong 4 kịch bản vũ trụ có sẵn hoặc kéo thanh trượt hằng số G, lực 1/rⁿ, tốc độ ánh sáng c và hằng số Planck h.',
      'Kéo chuột trên khung 3D để xoay góc nhìn và cuộn chuột để phóng to/thu nhỏ quỹ đạo hành tinh.',
      'Quan sát bảng thông số Telemetry và khung Phân tích hệ quả vật lí tự động cập nhật theo thời gian thực.',
    ],
    en: [
      'Pick one of 4 universe presets or drag sliders for G, inverse-power law 1/rⁿ, speed of light c, and Planck constant h.',
      'Drag on the 3D viewport to orbit the camera and scroll to zoom into planetary trajectories.',
      'Monitor live Telemetry gauges and the automatic Physical Consequence Analysis panel.',
    ],
  },
  algo_city_3d: {
    vi: [
      'Chọn kiến trúc thuật toán muốn khám phá: Dijkstra 3D, Quy Hoạch Động DP 2D hoặc Cây Phân Đoạn (Segment Tree 3D).',
      'Dùng thanh điều khiển Chạy / Tạm dừng / Đi từng bước / Đặt lại để quan sát từng pha xử lí của thuật toán.',
      'Bật chế độ Quá tải TLE (Bottleneck Overflow) để xem hiện tượng nghẽn nút cổ chai ngay trên thành phố 3D.',
    ],
    en: [
      'Select an algorithm architecture: 3D Dijkstra, 2D Dynamic Programming, or 3D Segment Tree.',
      'Use Play, Pause, Step, and Reset controls to inspect each execution phase step by step.',
      'Toggle TLE Bottleneck Overflow mode to witness real-time congestion and slowdown on the 3D city.',
    ],
  },
  assembly_3d: {
    vi: [
      'Chọn 1 trong 4 mô hình 3D (Động cơ V4, Đồng hồ Tourbillon, Drone FPV hoặc Hộp số Hành tinh) và bật chế độ Hướng dẫn hoặc Thử thách Tốc độ.',
      'Kéo thả trực tiếp linh kiện 3D nổi vào khung hologram phát sáng, chạm vào thẻ linh kiện ở khay dưới, hoặc nhấn Tự Lắp Ráp.',
      'Khi lắp đạt 100%, bấm Khởi Động / Chạy Thử để quan sát cơ cấu vận hành thực tế hoặc kéo thanh Tách lớp 3D.',
    ],
    en: [
      'Choose any of the 4 3D models (V4 Engine, Tourbillon Watch, FPV Drone, or Planetary Gearbox) and switch between Guided and Hardcore modes.',
      'Drag floating 3D parts onto glowing hologram target slots, click parts in the bottom inventory tray, or run Auto Assemble.',
      'Once 100% assembled, launch the Live Mechanism Test Run or scrub the Exploded View slider.',
    ],
  },
  solar_system_3d: {
    vi: [
      'Chọn Mặt Trời hoặc 1 trong 8 hành tinh ở khay dưới (hoặc chạm trực tiếp trên cảnh 3D) để camera tự động bay tới và khóa mục tiêu.',
      'Kéo thanh thời gian 1800–2100 bên dưới hoặc bấm Thực / 1 ngày/s / 1 tháng/s / 1 năm/s để quan sát vị trí thiên văn thực tế.',
      'Xem khoảng cách từ Trái Đất tính theo AU và thời gian ánh sáng (light-min), bật tắt đường quỹ đạo hoặc nhãn tên thiên thể.',
    ],
    en: [
      'Click the Sun or any of the 8 planets in the bottom dock (or directly in 3D space) to fly to and track that world.',
      'Scrub the 1800–2100 ephemeris timeline or pick Live / 1 day/s / 1 month/s / 1 year/s speeds.',
      'Inspect live distance from Earth in AU and light-minutes, and toggle orbital curves or world labels.',
    ],
  },
  typing_parroto_sandbox: {
    vi: [
      'Chọn chế độ SynFox Săn Từ (Anh–Việt, C++, Python, Báo cáo) hoặc Gõ Đoạn Văn Đếm Giờ (tải file / dán bài bất kỳ).',
      'Chọn độ khó Dễ · Thường · Khó hoặc tự kéo thanh thời gian quy định và đổi mức đồ họa ngay trên thanh trên.',
      'Giữ chuỗi Combo để kích hoạt Đóng băng / EMP / Khiên và nhận XP luyện tốc độ tay.',
    ],
    en: [
      'Switch between SynFox Arcade and Timed Passage Arena (upload or paste any text).',
      'Select Easy, Normal, or Hard difficulty and test animated 3D/2D backdrops in the top bar.',
      'Chain combos for Freeze/EMP/Shield power-ups and track WPM.',
    ],
  },
};

export const SubjectProLabsPanel: React.FC<SubjectProLabsPanelProps> = ({
  subjectZone,
  onEarnXP,
  onNavigateSubject,
  titleVi,
  titleEn,
}) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { location, navigate, selectSubject } = useNavigation();
  const { openModal: openRemoteModal, controllerCount } = useRemoteController();

  const studios = useMemo(
    () => PRE_STUDIOS.filter((s) => s.subjectZone === subjectZone),
    [subjectZone]
  );

  const [selectedId, setSelectedId] = useState<FutureLabTabId>(() => {
    const matched = studios.find((s) => s.id === location.futureTab);
    return matched ? matched.id : studios[0]?.id || 'what_if_physics_3d';
  });

  useEffect(() => {
    const matched = studios.find((s) => s.id === location.futureTab);
    if (matched) {
      setSelectedId(matched.id);
    } else if (!studios.some((s) => s.id === selectedId) && studios[0]) {
      setSelectedId(studios[0].id);
    }
  }, [location.futureTab, studios, selectedId]);

  const [showIntro, setShowIntro] = useState(false);
  const [bioSuiteView, setBioSuiteView] = useState<'life' | 'classic'>('life');
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activeStudio = useMemo(
    () => studios.find((s) => s.id === selectedId) || studios[0],
    [studios, selectedId]
  );
  const currentIdx = studios.findIndex((s) => s.id === activeStudio?.id);
  const prevStudio = currentIdx > 0 ? studios[currentIdx - 1] : studios[studios.length - 1];
  const nextStudio =
    currentIdx >= 0 && currentIdx < studios.length - 1 ? studios[currentIdx + 1] : studios[0];

  const {
    isRecording,
    recordSeconds,
    toggleRecording,
    stopRecording,
    supported: videoSupported,
  } = useCanvasRecorder(
    () => stageRef.current?.querySelector('canvas') as HTMLCanvasElement | null,
    `synapse-${subjectZone}-${activeStudio?.id || 'lab'}`
  );

  const selectStudio = (id: FutureLabTabId) => {
    stopRecording();
    setSelectedId(id);
    navigate({ futureTab: id, synapseMode: 'catalog' }, { replace: true });
  };

  if (!activeStudio) return null;

  const ActiveIcon = activeStudio.icon || Cpu;
  const guideSteps = useMemo(() => {
    const found = STUDIO_GUIDE_STEPS[activeStudio.id];
    if (found) return isEn ? found.en : found.vi;
    return isEn
      ? [
          'Interact directly with the 3D/4D canvas: drag to rotate, scroll to zoom, and click parts to inspect.',
          'Adjust parameters, presets, or controls in the workbench to test scientific hypotheses.',
          'Use the Fullscreen button inside the 3D stage or QR 3D Remote for classroom presentation.',
        ]
      : [
          'Tương tác trực tiếp trên khung 3D/4D: kéo chuột xoay góc nhìn, cuộn chuột thu phóng và chạm vào đối tượng để soi chi tiết.',
          'Điều chỉnh thông số, kịch bản mẫu hoặc thanh điều khiển trong xưởng để kiểm chứng giả thuyết.',
          'Dùng nút Toàn màn hình ngay góc khung 3D hoặc QR 3D để trình chiếu trực quan trên lớp.',
        ];
  }, [activeStudio.id, isEn]);

  return (
    <div ref={stageRef} className="space-y-4">
      {/* Subject Pro Studio Selector & Actions Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${activeStudio.iconBgClass}`}
            >
              <ActiveIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isEn
                  ? titleEn || `3D Labs & Sandboxes (${studios.length})`
                  : titleVi || `Phòng Lab 3D/4D & Sandbox (${studios.length})`}
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                {isEn ? activeStudio.titleEn : activeStudio.titleVi}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => selectStudio(prevStudio.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
              title={isEn ? prevStudio.titleEn : prevStudio.titleVi}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEn ? 'Prev' : 'Trước'}</span>
            </button>
            <button
              type="button"
              onClick={() => selectStudio(nextStudio.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
              title={isEn ? nextStudio.titleEn : nextStudio.titleVi}
            >
              <span className="hidden sm:inline">{isEn ? 'Next' : 'Tiếp'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <RecordVideoButton
              isRecording={isRecording}
              recordSeconds={recordSeconds}
              onToggle={toggleRecording}
              supported={videoSupported}
              compact
              isEn={isEn}
            />
            <button
              type="button"
              onClick={openRemoteModal}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                controllerCount > 0
                  ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                  : 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20'
              }`}
              title={isEn ? 'QR 3D Phone Controller' : 'Quét QR dùng Điện thoại điều khiển 3D'}
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'QR 3D' : 'QR 3D'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowIntro((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Info className="w-3.5 h-3.5" />
              <span>{showIntro ? (isEn ? 'Hide Guide' : 'Ẩn hướng dẫn') : isEn ? 'Guide' : 'Hướng dẫn'}</span>
              {showIntro ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Clean Single-Row/Wrapped Studio Chips */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
          {studios.map((st) => {
            const Icon = st.icon;
            const active = st.id === activeStudio.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => selectStudio(st.id)}
                title={isEn ? st.titleEn : st.titleVi}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 dark:bg-sky-600 border-sky-400 text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400/70'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : st.accentTextClass}`} />
                <span>{isEn ? st.shortEn : st.shortVi}</span>
              </button>
            );
          })}
        </div>

        {showIntro && (
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
            <div className="lg:col-span-5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <BookOpen className="w-3.5 h-3.5" style={{ color: activeStudio.accentHex }} />
                <span>{isEn ? 'Introduction' : 'Giới thiệu'}</span>
              </div>
              <p className="leading-relaxed text-slate-700 dark:text-slate-200">
                {isEn ? activeStudio.descEn : activeStudio.descVi}
              </p>
            </div>
            <div className="lg:col-span-3 space-y-1.5 lg:border-l lg:border-slate-200/80 dark:lg:border-slate-800 lg:pl-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Sparkles className="w-3.5 h-3.5" style={{ color: activeStudio.accentHex }} />
                <span>{isEn ? 'Highlights' : 'Tính năng'}</span>
              </div>
              <p className="leading-relaxed text-slate-700 dark:text-slate-200">
                {isEn ? activeStudio.specsEn : activeStudio.specsVi}
              </p>
            </div>
            <div className="lg:col-span-4 space-y-1.5 lg:border-l lg:border-slate-200/80 dark:lg:border-slate-800 lg:pl-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Compass className="w-3.5 h-3.5" style={{ color: activeStudio.accentHex }} />
                <span>{isEn ? 'Quick Guide' : 'Thao tác nhanh'}</span>
              </div>
              <ol className="space-y-1 text-slate-700 dark:text-slate-200">
                {guideSteps.map((step, i) => (
                  <li key={i}>
                    {i + 1}. {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </section>

      {/* Active 3D/4D Studio Viewport (each studio handles its own useSimFullscreen) */}
      <div>
        {activeStudio.id === 'what_if_physics_3d' && <WhatIfPhysics3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'algo_city_3d' && <AlgoCity3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'quantum_holodeck_3d' && <QuantumHolodeck3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'universe_forge_3d' && <UniverseForge3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'nanobot_bioswarm_4d' && <NanobotBioSwarm4DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'timemachine_holo_3d' && <TimeMachineHolo3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'tech_teardown_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-amber-300 font-mono">Loading 3D Hardware Workbench...</div>}>
            <TechTeardown3DLab onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'assembly_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-orange-300 font-mono">Loading 3D Assembly Studio...</div>}>
            <AssemblyStudio3DLab onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'solar_system_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-amber-300 font-mono">Loading Solar System 3D...</div>}>
            <SolarSystem3DLab onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'spatial_gesture_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-teal-300 font-mono">Loading Spatial 3D &amp; WebAR...</div>}>
            <SpatialGesture3DLab
              onNavigate={onNavigateSubject || selectSubject}
              onEarnXP={onEarnXP}
              initialCoopRoomCode={location.coopRoomCode}
              coopInviteMeta={location.coopInviteMeta}
              onConsumeCoopRoom={() =>
                navigate({ coopRoomCode: null, coopInviteMeta: null }, { replace: true })
              }
            />
          </Suspense>
        )}
        {activeStudio.id === 'rocket_launch_3d' && <RocketLaunch3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'jet_engine_3d' && <JetPropulsion3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'four_d_lectures' && <FourDLecture3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'robotics_ik_3d' && <RoboticsIK3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'cannon_ballistics_3d' && <CannonBallistics3DLab onEarnXP={onEarnXP} />}
        {activeStudio.id === 'megastructures' && (
          <SynapseV2Studio
            embeddedInPre
            onNavigate={onNavigateSubject || selectSubject}
            onEarnXP={onEarnXP}
          />
        )}
        {activeStudio.id === 'galaxy3d' && <NeuralGalaxyTwin3D language={language} />}
        {activeStudio.id === 'text_to_sim' && <TextToSimStudio language={language} />}
        {activeStudio.id === 'paper_to_sim' && <PaperToSimPanel language={language} />}
        {activeStudio.id === 'audio_fft' && <AudioFFT3DLab language={language} />}
        {activeStudio.id === 'silicon_neural' && <SiliconNeuralPlayground />}
        {activeStudio.id === 'phone_sensor_lab' && (
          <PhoneSensorPhysicsLab initialRoomCode={location.sensorRoomCode} />
        )}
        {activeStudio.id === 'dual_hand_sandbox' && <DualHandGPUParticleLab />}
        {activeStudio.id === 'typing_parroto_sandbox' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-sky-300 font-mono">Loading SynFox Typing Arena...</div>}>
            <TypingParrotoSandbox onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'chem_reaction_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-amber-300 font-mono">Loading Chemistry Reaction 3D...</div>}>
            <ChemReaction3DLab onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'chem_orbital_vsepr_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-sky-300 font-mono">Loading Orbitals &amp; VSEPR 3D...</div>}>
            <ChemOrbitalVsepr3DLab onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'bio_cell_atlas_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-emerald-300 font-mono">Loading Eukaryotic Cell Atlas 3D...</div>}>
            <BioCellAtlas3DLab onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'bio_dna_crispr_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-cyan-300 font-mono">Loading DNA &amp; CRISPR-Cas9 3D...</div>}>
            <BioDnaCrispr3DLab onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'bio_sandbox_suite' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-teal-300 font-mono">Loading Biology Sandbox Suite...</div>}>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5">
                <button
                  type="button"
                  onClick={() => setBioSuiteView('life')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    bioSuiteView === 'life'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  Sandbox Kiến tạo Sự sống
                </button>
                <button
                  type="button"
                  onClick={() => setBioSuiteView('classic')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    bioSuiteView === 'classic'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  6 Phòng Sinh học Chuyên đề
                </button>
              </div>
              {bioSuiteView === 'life' ? <BiologyLifeSandboxLab isEn={isEn} /> : <BiologySandboxes isEn={isEn} />}
            </div>
          </Suspense>
        )}
        {activeStudio.id === 'math_sandbox_suite' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-indigo-300 font-mono">Loading Math Sandbox...</div>}>
            <MathSandboxSuite isEn={isEn} />
          </Suspense>
        )}
        {activeStudio.id === 'chem_future_periodic_sandbox' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-cyan-300 font-mono">Loading Future Periodic Table 118...</div>}>
            <ChemFuturePeriodicSandbox onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'chem_free_research_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-emerald-300 font-mono">Loading Virtual 3D Chemistry Lab...</div>}>
            <ChemFreeResearch3DSandbox onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'bio_anatomy_explorer_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-teal-300 font-mono">Loading 3D Human Anatomy...</div>}>
            <BioAnatomyExplorer3DSandbox initialRealm="human" onEarnXP={onEarnXP} />
          </Suspense>
        )}
        {activeStudio.id === 'bio_animal_anatomy_3d' && (
          <Suspense fallback={<div className="h-[480px] rounded-xl bg-slate-950 flex items-center justify-center text-xs text-amber-300 font-mono">Loading 3D Animal Anatomy...</div>}>
            <BioAnatomyExplorer3DSandbox initialRealm="animal" onEarnXP={onEarnXP} />
          </Suspense>
        )}
      </div>
    </div>
  );
};
