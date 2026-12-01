import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Crosshair,
  Droplets,
  FlipHorizontal2,
  HeartPulse,
  Leaf,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ScanEye,
  Scissors,
  Sparkles,
  Sun,
  Tag,
  Thermometer,
  Wind,
  Zap,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { useBackgroundTheme } from '../../../context/BackgroundContext';
import { detectSoftwareGl, scheduleSyncedGlFrame } from '../../future/Pre3DViewportBar';
import { GPUParticlePool } from '../../../lib/three3DEnhancements';
import { BioMaterialVault } from '../engine/bioMaterials';
import { disposeObjectTreeFull } from '../engine/bioGltfLoader';
import { AtlasCameraPreset, ClippingPlaneAxis } from '../engine/anatomyAtlasTypes';
import {
  CameraPose,
  computeAtlasPresetCameraPose,
  computeFocusPoseFromBox3,
  computeZoomStepPose,
  stepSmoothCameraTransition
} from '../engine/bioCameraFocus';
import { captureCanvasPng } from '../../common/SimProToolkit';
import { useSimFullscreen } from '../../common/SimFullscreenShell';
import { applySphericalOrbitDelta } from '../../../lib/remoteControlBus';
import {
  buildRoleplay3DScene,
  RoleDomain,
  Roleplay3DBundle,
  RoleplayClimateId,
  RoleplayPartMetadata,
  RoleplaySpeciesId
} from '../engine/bioRoleplay3DBuilder';

type TraitId =
  | 'deep_root'
  | 'thick_cuticle'
  | 'aerenchyma'
  | 'moist_skin'
  | 'efficient_wings'
  | 'osmo_shield'
  | 'thick_blubber';

interface StageDef {
  title: string;
  bioFocus: string;
  goalText: string;
}

interface SpeciesSpec {
  id: RoleplaySpeciesId;
  domain: RoleDomain;
  nameVi: string;
  habitatVi: string;
  adaptationVi: string;
  specialActionLabel: string;
  unlockTraitId: TraitId;
  stages: [StageDef, StageDef, StageDef, StageDef];
}

interface TraitCard {
  id: TraitId;
  nameVi: string;
  effectVi: string;
  forDomain: RoleDomain | 'all';
}

const TRAIT_CARDS: TraitCard[] = [
  { id: 'deep_root', nameVi: 'Rễ cọc siêu sâu', effectVi: '+45% hút nước ngầm khi hạn hán', forDomain: 'plant' },
  { id: 'thick_cuticle', nameVi: 'Lớp sáp Cutin & Gai dày', effectVi: 'Giảm 55% thoát hơi nước ban ngày', forDomain: 'plant' },
  { id: 'aerenchyma', nameVi: 'Mô khí & Rễ thở', effectVi: 'Cấp O₂ cho rễ trong vùng ngập/ô nhiễm', forDomain: 'plant' },
  { id: 'moist_skin', nameVi: 'Da tiết nhầy giữ ẩm', effectVi: 'Giảm mất nước & tăng hô hấp qua da', forDomain: 'animal' },
  { id: 'efficient_wings', nameVi: 'Cơ bay & Biến thái tối ưu', effectVi: 'Giảm 35% tiêu hao ATP khi di chuyển', forDomain: 'animal' },
  { id: 'osmo_shield', nameVi: 'Màng mang lọc độc tố', effectVi: 'Chịu môi trường thiếu O₂ & ô nhiễm nước', forDomain: 'animal' },
  { id: 'thick_blubber', nameVi: 'Mỡ cách nhiệt & Ngụy trang', effectVi: 'Ổn định thân nhiệt khi khí hậu cực đoan', forDomain: 'animal' }
];

const CLIMATES: { id: RoleplayClimateId; nameVi: string; tempBias: number; waterDrain: number; o2Penalty: number }[] = [
  { id: 'normal', nameVi: 'Tự nhiên cân bằng', tempBias: 0, waterDrain: 1.0, o2Penalty: 0 },
  { id: 'drought', nameVi: 'Hạn hán khắc nghiệt', tempBias: 7, waterDrain: 1.75, o2Penalty: 4 },
  { id: 'pollution', nameVi: 'Ô nhiễm & Thiếu O₂', tempBias: 2, waterDrain: 1.2, o2Penalty: 22 },
  { id: 'warming', nameVi: 'Biến đổi khí hậu (+4°C)', tempBias: 4, waterDrain: 1.45, o2Penalty: 10 }
];

const SPECIES_LIST: SpeciesSpec[] = [
  {
    id: 'bean',
    domain: 'plant',
    nameVi: 'Cây Đậu (Thực vật C3)',
    habitatVi: 'Đất đồng bằng đủ nắng ẩm',
    adaptationVi: 'Tính hướng sáng ở thân, hướng đất/nước ở rễ & đóng mở khí khổng theo nắng.',
    specialActionLabel: 'Tiết mật & Hướng sáng',
    unlockTraitId: 'deep_root',
    stages: [
      { title: '1. Hạt giống (Ngủ nghỉ)', bioFocus: 'Kích hoạt enzyme amylase khi đủ ẩm & ấm (22–32°C)', goalText: 'Đủ độ ẩm & nhiệt độ để nảy mầm' },
      { title: '2. Cây mầm & Sinh trưởng', bioFocus: 'Hướng đất/nước ở rễ, hướng sáng ở thân để tích ATP', goalText: 'Phân bổ rễ + thân lá đạt 100% sinh trưởng' },
      { title: '3. Trưởng thành & Khí khổng', bioFocus: 'Mở khí khổng hút CO₂ khi mát; đóng tránh héo lúc nắng gắt', goalText: 'Tích lũy ATP & tránh héo quá độ' },
      { title: '4. Ra hoa, Thụ phấn & Tạo hạt', bioFocus: 'Tạo sắc tố & mật hoa thu hút côn trùng thụ phấn', goalText: 'Kích hoạt thụ phấn để hoàn thành vòng đời' }
    ]
  },
  {
    id: 'cactus',
    domain: 'plant',
    nameVi: 'Cây Xương Rồng (Sa mạc)',
    habitatVi: 'Sa mạc nắng gắt, ít mưa',
    adaptationVi: 'Biến lá thành gai giảm thoát nước, thân mọng nước & mở khí khổng ban đêm (CAM).',
    specialActionLabel: 'Biến lá thành gai (CAM)',
    unlockTraitId: 'thick_cuticle',
    stages: [
      { title: '1. Hạt ngủ nghỉ chờ mưa', bioFocus: 'Vỏ hạt dày chịu nóng, chờ cơn mưa hiếm hoi để nảy mầm', goalText: 'Giữ nước và kích hoạt nảy mầm' },
      { title: '2. Mọc rễ nông lan rộng', bioFocus: 'Phân bổ rễ ăn nông lan rộng hứng nhanh giọt mưa bề mặt', goalText: 'Tích trữ nước vào thân mọng' },
      { title: '3. Biến lá thành gai (CAM)', bioFocus: 'Đóng khí khổng ban ngày nắng gắt, chỉ mở ban đêm hút CO₂', goalText: 'Hoạt hóa thích nghi gai & giữ nước > 40%' },
      { title: '4. Nở hoa sa mạc & Kết quả', bioFocus: 'Nở hoa nhanh thu hút bọ/chim thụ phấn tạo thế hệ hạt mới', goalText: 'Tạo hạt giống sa mạc thành công' }
    ]
  },
  {
    id: 'mangrove',
    domain: 'plant',
    nameVi: 'Cây Đước (Rừng ngập mặn)',
    habitatVi: 'Bãi bùn ven biển thủy triều',
    adaptationVi: 'Rễ chống đứng vững trước sóng & rễ thở (khí sinh) lấy O₂ từ không khí trong bùn lầy.',
    specialActionLabel: 'Mọc rễ chống & Rễ thở',
    unlockTraitId: 'aerenchyma',
    stages: [
      { title: '1. Trụ mầm (Thai sinh)', bioFocus: 'Hạt nảy mầm ngay trên cây mẹ, cắm xuống bùn khi thủy triều rút', goalText: 'Cắm trụ mầm bám bùn thành công' },
      { title: '2. Hình thành Rễ chống', bioFocus: 'Phát triển hệ rễ chống hình nơm giữ thân trước sóng triều', goalText: 'Mọc rễ chống vững chắc' },
      { title: '3. Mọc Rễ thở khí sinh', bioFocus: 'Rễ mọc ngược lên mặt bùn lấy O₂ & tuyến tiết muối mặn', goalText: 'Duy trì O₂ rễ và áp suất thẩm thấu' },
      { title: '4. Ra hoa & Phát tán trụ mầm', bioFocus: 'Thụ phấn nhờ gió/côn trùng và hình thành trụ mầm mới', goalText: 'Hoàn tất vòng đời rừng ngập mặn' }
    ]
  },
  {
    id: 'frog',
    domain: 'animal',
    nameVi: 'Ếch đồng (Lưỡng cư)',
    habitatVi: 'Ao nước ngọt & bờ cỏ ẩm',
    adaptationVi: 'Biến thái hoàn toàn: Mang → Tiêu biến mang & mọc phổi → Lên cạn giữ ẩm hô hấp qua da.',
    specialActionLabel: 'Bắt mồi / Giữ ẩm da',
    unlockTraitId: 'moist_skin',
    stages: [
      { title: '1. Trứng (Dưới nước)', bioFocus: 'Bọc nhầy bảo vệ phôi, phụ thuộc nhiệt độ nước & tránh cá nhỏ', goalText: 'Giữ ấm ổn định để nở thành nòng nọc' },
      { title: '2. Nòng nọc (Hô hấp mang)', bioFocus: 'Bơi bằng đuôi, thở mang dưới nước, ăn tảo thủy sinh tích ATP', goalText: 'Ăn tảo & tích lũy đủ năng lượng biến thái' },
      { title: '3. Nòng nọc mọc chân (Hình thành phổi)', bioFocus: 'Đuôi & mang tiêu biến dần, phổi mở rộng — phải ngoi lên thở!', goalText: 'Ngoi lên mặt nước thở O₂ & hoàn tất mọc 4 chân' },
      { title: '4. Ếch trưởng thành (Lưỡng cư)', bioFocus: 'Săn mồi trên cạn bằng lưỡi, giữ ẩm da để thở qua da & sinh sản', goalText: 'Săn mồi, giữ da ẩm & đẻ trứng duy trì nòi giống' }
    ]
  },
  {
    id: 'butterfly',
    domain: 'animal',
    nameVi: 'Bướm (Biến thái hoàn toàn)',
    habitatVi: 'Vườn hoa & tán lá',
    adaptationVi: 'Trứng → Sâu bướm ăn lá → Nhộng tái cấu trúc mô → Bướm bay thụ phấn hoa.',
    specialActionLabel: 'Hút mật & Thụ phấn',
    unlockTraitId: 'efficient_wings',
    stages: [
      { title: '1. Trứng trên mặt lá', bioFocus: 'Ấp nhiệt mặt trời vừa phải, tránh bị kiến/chim phát hiện', goalText: 'Đủ ấm để nở thành sâu non' },
      { title: '2. Sâu bướm (Ấu trùng)', bioFocus: 'Ăn lá non liên tục tích trữ protein & lipid cho kén nhộng', goalText: 'Ăn lá đạt 100% dự trữ ATP' },
      { title: '3. Nhộng trong kén', bioFocus: 'Phân giải tế bào cũ, hình thành cánh & mắt kép bằng hô hấp ống khí', goalText: 'Giữ O₂ và thân nhiệt ổn định trong kén' },
      { title: '4. Bướm trưởng thành', bioFocus: 'Bay hút mật hoa & phát tán hạt phấn giúp cây thụ phấn', goalText: 'Hút mật & hoàn thành vòng đời thụ phấn' }
    ]
  },
  {
    id: 'salmon',
    domain: 'animal',
    nameVi: 'Cá Hồi (Di cư bẩm sinh)',
    habitatVi: 'Suối ngọt → Đại dương → Ngược dòng',
    adaptationVi: 'Thay đổi cơ chế điều hòa áp suất thẩm thấu ngọt/mặn & tập tính định vị mùi về nguồn đẻ trứng.',
    specialActionLabel: 'Vượt thác / Điều hòa muối',
    unlockTraitId: 'osmo_shield',
    stages: [
      { title: '1. Trứng dưới sỏi suối ngọt', bioFocus: 'Cần nước chảy giàu O₂ hòa tan và nhiệt độ lạnh sạch', goalText: 'Duy trì O₂ > 50% để cá bột nở' },
      { title: '2. Cá con nước ngọt', bioFocus: 'Ăn phù du, ghi nhớ mùi hóa học đặc trưng của dòng suối quê', goalText: 'Tích lũy ATP chuẩn bị xuôi dòng ra biển' },
      { title: '3. Cá trưởng thành đại dương', bioFocus: 'Thích nghi nước mặn qua mang thải muối, săn cá nhỏ tăng kích thước', goalText: 'Tích lũy năng lượng vượt đại dương' },
      { title: '4. Ngược dòng đẻ trứng', bioFocus: 'Tập tính bẩm sinh bơi ngược thác về đúng suối nguồn đẻ trứng', goalText: 'Vượt dòng xiết về thượng nguồn sinh sản' }
    ]
  },
  {
    id: 'polar_bear',
    domain: 'animal',
    nameVi: 'Gấu Bắc Cực (Hàn đới)',
    habitatVi: 'Băng trôi & vùng cực lạnh giá',
    adaptationVi: 'Lông trắng ngụy trang, lớp mỡ dày cách nhiệt & hạ chuyển hóa ngủ đông giữ ATP.',
    specialActionLabel: 'Ngụy trang / Ngủ đông giữ ATP',
    unlockTraitId: 'thick_blubber',
    stages: [
      { title: '1. Gấu con trong hang tuyết', bioFocus: 'Dựa vào thân nhiệt hang tuyết (-5°C bên ngoài) & sữa mẹ giàu mỡ', goalText: 'Giữ ấm cơ thể & tích năng lượng đầu đời' },
      { title: '2. Gấu non tập săn trên băng', bioFocus: 'Học tập tính săn mồi bên lỗ thở hải cẩu & bơi giữa băng trôi', goalText: 'Săn mồi thành công & tránh kiệt sức lạnh' },
      { title: '3. Trưởng thành tích lớp mỡ', bioFocus: 'Ngụy trang lông trắng trên tuyết, tích dày lớp mỡ chống rét', goalText: 'Tích trữ ATP & mỡ trước mùa đông' },
      { title: '4. Vượt mùa khắc nghiệt / Sinh sản', bioFocus: 'Hạ nhịp tim khi ngủ đông tiết kiệm ATP hoặc nuôi thế hệ mới', goalText: 'Sinh tồn qua mùa băng tan khắc nghiệt' }
    ]
  }
];

interface SimTarget3D {
  id: number;
  kind: 'food' | 'predator' | 'pollinator';
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
}

export const OrganismRoleplaySandbox: React.FC<{ isEn?: boolean }> = () => {
  const { perfMode } = useBackgroundTheme();
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  const [domain, setDomain] = useState<RoleDomain>('plant');
  const [speciesId, setSpeciesId] = useState<RoleplaySpeciesId>('bean');
  const [climateId, setClimateId] = useState<RoleplayClimateId>('normal');
  const [xrayMode, setXrayMode] = useState<boolean>(false);
  const [playing, setPlaying] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const [showSelectionLabel, setShowSelectionLabel] = useState<boolean>(true);

  // Studio Dissection & Cross-Section State (matches HumanAnatomyAtlasStudio)
  const [explodePct, setExplodePct] = useState<number>(0);
  const [clipAxis, setClipAxis] = useState<ClippingPlaneAxis>('none');
  const [clipOffset, setClipOffset] = useState<number>(0);
  const [clipFlip, setClipFlip] = useState<boolean>(false);

  const [stageIdx, setStageIdx] = useState<number>(0);
  const [stageProgress, setStageProgress] = useState<number>(15);
  const [atp, setAtp] = useState<number>(78);
  const [water, setWater] = useState<number>(74);
  const [bodyTemp, setBodyTemp] = useState<number>(26);
  const [oxygen, setOxygen] = useState<number>(85);

  const [isDaytime, setIsDaytime] = useState<boolean>(true);
  const [stomataOpen, setStomataOpen] = useState<boolean>(true);
  const [rootAlloc, setRootAlloc] = useState<number>(50);
  const [morphAdapted, setMorphAdapted] = useState<boolean>(false);
  const [pollinated, setPollinated] = useState<boolean>(false);
  const [hidingCamo, setHidingCamo] = useState<boolean>(false);
  const [skinMoist, setSkinMoist] = useState<number>(80);

  const [unlockedTraits, setUnlockedTraits] = useState<TraitId[]>([]);
  const [activeTraits, setActiveTraits] = useState<TraitId[]>([]);
  const [lifecycleCompletedCount, setLifecycleCompletedCount] = useState<number>(0);
  const [inspectedPart, setInspectedPart] = useState<RoleplayPartMetadata | null>(null);
  const [hoveredPart, setHoveredPart] = useState<RoleplayPartMetadata | null>(null);

  const [causeAlert, setCauseAlert] = useState<{
    level: 'info' | 'warn' | 'ok';
    title: string;
    detail: string;
  }>({
    level: 'info',
    title: 'Bắt đầu vòng đời sinh học 3D',
    detail: 'Xoay mô hình 3D chuẩn Studio để quan sát cấu tạo cơ thể, bật X-Ray xem giải phẫu bên trong và cắt lớp mặt phẳng X/Y/Z.'
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneBundleRef = useRef<Roleplay3DBundle | null>(null);
  const vaultRef = useRef<BioMaterialVault | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const cameraLerpRef = useRef<CameraPose | null>(null);
  const labelOverlayRef = useRef<HTMLDivElement | null>(null);

  const targetsRef = useRef<SimTarget3D[]>([]);
  const nextIdRef = useRef<number>(1);
  const playerPosRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0.2, z: 0 });
  const playerTargetRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0.2, z: 0 });
  const facingYawRef = useRef<number>(0);

  useSimFullscreen(isFullscreen, () => setIsFullscreen(false));

  const species = useMemo(
    () => SPECIES_LIST.find((s) => s.id === speciesId) || SPECIES_LIST[0],
    [speciesId]
  );
  const climate = useMemo(
    () => CLIMATES.find((c) => c.id === climateId) || CLIMATES[0],
    [climateId]
  );

  const spawnTargetsForSpecies = (sp: SpeciesSpec) => {
    const arr: SimTarget3D[] = [];
    const baseFoodY = sp.id === 'butterfly' ? 0.85 : sp.id === 'frog' || sp.id === 'salmon' ? 0.12 : 0.28;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const rad = 0.8 + Math.random() * 1.4;
      arr.push({
        id: nextIdRef.current++,
        kind: 'food',
        x: Math.cos(ang) * rad,
        y: baseFoodY + (Math.random() - 0.5) * 0.25,
        z: Math.sin(ang) * rad,
        vx: (Math.random() - 0.5) * 0.45,
        vz: (Math.random() - 0.5) * 0.45
      });
    }
    for (let i = 0; i < 2; i++) {
      arr.push({
        id: nextIdRef.current++,
        kind: 'predator',
        x: (i === 0 ? -1 : 1) * 1.65,
        y: baseFoodY + 0.05,
        z: (Math.random() - 0.5) * 1.4,
        vx: (Math.random() > 0.5 ? 1 : -1) * 0.65,
        vz: (Math.random() - 0.5) * 0.45
      });
    }
    targetsRef.current = arr;
  };

  const resetRun = (nextSpeciesId = speciesId) => {
    const sp = SPECIES_LIST.find((s) => s.id === nextSpeciesId) || SPECIES_LIST[0];
    setDomain(sp.domain);
    setSpeciesId(sp.id);
    setStageIdx(0);
    setStageProgress(12);
    setAtp(78);
    setWater(sp.id === 'cactus' ? 68 : 75);
    setBodyTemp(sp.id === 'polar_bear' ? 37 : sp.id === 'cactus' ? 32 : 25);
    setOxygen(86);
    setStomataOpen(sp.id !== 'cactus');
    setIsDaytime(true);
    setMorphAdapted(false);
    setPollinated(false);
    setHidingCamo(false);
    setSkinMoist(85);
    setInspectedPart(null);
    setHoveredPart(null);
    setExplodePct(0);
    setClipAxis('none');
    setClipOffset(0);
    setClipFlip(false);

    const startY = sp.id === 'frog' || sp.id === 'salmon' ? 0.1 : sp.id === 'butterfly' ? 0.55 : 0.24;
    playerPosRef.current = { x: 0, y: startY, z: 0 };
    playerTargetRef.current = { x: 0, y: startY, z: 0 };
    spawnTargetsForSpecies(sp);

    setCauseAlert({
      level: 'info',
      title: `Nhập vai: ${sp.nameVi}`,
      detail: `${sp.stages[0].bioFocus}. Hãy đáp ứng điều kiện sinh lý để tiến hóa qua 4 giai đoạn.`
    });
  };

  useEffect(() => {
    resetRun('bean');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stateRef = useRef({
    domain,
    speciesId,
    climate,
    xrayMode,
    playing,
    stageIdx,
    stageProgress,
    atp,
    water,
    bodyTemp,
    oxygen,
    isDaytime,
    stomataOpen,
    rootAlloc,
    morphAdapted,
    pollinated,
    hidingCamo,
    skinMoist,
    activeTraits,
    perfMode,
    autoOrbit,
    showSelectionLabel,
    explodePct,
    clipAxis,
    clipOffset,
    clipFlip,
    inspectedPartId: inspectedPart?.id || null,
    hoveredPartId: hoveredPart?.id || null
  });
  stateRef.current = {
    domain,
    speciesId,
    climate,
    xrayMode,
    playing,
    stageIdx,
    stageProgress,
    atp,
    water,
    bodyTemp,
    oxygen,
    isDaytime,
    stomataOpen,
    rootAlloc,
    morphAdapted,
    pollinated,
    hidingCamo,
    skinMoist,
    activeTraits,
    perfMode,
    autoOrbit,
    showSelectionLabel,
    explodePct,
    clipAxis,
    clipOffset,
    clipFlip,
    inspectedPartId: inspectedPart?.id || null,
    hoveredPartId: hoveredPart?.id || null
  };

  const toggleTrait = (tId: TraitId) => {
    setActiveTraits((prev) =>
      prev.includes(tId) ? prev.filter((x) => x !== tId) : [...prev, tId]
    );
  };

  const handleToggleStomata = (open: boolean) => {
    setStomataOpen(open);
    if (open && isDaytime) {
      setXrayMode(true);
      setCauseAlert({
        level: 'warn',
        title: 'Cảnh báo Sinh lý: Mở khí khổng giữa trưa nắng!',
        detail:
          speciesId === 'cactus'
            ? 'Xương rồng mở khí khổng ban ngày sẽ làm H₂O bốc hơi ồ ạt! Thực vật CAM phải đóng ban ngày và mở vào ban đêm.'
            : 'Chế độ X-Ray 3D hiển thị hai tế bào hạt đậu mở rộng: hơi nước thoát ra mạnh để hút CO₂ quang hợp!'
      });
    } else if (!open) {
      setCauseAlert({
        level: 'ok',
        title: 'Đã đóng khí khổng bảo vệ tế bào',
        detail: 'Giảm tối đa thất thoát H₂O qua lỗ khí. Lưu ý cần mở lại khi mát để hấp thu CO₂ cho quang hợp.'
      });
    }
  };

  const handleSpecialAction = () => {
    if (domain === 'plant') {
      if (stageIdx === 3) {
        setPollinated(true);
        setStageProgress(100);
        setCauseAlert({
          level: 'ok',
          title: 'Thụ phấn & Tạo hạt thành công!',
          detail:
            speciesId === 'mangrove'
              ? 'Trụ mầm thai sinh đã hình thành sẵn sàng cắm xuống bùn ngập mặn.'
              : 'Hoa đã thu hút côn trùng/gió truyền hạt phấn, hình thành hạt giống thế hệ mới.'
        });
      } else {
        setMorphAdapted(true);
        setStageProgress((p) => Math.min(100, p + 25));
        setCauseAlert({
          level: 'ok',
          title: `Kích hoạt thích nghi: ${species.specialActionLabel}`,
          detail: species.adaptationVi
        });
      }
    } else {
      if (speciesId === 'frog' && stageIdx === 2) {
        playerTargetRef.current = { x: playerPosRef.current.x, y: 0.62, z: playerPosRef.current.z };
        setOxygen((o) => Math.min(100, o + 35));
        setCauseAlert({
          level: 'ok',
          title: 'Ngoi lên mặt nước hít O₂ bằng phổi mới!',
          detail: 'Giai đoạn mọc chân: mang đang tiêu biến nên ếch bắt buộc lên mặt nước thở O₂ không khí.'
        });
      } else if (speciesId === 'frog' && stageIdx === 3) {
        setSkinMoist(95);
        setWater((w) => Math.min(100, w + 20));
        setAtp((a) => Math.min(100, a + 12));
        setCauseAlert({
          level: 'ok',
          title: 'Giữ ẩm da & Phóng lưỡi săn côn trùng',
          detail: 'Da ếch luôn cần ẩm để trao đổi khí O₂/CO₂ trực tiếp qua mạng lưới mao mạch dưới da.'
        });
      } else if (speciesId === 'polar_bear') {
        setHidingCamo((h) => !h);
        setAtp((a) => Math.min(100, a + 14));
        setCauseAlert({
          level: 'ok',
          title: !hidingCamo ? 'Ngụy trang / Ngủ đông tiết kiệm ATP' : 'Rời trạng thái ngủ đông để săn mồi',
          detail: 'Gấu Bắc Cực hạ nhịp tim & chuyển hóa chất béo lớp mỡ dưới da để sống sót qua mùa giá rét.'
        });
      } else {
        setAtp((a) => Math.min(100, a + 16));
        setStageProgress((p) => Math.min(100, p + 18));
        setCauseAlert({
          level: 'ok',
          title: species.specialActionLabel,
          detail: species.adaptationVi
        });
      }
    }
  };

  const advanceStageOrFinish = () => {
    if (stageIdx < 3) {
      const next = stageIdx + 1;
      setStageIdx(next);
      setStageProgress(15);
      if (speciesId === 'frog' && next === 3) {
        playerTargetRef.current = { x: -1.45, y: 0.72, z: -0.95 };
      }
      setCauseAlert({
        level: 'ok',
        title: `Chuyển giai đoạn: ${species.stages[next].title}`,
        detail: species.stages[next].bioFocus
      });
    } else {
      const rewardTrait = species.unlockTraitId;
      setUnlockedTraits((prev) => (prev.includes(rewardTrait) ? prev : [...prev, rewardTrait]));
      setActiveTraits((prev) => (prev.includes(rewardTrait) ? prev : [...prev, rewardTrait]));
      setLifecycleCompletedCount((c) => c + 1);
      const traitInfo = TRAIT_CARDS.find((t) => t.id === rewardTrait);
      setCauseAlert({
        level: 'ok',
        title: `Hoàn thành vòng đời ${species.nameVi}!`,
        detail: `Đã mở khóa thẻ tiến hóa "${traitInfo?.nameVi}": ${traitInfo?.effectVi}. Hãy thử nghiệm ở môi trường khắc nghiệt hơn!`
      });
      setStageIdx(0);
      setStageProgress(15);
      setPollinated(false);
    }
  };

  const focusPartById = (partId: string) => {
    const bundle = sceneBundleRef.current;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!bundle || !cam || !ctrl) return;
    const box = bundle.getWorldBoxForPart(partId);
    if (!box.isEmpty()) {
      cameraLerpRef.current = computeFocusPoseFromBox3(box, {
        fovDeg: cam.fov,
        aspect: cam.aspect,
        padding: 1.65,
        minRadius: 0.2,
        minDistance: 1.0,
        maxDistance: 8.5,
        currentCameraPos: cam.position,
        currentTarget: ctrl.target
      });
    }
  };

  const setCameraPreset = (preset: AtlasCameraPreset) => {
    const bundle = sceneBundleRef.current;
    const cam = cameraRef.current;
    if (!bundle || !cam) return;
    const targetBox =
      inspectedPart && preset !== 'reset'
        ? bundle.getWorldBoxForPart(inspectedPart.id)
        : bundle.getFullSpecimenBox();
    const box = targetBox.isEmpty() ? bundle.getFullSpecimenBox() : targetBox;
    cameraLerpRef.current = computeAtlasPresetCameraPose(preset, box, cam.fov, cam.aspect);
  };

  const handleZoomStep = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const nextPos = computeZoomStepPose(cam.position, ctrl.target, factor, 0.9, 10.5);
    cameraLerpRef.current = { position: nextPos, target: ctrl.target.clone() };
  };

  // Physiological Tick Loop (1 Hz biological telemetry updates)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const s = stateRef.current;
      if (!s.playing) return;

      const hasDeepRoot = s.activeTraits.includes('deep_root');
      const hasCuticle = s.activeTraits.includes('thick_cuticle');
      const hasAerenchyma = s.activeTraits.includes('aerenchyma');
      const hasMoistSkin = s.activeTraits.includes('moist_skin');
      const hasEffWings = s.activeTraits.includes('efficient_wings');
      const hasOsmoShield = s.activeTraits.includes('osmo_shield');
      const hasBlubber = s.activeTraits.includes('thick_blubber');

      if (s.domain === 'plant') {
        const envTemp = (s.isDaytime ? 33 : 20) + s.climate.tempBias;
        setBodyTemp(Math.round(envTemp * 0.85));

        const rootFactor = s.rootAlloc / 100;
        const leafFactor = 1 - rootFactor;
        const waterIn = ((hasDeepRoot ? 5.2 : 3.4) * rootFactor) / Math.max(0.8, s.climate.waterDrain * 0.7);

        let transpireLoss = s.stomataOpen ? (s.isDaytime ? 5.6 : 1.8) : 0.7;
        if (s.speciesId === 'cactus' && s.morphAdapted) transpireLoss *= 0.42;
        if (hasCuticle) transpireLoss *= 0.45;
        transpireLoss *= s.climate.waterDrain;

        const nextWater = Math.max(5, Math.min(100, s.water + waterIn - transpireLoss));
        setWater(Math.round(nextWater));

        const canPhotosynth =
          s.stomataOpen &&
          (s.isDaytime || (s.speciesId === 'cactus' && !s.isDaytime)) &&
          nextWater > 18;
        const atpDelta = canPhotosynth ? 5.5 * leafFactor + 1.5 : -1.8;
        const nextAtp = Math.max(5, Math.min(100, s.atp + atpDelta));
        setAtp(Math.round(nextAtp));

        let o2Level =
          s.speciesId === 'mangrove' && !s.morphAdapted
            ? 58 - s.climate.o2Penalty
            : 88 - s.climate.o2Penalty * 0.5;
        if (hasAerenchyma) o2Level = Math.min(98, o2Level + 24);
        setOxygen(Math.max(15, Math.min(100, Math.round(o2Level))));

        if (nextWater < 22 && s.stomataOpen && s.isDaytime) {
          setCauseAlert({
            level: 'warn',
            title: 'Héo sinh lý do thoát hơi nước mạnh!',
            detail: 'Nước giảm dưới 22%: Hãy đóng khí khổng hoặc tăng phân bổ rễ để hút thêm nước!'
          });
        }

        if (nextAtp > 35 && nextWater > 25 && o2Level > 30) {
          const gain = s.stageIdx === 0 ? (nextWater > 45 ? 10 : 3) : 6.5;
          setStageProgress((p) => Math.min(100, Math.round(p + gain)));
        }
      } else {
        const py = playerPosRef.current.y;
        const inWater =
          s.speciesId === 'salmon' ||
          (s.speciesId === 'frog' && (s.stageIdx <= 2 ? py < 0.48 : py < 0.54));

        let targetT =
          s.speciesId === 'polar_bear'
            ? 37 + (s.climate.tempBias > 3 && !hasBlubber ? 2.5 : 0)
            : 23 + s.climate.tempBias * 0.8;
        if (hasBlubber && s.speciesId === 'polar_bear') targetT = 37;
        setBodyTemp(Math.round(targetT));

        let o2Delta = 1.5;
        if (s.speciesId === 'frog' && s.stageIdx === 2 && py < 0.42) {
          o2Delta = -6.5;
        } else if (s.speciesId === 'frog' && s.stageIdx === 3 && s.skinMoist < 35) {
          o2Delta = -4.2;
        } else if (s.climate.id === 'pollution' && !hasOsmoShield) {
          o2Delta = -3.8;
        }
        const nextO2 = Math.max(10, Math.min(100, s.oxygen + o2Delta));
        setOxygen(Math.round(nextO2));

        let waterDelta = inWater ? 4.5 : -2.2 * s.climate.waterDrain;
        if (hasMoistSkin) waterDelta += 1.4;
        const nextWater = Math.max(12, Math.min(100, s.water + waterDelta));
        setWater(Math.round(nextWater));
        if (s.speciesId === 'frog') {
          setSkinMoist((m) =>
            Math.max(10, Math.min(100, Math.round(m + (inWater ? 8 : -3 * s.climate.waterDrain))))
          );
        }

        let atpBurn = s.hidingCamo ? -0.9 : -2.2;
        if (hasEffWings) atpBurn *= 0.65;
        const nextAtp = Math.max(5, Math.min(100, s.atp + atpBurn));
        setAtp(Math.round(nextAtp));

        if (s.speciesId === 'frog' && s.stageIdx === 2 && nextO2 < 45) {
          setCauseAlert({
            level: 'warn',
            title: 'Thiếu O₂ khi Nòng nọc mọc chân!',
            detail: 'Mang đang tiêu biến: hãy bấm nút Ngoi lên mặt nước thở O₂ ngay!'
          });
        } else if (s.speciesId === 'frog' && s.stageIdx === 3 && s.skinMoist < 40) {
          setCauseAlert({
            level: 'warn',
            title: 'Da Ếch bị khô — suy giảm hô hấp qua da!',
            detail: 'Ếch cần giữ ẩm da liên tục. Hãy chạm xuống nước hoặc bấm Giữ ẩm da!'
          });
        }

        if (nextAtp > 35 && nextO2 > 35) {
          setStageProgress((p) =>
            Math.min(100, Math.round(p + (s.stageIdx === 0 || s.stageIdx === 2 ? 9 : 4)))
          );
        }
      }
    }, 900);
    return () => window.clearInterval(timer);
  }, []);

  // Persistent Three.js Medical Studio PBR WebGLRenderer Setup (aligned with HumanAnatomyAtlasStudio)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 720;
    const h = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b121c);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.05, 60);
    camera.position.set(3.45, 2.35, 4.25);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    canvasRef.current = renderer.domElement;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.78;
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.9;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 0.42, 0);
    controls.update();
    controlsRef.current = controls;

    const cancelLerp = () => {
      cameraLerpRef.current = null;
    };
    controls.addEventListener('start', cancelLerp);

    // Calibrated Three-Point Studio Lighting matching HumanAnatomyAtlasStudio
    scene.add(new THREE.HemisphereLight(0xeef6ff, 0x16202e, 0.78));

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.55);
    keyLight.position.set(3.8, 5.2, 4.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -3.6;
      keyLight.shadow.camera.right = 3.6;
      keyLight.shadow.camera.top = 3.6;
      keyLight.shadow.camera.bottom = -2.0;
      keyLight.shadow.bias = -0.0004;
    }
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const fillLight = new THREE.DirectionalLight(0xcce2ff, 0.68);
    fillLight.position.set(-3.6, 2.4, 2.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xd8f0ff, 0.62);
    rimLight.position.set(0, 3.2, -4.0);
    scene.add(rimLight);

    const gpuPool = new GPUParticlePool(150, 0.04, 0x38bdf8, 0x4ade80);
    scene.add(gpuPool.mesh);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPt = { x: 0, y: 0 };
    let lastHoverAt = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      return true;
    };

    const onPointerDown = (ev: PointerEvent) => {
      downPt = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.buttons !== 0 || ev.pointerType === 'touch') return;
      const bundle = sceneBundleRef.current;
      if (!bundle) return;
      const now = performance.now();
      if (now - lastHoverAt < 65) return;
      lastHoverAt = now;
      if (!updatePointer(ev)) return;
      raycaster.setFromCamera(pointer, camera);
      const hit = bundle.pickPartAtRay(raycaster);
      const nextMeta = hit ? bundle.partMetaMap.get(hit.partId) || null : null;
      if ((nextMeta?.id || null) !== stateRef.current.hoveredPartId) {
        setHoveredPart(nextMeta);
        renderer.domElement.style.cursor = nextMeta ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - downPt.x, ev.clientY - downPt.y) > 6) return;
      const bundle = sceneBundleRef.current;
      if (!bundle) return;
      if (!updatePointer(ev)) return;
      raycaster.setFromCamera(pointer, camera);

      const hit = bundle.pickPartAtRay(raycaster);
      if (hit) {
        const meta = bundle.partMetaMap.get(hit.partId);
        if (meta) {
          setInspectedPart(meta);
          requestAnimationFrame(() => focusPartById(meta.id));
        }
      }

      if (stateRef.current.domain === 'animal') {
        const floorHits = raycaster.intersectObject(bundle.habitatFloor, false);
        if (floorHits.length > 0) {
          const pt = floorHits[0].point;
          const r = Math.hypot(pt.x, pt.z);
          const clampedScale = r > 2.35 ? 2.35 / r : 1;
          const baseY =
            stateRef.current.speciesId === 'frog' || stateRef.current.speciesId === 'salmon'
              ? 0.12
              : stateRef.current.speciesId === 'butterfly'
              ? 0.65
              : 0.24;
          playerTargetRef.current = {
            x: pt.x * clampedScale,
            y: baseY,
            z: pt.z * clampedScale
          };
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let disposed = false;
    let cancelFrame = () => {};
    let elapsed = 0;
    let last = performance.now();
    let emitAcc = 0;
    const scratchProj = new THREE.Vector3();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      if (s.playing) elapsed += dt;

      // Crisp calibrated medical/biome background without muddying contrast
      if (s.xrayMode) {
        scene.background = new THREE.Color(0x08101c);
        keyLight.intensity = 1.38;
      } else if (s.domain === 'plant' && !s.isDaytime) {
        scene.background = new THREE.Color(0x070d18);
        keyLight.intensity = 0.75;
      } else {
        scene.background = new THREE.Color(0x0b121c);
        keyLight.intensity = 1.58;
      }

      if (s.domain === 'animal' && s.playing) {
        const pp = playerPosRef.current;
        const pt = playerTargetRef.current;
        const dx = pt.x - pp.x;
        const dy = pt.y - pp.y;
        const dz = pt.z - pp.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 0.03) {
          const spd = s.stageIdx === 0 ? 0.15 : 1.55;
          const step = Math.min(dist, spd * dt);
          pp.x += (dx / dist) * step;
          pp.y += (dy / dist) * step;
          pp.z += (dz / dist) * step;
          if (Math.hypot(dx, dz) > 0.04) {
            facingYawRef.current = Math.atan2(-dz, dx);
          }
        }

        const list = targetsRef.current;
        for (let i = 0; i < list.length; i++) {
          const tg = list[i];
          tg.x += tg.vx * dt;
          tg.z += tg.vz * dt;
          if (Math.hypot(tg.x, tg.z) > 2.35) {
            tg.vx *= -1;
            tg.vz *= -1;
          }
          if (Math.hypot(tg.x - pp.x, tg.z - pp.z) < 0.42) {
            if (tg.kind === 'food' && s.stageIdx !== 0) {
              const ang = Math.random() * Math.PI * 2;
              const rad = 0.8 + Math.random() * 1.4;
              tg.x = Math.cos(ang) * rad;
              tg.z = Math.sin(ang) * rad;
              setAtp((a) => Math.min(100, a + 16));
              setStageProgress((p) => Math.min(100, p + 14));
            } else if (tg.kind === 'predator' && !s.hidingCamo) {
              tg.x = -tg.x;
              setAtp((a) => Math.max(5, a - 14));
              setCauseAlert({
                level: 'warn',
                title: 'Bị thiên địch tấn công!',
                detail: 'Tiêu hao ATP để trốn chạy! Bật Ngụy trang hoặc nhấp mặt sàn di chuyển né tránh.'
              });
            }
          }
        }
      }

      if (s.playing) {
        emitAcc += dt;
        if (emitAcc > 0.075) {
          emitAcc = 0;
          if (s.domain === 'plant') {
            if (s.xrayMode) {
              gpuPool.spawn((Math.random() - 0.5) * 0.14, -0.65, (Math.random() - 0.5) * 0.14, 0, 1.35, 0, 0.85, 1.2, 0x38bdf8);
            }
            if (s.stomataOpen && s.isDaytime) {
              gpuPool.spawn(1.68 + (Math.random() - 0.5) * 0.15, 1.35, 0.25, (Math.random() - 0.5) * 0.3, 0.85, 0, 0.7, 0.85, s.xrayMode ? 0x38bdf8 : 0x4ade80);
            }
          } else {
            const pp = playerPosRef.current;
            gpuPool.spawn(pp.x + (Math.random() - 0.5) * 0.3, pp.y, pp.z + (Math.random() - 0.5) * 0.3, 0, 0.75, 0, 0.75, 0.9, s.xrayMode ? 0xfb7185 : 0x38bdf8);
          }
        }
        gpuPool.update(dt, 0);
      }

      sceneBundleRef.current?.update(
        {
          speciesId: s.speciesId,
          domain: s.domain,
          stageIdx: s.stageIdx,
          stageProgress: s.stageProgress,
          xrayMode: s.xrayMode,
          isDaytime: s.isDaytime,
          stomataOpen: s.stomataOpen,
          rootAlloc: s.rootAlloc,
          morphAdapted: s.morphAdapted,
          pollinated: s.pollinated,
          water: s.water,
          atp: s.atp,
          oxygen: s.oxygen,
          hidingCamo: s.hidingCamo,
          climateId: s.climate.id,
          playerWorldPos: playerPosRef.current,
          facingYaw: facingYawRef.current,
          selectedPartId: s.inspectedPartId,
          hoveredPartId: s.hoveredPartId,
          clipAxis: s.clipAxis,
          clipOffset: s.clipOffset,
          clipFlip: s.clipFlip,
          explode: s.explodePct / 100
        },
        targetsRef.current,
        elapsed
      );

      if (cameraLerpRef.current) {
        const done = stepSmoothCameraTransition(
          camera,
          controls.target,
          cameraLerpRef.current,
          isSoftwareGl ? Math.max(dt * 3, 0.14) : dt,
          isSoftwareGl ? 14 : 8.5
        );
        if (done) cameraLerpRef.current = null;
      }

      if (s.autoOrbit) {
        applySphericalOrbitDelta(
          camera,
          controls.target,
          dt * 0.35,
          0,
          0,
          controls.minDistance,
          controls.maxDistance
        );
      }

      controls.update();
      renderer.render(scene, camera);

      const lblEl = labelOverlayRef.current;
      if (lblEl) {
        if (s.showSelectionLabel && s.inspectedPartId && sceneBundleRef.current) {
          const b = sceneBundleRef.current.getWorldBoxForPart(s.inspectedPartId);
          if (!b.isEmpty()) {
            scratchProj.set((b.min.x + b.max.x) * 0.5, b.max.y, (b.min.z + b.max.z) * 0.5);
            scratchProj.project(camera);
            if (scratchProj.z >= -1 && scratchProj.z <= 1) {
              const cw = renderer.domElement.clientWidth;
              const ch = renderer.domElement.clientHeight;
              const sx = (scratchProj.x * 0.5 + 0.5) * cw;
              const sy = (-scratchProj.y * 0.5 + 0.5) * ch;
              lblEl.style.display = 'block';
              lblEl.style.transform = `translate3d(${Math.round(
                Math.max(12, Math.min(cw - 220, sx))
              )}px, ${Math.round(Math.max(12, Math.min(ch - 48, sy - 32)))}px, 0)`;
            } else {
              lblEl.style.display = 'none';
            }
          } else {
            lblEl.style.display = 'none';
          }
        } else {
          lblEl.style.display = 'none';
        }
      }

      scheduleSyncedGlFrame(renderer, isSoftwareGl, tick, (fn) => {
        cancelFrame = fn;
      });
    };

    scheduleSyncedGlFrame(renderer, isSoftwareGl, tick, (fn) => {
      cancelFrame = fn;
    });

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 460;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    if (ro) ro.observe(container);

    return () => {
      disposed = true;
      cancelFrame();
      ro?.disconnect();
      controls.removeEventListener('start', cancelLerp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      if (sceneBundleRef.current) {
        scene.remove(sceneBundleRef.current.root);
        disposeObjectTreeFull(sceneBundleRef.current.root);
        sceneBundleRef.current = null;
      }
      vaultRef.current?.disposeAll();
      vaultRef.current = null;
      gpuPool.dispose();
      controls.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [isSoftwareGl]);

  // Rebuild 3D species & lifecycle stage model cleanly
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (sceneBundleRef.current) {
      scene.remove(sceneBundleRef.current.root);
      disposeObjectTreeFull(sceneBundleRef.current.root);
      sceneBundleRef.current = null;
    }
    vaultRef.current?.disposeAll();

    const vault = new BioMaterialVault(8, isSoftwareGl);
    vaultRef.current = vault;
    const bundle = buildRoleplay3DScene(speciesId, stageIdx, vault, isSoftwareGl);
    scene.add(bundle.root);
    sceneBundleRef.current = bundle;
    setInspectedPart(null);
    setHoveredPart(null);
  }, [speciesId, stageIdx, isSoftwareGl]);

  const activeStage = species.stages[stageIdx];

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[220] h-[100dvh] w-screen bg-slate-950 p-2 sm:p-3 flex flex-col gap-3 overflow-y-auto'
          : 'space-y-4'
      }
    >
      {/* Top Role Selector + Climate + Studio Actions */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-2.5 text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDomain('plant');
                resetRun('bean');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap border ${
                domain === 'plant'
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Leaf className="w-3.5 h-3.5" />
              <span>1. Nhập vai Thực vật (3 loài)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDomain('animal');
                resetRun('frog');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap border ${
                domain === 'animal'
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <HeartPulse className="w-3.5 h-3.5" />
              <span>2. Nhập vai Động vật (4 loài)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setXrayMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap border ${
                xrayMode
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-slate-900 text-cyan-300 border-cyan-500/40 hover:bg-slate-800'
              }`}
            >
              <ScanEye className="w-3.5 h-3.5" />
              <span>{xrayMode ? 'X-Quang Giải phẫu: BẬT' : 'X-Quang Giải phẫu'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSelectionLabel((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                showSelectionLabel
                  ? 'bg-teal-600 border-teal-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Nhãn chọn</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoOrbit((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                autoOrbit
                  ? 'bg-teal-600 border-teal-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <RotateCw className={`w-3.5 h-3.5 ${autoOrbit ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Xoay 360°</span>
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{playing ? 'Tạm dừng' : 'Chạy'}</span>
            </button>
            <button
              type="button"
              onClick={() => captureCanvasPng(canvasRef.current, `roleplay-${speciesId}-s${stageIdx + 1}`)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              title="Chụp ảnh 3D PNG"
            >
              <Camera className="w-3.5 h-3.5 text-emerald-400" />
            </button>
            <button
              type="button"
              onClick={() => resetRun(speciesId)}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
              title="Bắt đầu lại vòng đời"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
              title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Species Picker inside chosen Domain */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
          <div className="flex flex-wrap gap-1.5">
            {SPECIES_LIST.filter((sp) => sp.domain === domain).map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => resetRun(sp.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap border ${
                  speciesId === sp.id
                    ? 'bg-teal-600 border-teal-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {sp.nameVi}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400">Môi trường thử thách:</span>
            {CLIMATES.map((cl) => (
              <button
                key={cl.id}
                type="button"
                onClick={() => setClimateId(cl.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap border ${
                  climateId === cl.id
                    ? 'bg-amber-500 border-amber-300 text-slate-950 font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {cl.nameVi}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main 3D Studio Viewport + Physiological Telemetry & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-slate-950 overflow-hidden flex flex-col">
          {/* Studio Camera Stage */}
          <div className="relative flex-1 min-h-[400px] sm:min-h-[470px] bg-[#0b121c] overflow-hidden">
            <div
              ref={mountRef}
              className="absolute inset-0 cursor-grab active:cursor-grabbing touch-none"
            />

            {/* Selected Part Floating Callout */}
            <div
              ref={labelOverlayRef}
              style={{ display: 'none' }}
              className="pointer-events-none absolute top-0 left-0 z-10 rounded-lg border border-teal-400/70 bg-slate-950/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg whitespace-nowrap"
            >
              {inspectedPart?.nameVi}
            </div>

            {/* Hover Part Readout Pill */}
            {hoveredPart && (
              <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[calc(100%-225px)] truncate rounded-lg border border-slate-700 bg-slate-950/95 px-2.5 py-1 text-xs text-slate-100 shadow-md">
                <span className="font-bold text-teal-300">{hoveredPart.nameVi}</span>{' '}
                <span className="text-[10px] font-mono text-slate-400">· {hoveredPart.systemVi}</span>
              </div>
            )}

            {/* 8-Button Studio Camera Toolbar (matching HumanAnatomyAtlasStudio) */}
            <div className="absolute top-3 right-3 z-10 rounded-xl border border-slate-700/90 bg-slate-950/95 p-1.5 flex flex-col gap-1 shadow-lg">
              <div className="grid grid-cols-4 gap-1 text-[10px] font-bold">
                {(
                  [
                    ['front', 'Trước'],
                    ['back', 'Sau'],
                    ['left', 'Trái'],
                    ['right', 'Phải'],
                    ['top', 'Trên'],
                    ['bottom', 'Dưới'],
                    ['iso', '3/4'],
                    ['reset', 'Đặt lại']
                  ] as const
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCameraPreset(id)}
                    className="px-1.5 py-1 rounded bg-slate-800 hover:bg-teal-600 text-slate-200 hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-end gap-1 pt-0.5 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => handleZoomStep(0.76)}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title="Phóng to"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleZoomStep(1.28)}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title="Thu nhỏ"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Explode & Cross-Section Slicing Dock */}
          <div className="border-t border-slate-800 bg-slate-900/95 px-3 py-2 flex flex-col xl:flex-row xl:items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-amber-300 shrink-0">Tách lớp X-Ray:</span>
              <input
                type="range"
                min={0}
                max={100}
                step={2}
                value={explodePct}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setExplodePct(v);
                  if (v > 0 && !xrayMode) setXrayMode(true);
                }}
                className="w-24 sm:w-32 accent-amber-400 h-1.5 cursor-pointer"
              />
              <span className="font-mono text-amber-200 w-9 tabular-nums">{explodePct}%</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 font-bold text-sky-300 shrink-0">
                <Scissors className="w-3.5 h-3.5" />
                <span>Cắt lớp:</span>
              </span>
              {(
                [
                  ['none', 'Tắt'],
                  ['sagittal', 'Dọc giữa'],
                  ['coronal', 'Trán'],
                  ['transverse', 'Ngang']
                ] as const
              ).map(([axis, lbl]) => (
                <button
                  key={axis}
                  type="button"
                  onClick={() => setClipAxis(axis)}
                  className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                    clipAxis === axis
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
              {clipAxis !== 'none' && (
                <>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={clipOffset}
                    onChange={(e) => setClipOffset(Number(e.target.value))}
                    className="w-20 sm:w-24 accent-sky-400 h-1.5 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setClipFlip((f) => !f)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                    title="Đổi nửa giữ lại"
                  >
                    <FlipHorizontal2 className="w-3 h-3" /> Đảo
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 4 Physiological Telemetry Gauges */}
          <div className="border-t border-slate-800 bg-slate-950 p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-slate-100">
            <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-400" /> Năng lượng ATP
              </div>
              <div className="text-lg font-mono font-extrabold tabular-nums text-amber-400">{atp}%</div>
              <div className="h-1.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
                <div className="h-full bg-amber-400 transition-all" style={{ width: `${atp}%` }} />
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-sky-400" /> Lượng nước
              </div>
              <div className="text-lg font-mono font-extrabold tabular-nums text-sky-400">{water}%</div>
              <div className="h-1.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
                <div className="h-full bg-sky-400 transition-all" style={{ width: `${water}%` }} />
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-rose-400" /> Nhiệt cơ thể
              </div>
              <div className="text-lg font-mono font-extrabold tabular-nums text-rose-400">{bodyTemp}°C</div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">{climate.nameVi}</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-emerald-400" /> Nồng độ O₂
              </div>
              <div className="text-lg font-mono font-extrabold tabular-nums text-emerald-400">{oxygen}%</div>
              <div className="h-1.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
                <div className="h-full bg-emerald-400 transition-all" style={{ width: `${oxygen}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Lifecycle Stage, Roleplay Actions, Clicked Part Dossier & Diagnostic */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-4 text-slate-100">
          <div className="rounded-xl border border-teal-500/40 bg-teal-500/10 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-bold text-teal-300 uppercase">
                Giai đoạn {stageIdx + 1}/4
              </span>
              <span className="font-mono font-bold tabular-nums text-teal-300">
                Tiến độ: {stageProgress}%
              </span>
            </div>
            <h3 className="text-sm font-extrabold text-white">{activeStage.title}</h3>
            <p className="text-xs text-slate-300">{activeStage.bioFocus}</p>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-teal-500 transition-all" style={{ width: `${stageProgress}%` }} />
            </div>
            <button
              type="button"
              disabled={stageProgress < 100}
              onClick={advanceStageOrFinish}
              className="w-full py-2 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer"
            >
              {stageIdx < 3
                ? stageProgress >= 100
                  ? 'Tiến hóa sang Giai đoạn tiếp theo →'
                  : `Đang tích lũy (${activeStage.goalText})`
                : stageProgress >= 100
                ? 'Hoàn tất Vòng đời & Mở khóa Thẻ Tính trạng ★'
                : `Hoàn thiện giai đoạn cuối (${activeStage.goalText})`}
            </button>
          </div>

          {domain === 'plant' ? (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setIsDaytime((d) => !d)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    isDaytime ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-100'
                  }`}
                >
                  {isDaytime ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{isDaytime ? 'Ban ngày (Nắng)' : 'Ban đêm (Mát)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStomata(true)}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    stomataOpen ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Mở khí khổng
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStomata(false)}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    !stomataOpen ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Đóng khí khổng
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between font-semibold text-slate-200">
                  <span>Phân bổ ATP: Rễ ({rootAlloc}%) ↔ Thân &amp; Lá ({100 - rootAlloc}%)</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={85}
                  value={rootAlloc}
                  onChange={(e) => setRootAlloc(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </label>

              <button
                type="button"
                onClick={handleSpecialAction}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600/20 border border-emerald-500/45 text-emerald-300 font-bold cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{stageIdx === 3 ? 'Thực hiện Thụ phấn & Tạo hạt' : species.specialActionLabel}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              <div className="rounded-lg bg-slate-900 border border-slate-800 p-2.5 text-slate-300">
                Nhấp trực tiếp lên nền địa hình 3D để di chuyển săn thức ăn (+ATP) và né tránh thiên địch; nhấp vào cơ thể để soi giải phẫu.
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleSpecialAction}
                  className="py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
                >
                  {speciesId === 'frog' && stageIdx === 2
                    ? 'Ngoi lên mặt nước thở'
                    : species.specialActionLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setHidingCamo((h) => !h)}
                  className={`py-2 px-3 rounded-lg font-bold cursor-pointer border ${
                    hidingCamo
                      ? 'bg-purple-600 text-white border-purple-500'
                      : 'bg-slate-900 border-slate-700 text-slate-200'
                  }`}
                >
                  {hidingCamo ? 'Đang Ngụy trang / Lẩn trốn' : 'Bật Ngụy trang tránh địch'}
                </button>
              </div>
            </div>
          )}

          {inspectedPart && (
            <div className="rounded-xl border border-teal-500/45 bg-slate-900 p-3 text-xs space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-teal-300 font-bold">
                    Hồ sơ Bộ phận 3D · {inspectedPart.systemVi}
                  </div>
                  <div className="font-extrabold text-white text-sm">{inspectedPart.nameVi}</div>
                </div>
                <button
                  type="button"
                  onClick={() => focusPartById(inspectedPart.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white text-[10px] font-bold cursor-pointer shrink-0"
                >
                  <Crosshair className="w-3 h-3" /> Tập trung
                </button>
              </div>
              <p className="text-slate-300 leading-relaxed">{inspectedPart.detailVi}</p>
            </div>
          )}

          <div
            className={`rounded-xl border p-3 text-xs space-y-1 ${
              causeAlert.level === 'warn'
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                : causeAlert.level === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                : 'bg-sky-500/10 border-sky-500/30 text-slate-200'
            }`}
          >
            <div className="font-extrabold flex items-center gap-1.5">
              {causeAlert.level === 'warn' ? (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{causeAlert.title}</span>
            </div>
            <p className="leading-relaxed opacity-90">{causeAlert.detail}</p>
          </div>
        </div>
      </div>

      {/* Evolution Trait Tree Strip */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2.5 text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-200">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Cây Tiến hóa &amp; Thẻ Tính trạng ({unlockedTraits.length}/{TRAIT_CARDS.length} đã mở khóa · {lifecycleCompletedCount} vòng đời)</span>
          </div>
          <span className="text-[11px] text-slate-400">Hoàn thành vòng đời để mở khóa — hoặc nhấp thẻ đã mở để trang bị</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2">
          {TRAIT_CARDS.map((card) => {
            const unlocked = unlockedTraits.includes(card.id);
            const active = activeTraits.includes(card.id);
            return (
              <button
                key={card.id}
                type="button"
                disabled={!unlocked}
                onClick={() => toggleTrait(card.id)}
                className={`text-left p-2.5 rounded-xl border text-xs transition-colors ${
                  !unlocked
                    ? 'opacity-45 cursor-not-allowed bg-slate-900/40 border-slate-800'
                    : active
                    ? 'bg-emerald-600/20 border-emerald-400 ring-1 ring-emerald-400 cursor-pointer'
                    : 'bg-slate-900 border-slate-700 hover:border-teal-400 cursor-pointer'
                }`}
              >
                <div className="font-bold text-white truncate">{card.nameVi}</div>
                <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{card.effectVi}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
