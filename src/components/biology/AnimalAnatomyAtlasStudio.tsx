import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronRight,
  Compass,
  Crosshair,
  Database,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FolderUp,
  Keyboard,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Scissors,
  Search,
  Sparkles,
  Tag,
  UserRound,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ATLAS_LAYER_DEFINITIONS,
  AtlasCameraPreset,
  AtlasLayerKey,
  ClippingPlaneAxis,
  createDefaultAtlasLayerVisibility,
} from './engine/anatomyAtlasTypes';
import { BioMaterialVault } from './engine/bioMaterials';
import {
  buildVertebrateAnatomyExplorer,
  VertebrateExplorerBuildResult,
  VertebrateSystemId,
} from './engine/bioVertebrateBuilders';
import {
  ANIMAL_ATLAS_CATALOG,
  ANIMAL_CLASS_META,
  ANIMAL_GUIDED_TOURS,
  ANIMAL_QUICK_SYSTEMS,
  ANIMAL_QUIZ_DECK,
  AnimalAnatomyStructureSpec,
  AnimalGuidedTourSpec,
  AnimalQuizItem,
  getAnimalClassMeta,
  getAnimalLayerForStructure,
  getAnimalQuickSystemSpec,
  getAnimalStructureSpec,
  searchAnimalStructures,
} from './engine/animalAnatomyAtlasData';
import {
  AnatomyQuizItem,
  AnatomyStudyMode,
  AstraQuickSystemId,
} from './engine/humanAnatomyAtlasData';
import {
  CameraPose,
  computeAtlasPresetCameraPose,
  computeFocusPoseFromBox3,
  computeZoomStepPose,
  stepSmoothCameraTransition,
} from './engine/bioCameraFocus';
import { captureCanvasPng, MiniTelemetryChart } from '../common/SimProToolkit';
import { useSimFullscreen } from '../common/SimFullscreenShell';
import { applySphericalOrbitDelta } from '../../lib/remoteControlBus';
import { AnatomyAssetManagerModal } from './AnatomyAssetManagerModal';
import {
  AnatomyGuidedToursPanel,
  AnatomyTypingQuizPanel,
} from './AnatomyStudioPanels';
import {
  AnatomyGltfSlotSpec,
  fetchAnatomyBundledManifest,
  indexGltfSubMeshes,
  loadAnatomyGltfSource,
} from './engine/bioAnatomyAssetSystem';

export interface AnimalAnatomyAtlasStudioProps {
  title?: string;
  heightClass?: string;
  isEn?: boolean;
  embedded?: boolean;
  embeddedBadge?: string;
  initialSpecies?: VertebrateSystemId;
  onBack?: () => void;
  onSwitchToHuman?: () => void;
  onOpenFull3D?: () => void;
  onEarnXP?: (xp: number) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const r = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software/i.test(r);
  } catch {
    return true;
  }
}

export const AnimalAnatomyAtlasStudio: React.FC<AnimalAnatomyAtlasStudioProps> = ({
  title,
  heightClass = 'h-[680px]',
  embeddedBadge,
  initialSpecies = 'animal_mammal',
  onBack,
  onSwitchToHuman,
  onOpenFull3D,
  onEarnXP,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const builderRef = useRef<VertebrateExplorerBuildResult | null>(null);
  const cameraLerpRef = useRef<CameraPose | null>(null);
  const labelOverlayRef = useRef<HTMLDivElement | null>(null);

  const [isSoftwareGl] = useState(() => detectSoftwareGl());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [species, setSpecies] = useState<VertebrateSystemId>(initialSpecies);
  const speciesMeta = useMemo(() => getAnimalClassMeta(species), [species]);

  // Study Mode & Quick Filter State
  const [studyMode, setStudyMode] = useState<AnatomyStudyMode>('explore');
  const [activeQuickId, setActiveQuickId] = useState<AstraQuickSystemId>('all');
  const [liveRunning, setLiveRunning] = useState(true);
  const [bpm, setBpm] = useState(speciesMeta.defaultBpm);

  // Layer & Dissection State (12 layers matching Human Anatomy Atlas 3D)
  const [layerVisibility, setLayerVisibility] = useState<Record<AtlasLayerKey, boolean>>(() => {
    const def = createDefaultAtlasLayerVisibility();
    def.integumentary = true;
    def.reproductive = true;
    return def;
  });
  const [explorationMode, setExplorationMode] = useState<'whole_body' | 'single_organ'>('whole_body');
  const [skinOpacity, setSkinOpacity] = useState(0.16);
  const [muscleOpacity, setMuscleOpacity] = useState(0.42);
  const [boneOpacity, setBoneOpacity] = useState(0.92);
  const [xray, setXray] = useState(false);
  const [explodePct, setExplodePct] = useState(0);
  const [explodeScope, setExplodeScope] = useState<'whole_body' | 'selected_system'>('whole_body');
  const [clipAxis, setClipAxis] = useState<ClippingPlaneAxis>('none');
  const [clipOffset, setClipOffset] = useState(0);
  const [clipFlip, setClipFlip] = useState(false);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [showSelectionLabel, setShowSelectionLabel] = useState(false);
  const [showWaveform, setShowWaveform] = useState(false);

  // Selection / Isolation / Hiding / Tour / Quiz State
  const [selectedOrganId, setSelectedOrganId] = useState<string | null>(null);
  const [hoveredOrganId, setHoveredOrganId] = useState<string | null>(null);
  const [hiddenPartIds, setHiddenPartIds] = useState<string[]>([]);
  const [isolatedPartIds, setIsolatedPartIds] = useState<string[]>([]);
  const [lastClickedOrganId, setLastClickedOrganId] = useState<string | null>(null);
  const [activeTourId, setActiveTourId] = useState(ANIMAL_GUIDED_TOURS[0].id);
  const [activeTourStepIdx, setActiveTourStepIdx] = useState(0);
  const [activeQuizIdx, setActiveQuizIdx] = useState(0);
  const [waveformHistory, setWaveformHistory] = useState<
    Array<{ t: number; pulse: number; breath: number }>
  >([]);

  // Sidebar / Search / Tree / Mobile-Tablet Drawer State
  const [searchQuery, setSearchQuery] = useState('');
  const [systemFilter, setSystemFilter] = useState<AtlasLayerKey | 'all'>('all');
  const [expandedSystems, setExpandedSystems] = useState<Record<string, boolean>>({
    circulatory: true,
    respiratory: true,
    skeletal: true,
  });
  const [mobileTab, setMobileTab] = useState<'viewport' | 'systems' | 'dossier'>('viewport');
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [bundledFiles, setBundledFiles] = useState<string[]>([]);
  const [sessionUploads, setSessionUploads] = useState<Map<string, string>>(() => new Map());
  const [customGltfNote, setCustomGltfNote] = useState<string | null>(null);
  const [sceneReadyCount, setSceneReadyCount] = useState(0);
  const awardedHuntStepsRef = useRef<Set<string>>(new Set());

  // Sync default physiological heart/respiration rate when switching vertebrate class
  useEffect(() => {
    setBpm(speciesMeta.defaultBpm);
  }, [speciesMeta]);

  // Refs for WebGL render loop
  const layerVisRef = useRef(layerVisibility);
  const skinOpRef = useRef(skinOpacity);
  const muscleOpRef = useRef(muscleOpacity);
  const boneOpRef = useRef(boneOpacity);
  const xrayRef = useRef(xray);
  const explodeRef = useRef(explodePct / 100);
  const explodeScopeRef = useRef(explodeScope);
  const clipAxisRef = useRef(clipAxis);
  const clipOffsetRef = useRef(clipOffset);
  const clipFlipRef = useRef(clipFlip);
  const autoOrbitRef = useRef(autoOrbit);
  const liveRunningRef = useRef(liveRunning);
  const bpmRef = useRef(bpm);
  const hoveredRef = useRef(hoveredOrganId);
  const selectedIdsSetRef = useRef<Set<string>>(new Set());
  const hiddenIdsSetRef = useRef<Set<string>>(new Set());
  const isolatedIdsSetRef = useRef<Set<string>>(new Set());
  const showLabelRef = useRef(showSelectionLabel);

  layerVisRef.current = layerVisibility;
  skinOpRef.current = skinOpacity;
  muscleOpRef.current = muscleOpacity;
  boneOpRef.current = boneOpacity;
  xrayRef.current = xray;
  explodeRef.current = explodePct / 100;
  explodeScopeRef.current = explodeScope;
  clipAxisRef.current = clipAxis;
  clipOffsetRef.current = clipOffset;
  clipFlipRef.current = clipFlip;
  autoOrbitRef.current = autoOrbit;
  liveRunningRef.current = liveRunning;
  bpmRef.current = bpm;
  hoveredRef.current = hoveredOrganId;
  showLabelRef.current = showSelectionLabel;
  selectedIdsSetRef.current = useMemo(
    () => (selectedOrganId ? new Set([selectedOrganId]) : new Set()),
    [selectedOrganId]
  );
  hiddenIdsSetRef.current = useMemo(() => new Set(hiddenPartIds), [hiddenPartIds]);
  isolatedIdsSetRef.current = useMemo(() => new Set(isolatedPartIds), [isolatedPartIds]);

  const selectedSpec: AnimalAnatomyStructureSpec | null = useMemo(() => {
    if (!selectedOrganId) return null;
    return getAnimalStructureSpec(selectedOrganId, species) || null;
  }, [selectedOrganId, species]);

  const selectedSpecRef = useRef<AnimalAnatomyStructureSpec | null>(null);
  selectedSpecRef.current = selectedSpec;

  const hoveredSpec = useMemo(() => {
    if (!hoveredOrganId) return null;
    return getAnimalStructureSpec(hoveredOrganId, species) || null;
  }, [hoveredOrganId, species]);

  useEffect(() => {
    const ac = new AbortController();
    void fetchAnatomyBundledManifest(ac.signal).then(setBundledFiles);
    return () => ac.abort();
  }, []);

  useSimFullscreen(isFullscreen, () => setIsFullscreen(false));

  // Focus camera cleanly onto any organ's Box3
  const focusOrganId = useCallback((organId: string) => {
    const builder = builderRef.current;
    const cam = cameraRef.current;
    const orb = controlsRef.current;
    if (!builder || !cam || !orb) return;

    let box = builder.getWorldBoxForParts([organId]);
    if (box.isEmpty()) {
      const b = builder.getBodyBounds();
      box = new THREE.Box3(new THREE.Vector3(...b.min), new THREE.Vector3(...b.max));
    }

    cameraLerpRef.current = computeFocusPoseFromBox3(box, {
      fovDeg: cam.fov,
      aspect: cam.aspect,
      padding: 1.55,
      minRadius: 0.14,
      minDistance: 0.45,
      maxDistance: 9.0,
      currentCameraPos: cam.position,
      currentTarget: orb.target,
    });
  }, []);

  const selectStructure = useCallback(
    (
      spec: AnimalAnatomyStructureSpec,
      opts?: { autoRevealLayer?: boolean; focus?: boolean; autoIsolateIfSingleMode?: boolean }
    ) => {
      if (spec.speciesId && spec.speciesId !== species) {
        setSpecies(spec.speciesId);
      }
      const targetId = spec.parentGroupId || spec.id;
      setSelectedOrganId(targetId);

      const layerKey = getAnimalLayerForStructure(spec);
      if (opts?.autoRevealLayer !== false) {
        setLayerVisibility((prev) => (prev[layerKey] ? prev : { ...prev, [layerKey]: true }));
        if (layerKey === 'muscular' && muscleOpRef.current <= 0.05) setMuscleOpacity(0.55);
        if (layerKey === 'skeletal' && boneOpRef.current <= 0.05) setBoneOpacity(0.92);
        if (layerKey === 'integumentary' && skinOpRef.current <= 0.05) setSkinOpacity(0.28);
      }
      setHiddenPartIds((prev) => prev.filter((id) => id !== targetId));

      if (opts?.autoIsolateIfSingleMode ?? explorationMode === 'single_organ') {
        if (layerKey !== 'integumentary') {
          setIsolatedPartIds([targetId]);
        }
      } else if (isolatedPartIds.length > 0 && !isolatedPartIds.includes(targetId)) {
        setIsolatedPartIds([]);
      }

      if (opts?.focus !== false) {
        window.setTimeout(() => focusOrganId(targetId), 60);
      }
    },
    [species, explorationMode, isolatedPartIds, focusOrganId]
  );

  const setCameraView = useCallback(
    (preset: AtlasCameraPreset) => {
      const builder = builderRef.current;
      const cam = cameraRef.current;
      if (!builder || !cam) return;

      const bounds = builder.getBodyBounds();
      const fullBox = new THREE.Box3(
        new THREE.Vector3(...bounds.min),
        new THREE.Vector3(...bounds.max)
      );

      if (preset === 'reset') {
        cameraLerpRef.current = computeAtlasPresetCameraPose('reset', fullBox, cam.fov, cam.aspect);
        return;
      }

      const targetBox = selectedOrganId
        ? builder.getWorldBoxForParts([selectedOrganId])
        : fullBox;
      cameraLerpRef.current = computeAtlasPresetCameraPose(
        preset,
        targetBox.isEmpty() ? fullBox : targetBox,
        cam.fov,
        cam.aspect
      );
    },
    [selectedOrganId]
  );

  const handleZoomStep = (factor: number) => {
    const cam = cameraRef.current;
    const orb = controlsRef.current;
    if (!cam || !orb) return;
    const nextPos = computeZoomStepPose(cam.position, orb.target, factor, 0.35, 11.0);
    cameraLerpRef.current = { position: nextPos, target: orb.target.clone() };
  };

  const applyQuickSystemPreset = useCallback((quickId: AstraQuickSystemId) => {
    const qs = getAnimalQuickSystemSpec(quickId);
    setActiveQuickId(quickId);
    setLayerVisibility({
      ...qs.enabledSystems,
      integumentary: qs.skinOpacity > 0.02,
    });
    setSkinOpacity(qs.skinOpacity);
    setMuscleOpacity(qs.muscleOpacity);
    setBoneOpacity(qs.boneOpacity);
    setIsolatedPartIds([]);
    setHiddenPartIds([]);
  }, []);

  // Apply Guided Tour step cleanly (auto-switching species + layer + camera + explode)
  const applyTourStep = useCallback(
    (tour: AnimalGuidedTourSpec, stepIdx: number) => {
      const step = tour.steps[stepIdx];
      if (!step) return;
      if (step.speciesId && step.speciesId !== species) {
        setSpecies(step.speciesId);
      }
      applyQuickSystemPreset(step.quickFilter);
      if (typeof step.explodePct === 'number') setExplodePct(step.explodePct);
      else setExplodePct(0);

      if (tour.kind === 'guided_tour') {
        setSelectedOrganId(step.targetStructureId);
      } else {
        setSelectedOrganId(null);
      }
      setLastClickedOrganId(null);

      window.setTimeout(() => {
        if (tour.kind === 'guided_tour') {
          focusOrganId(step.targetStructureId);
        } else {
          const hintMap: Record<string, AtlasCameraPreset> = {
            front: 'front',
            back: 'back',
            side: 'left',
            iso: 'iso',
          };
          setCameraView(hintMap[step.cameraHint] || 'iso');
        }
      }, 90);
    },
    [species, applyQuickSystemPreset, focusOrganId, setCameraView]
  );

  const focusQuizItem = useCallback(
    (rawItem: AnatomyQuizItem) => {
      const item = rawItem as AnimalQuizItem;
      if (item.speciesId && item.speciesId !== species) {
        setSpecies(item.speciesId);
      }
      applyQuickSystemPreset(item.quickFilter);
      setSelectedOrganId(item.structureId);
      window.setTimeout(() => focusOrganId(item.structureId), 90);
    },
    [species, applyQuickSystemPreset, focusOrganId]
  );

  // Main WebGL2 Studio Mount per Vertebrate Class
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    setSelectedOrganId(null);
    setHoveredOrganId(null);
    setHiddenPartIds([]);
    setIsolatedPartIds([]);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b121c);

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.05, 50);
    camera.position.set(2.4, 1.35, 3.3);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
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
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.74;
    }

    // Calibrated 3-point medical studio lighting
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x16202e, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.48);
    keyLight.position.set(2.6, 3.8, 2.9);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2.8;
      keyLight.shadow.camera.right = 2.8;
      keyLight.shadow.camera.top = 2.4;
      keyLight.shadow.camera.bottom = -2.0;
      keyLight.shadow.bias = -0.0004;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcce2ff, 0.66);
    fillLight.position.set(-2.8, 1.9, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xd8f0ff, 0.6);
    rimLight.position.set(0, 2.4, -3.2);
    scene.add(rimLight);

    const vault = new BioMaterialVault(
      isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl
    );
    const built = buildVertebrateAnatomyExplorer(species, vault, isSoftwareGl);
    builderRef.current = built;
    scene.add(built.root);
    setSceneReadyCount(built.organGroups.size);

    const bounds = built.getBodyBounds();
    const fullBox = new THREE.Box3(
      new THREE.Vector3(...bounds.min),
      new THREE.Vector3(...bounds.max)
    );
    const initPose = computeAtlasPresetCameraPose('iso', fullBox, camera.fov, camera.aspect);
    camera.position.copy(initPose.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.35;
    controls.maxDistance = 11.0;
    controls.target.copy(initPose.target);
    controls.update();
    controlsRef.current = controls;

    const cancelLerp = () => {
      cameraLerpRef.current = null;
    };
    controls.addEventListener('start', cancelLerp);

    // Raycasting for Click & Hover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverAt = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      return true;
    };

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.buttons !== 0 || ev.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastHoverAt < 60) return;
      lastHoverAt = now;
      if (!updatePointer(ev)) return;
      raycaster.setFromCamera(pointer, camera);
      const hit = built.pickPartAtRay(raycaster);
      const nextId = hit ? hit.organId : null;
      if (nextId !== hoveredRef.current) {
        setHoveredOrganId(nextId);
        renderer.domElement.style.cursor = nextId ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
      if (!updatePointer(ev)) return;
      raycaster.setFromCamera(pointer, camera);
      const hit = built.pickPartAtRay(raycaster);
      if (!hit) return;

      setSelectedOrganId(hit.organId);
      setLastClickedOrganId(hit.organId);
      setHiddenPartIds((prev) => prev.filter((id) => id !== hit.organId));

      requestAnimationFrame(() => {
        const box = built.getWorldBoxForParts([hit.organId]);
        if (!box.isEmpty()) {
          cameraLerpRef.current = computeFocusPoseFromBox3(box, {
            fovDeg: camera.fov,
            aspect: camera.aspect,
            padding: 1.55,
            minRadius: 0.14,
            minDistance: 0.45,
            maxDistance: 9.0,
            currentCameraPos: camera.position,
            currentTarget: controls.target,
          });
        }
      });
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const nw = container.clientWidth || 800;
      const nh = container.clientHeight || 600;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    let frameId = 0;
    let simTime = 0;
    let lastTs = performance.now();
    let lastChartSample = 0;
    const scratchProj = new THREE.Vector3();
    const scratchSelBox = new THREE.Box3();

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (liveRunningRef.current) simTime += dt;

      built.applyStudioState(
        {
          layerVisibility: layerVisRef.current,
          skinOpacity: skinOpRef.current,
          muscleOpacity: muscleOpRef.current,
          boneOpacity: boneOpRef.current,
          explode: explodeRef.current,
          explodeScope: explodeScopeRef.current,
          selectedOrganIds: selectedIdsSetRef.current,
          hoveredOrganId: hoveredRef.current,
          hiddenPartIds: hiddenIdsSetRef.current,
          isolatedPartIds: isolatedIdsSetRef.current,
          clipAxis: clipAxisRef.current,
          clipOffset: clipOffsetRef.current,
          clipFlip: clipFlipRef.current,
          xray: xrayRef.current,
        },
        simTime,
        dt,
        bpmRef.current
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

      if (autoOrbitRef.current) {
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

      // Update projected on-demand selection label
      const lblEl = labelOverlayRef.current;
      const sel = selectedSpecRef.current;
      if (lblEl) {
        if (showLabelRef.current && sel) {
          const b = built.getWorldBoxForParts([sel.parentGroupId || sel.id]);
          if (!b.isEmpty()) {
            scratchSelBox.copy(b);
            scratchProj.set(
              (scratchSelBox.min.x + scratchSelBox.max.x) * 0.5,
              scratchSelBox.max.y,
              (scratchSelBox.min.z + scratchSelBox.max.z) * 0.5
            );
            scratchProj.project(camera);
            if (scratchProj.z >= -1 && scratchProj.z <= 1) {
              const cw = renderer.domElement.clientWidth;
              const ch = renderer.domElement.clientHeight;
              const sx = (scratchProj.x * 0.5 + 0.5) * cw;
              const sy = (-scratchProj.y * 0.5 + 0.5) * ch;
              lblEl.style.display = 'block';
              lblEl.style.transform = `translate3d(${Math.round(
                Math.max(12, Math.min(cw - 240, sx))
              )}px, ${Math.round(Math.max(12, Math.min(ch - 52, sy - 34)))}px, 0)`;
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

      // Sample ECG / Respiration telemetry waveform ~6 Hz
      if (liveRunningRef.current && now - lastChartSample > 165) {
        lastChartSample = now;
        const curBpm = bpmRef.current;
        const pulse = Math.round(
          (Math.pow(Math.max(0, Math.sin((simTime * curBpm * Math.PI) / 60)), 6) * 0.9 +
            0.08 * Math.sin(simTime * 11)) *
            100
        );
        const breath = Math.round((Math.sin(simTime * (curBpm / 22)) * 0.5 + 0.5) * 100);
        setWaveformHistory((prev) => [...prev.slice(-34), { t: Math.round(simTime * 10), pulse, breath }]);
      }

      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      controls.removeEventListener('start', cancelLerp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      built.dispose();
      builderRef.current = null;
      vault.disposeAll();
      controls.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [species, isSoftwareGl]);

  // Award XP once when scavenger hunt step target is clicked
  useEffect(() => {
    if (studyMode !== 'learn' || !lastClickedOrganId) return;
    const activeTour = ANIMAL_GUIDED_TOURS.find((t) => t.id === activeTourId);
    const step = activeTour?.steps[activeTourStepIdx];
    if (activeTour?.kind === 'scavenger_hunt' && step && step.targetStructureId === lastClickedOrganId) {
      const key = `${activeTour.id}:${step.stepNumber}`;
      if (!awardedHuntStepsRef.current.has(key)) {
        awardedHuntStepsRef.current.add(key);
        onEarnXP?.(20);
      }
    }
  }, [studyMode, activeTourId, activeTourStepIdx, lastClickedOrganId, onEarnXP]);

  // Scoped catalog items for the active species
  const scopedStructures = useMemo(() => {
    const out: AnimalAnatomyStructureSpec[] = [];
    const seen = new Set<string>();
    // Species-specific entries first, then generic shared organs
    const ordered = [...ANIMAL_ATLAS_CATALOG].sort(
      (a, b) => Number(Boolean(b.speciesId)) - Number(Boolean(a.speciesId))
    );
    for (const item of ordered) {
      if (item.speciesId && item.speciesId !== species) continue;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
    return out;
  }, [species]);

  // Hierarchical Tree items grouped by the 12 Atlas layers
  const treeItemsByLayer = useMemo(() => {
    const out = {} as Record<AtlasLayerKey, AnimalAnatomyStructureSpec[]>;
    for (const def of ATLAS_LAYER_DEFINITIONS) {
      out[def.key] = [];
    }
    for (const item of scopedStructures) {
      const key = getAnimalLayerForStructure(item);
      out[key].push(item);
    }
    return out;
  }, [scopedStructures]);

  const searchResults = useMemo(() => {
    const res = searchAnimalStructures(searchQuery, species);
    const merged = [...res.composites, ...res.individuals];
    if (systemFilter === 'all') return merged;
    return merged.filter((item) => getAnimalLayerForStructure(item) === systemFilter);
  }, [searchQuery, species, systemFilter]);

  const handleToggleLayer = (key: AtlasLayerKey) => {
    if (explorationMode === 'single_organ') {
      const next = {} as Record<AtlasLayerKey, boolean>;
      for (const d of ATLAS_LAYER_DEFINITIONS) next[d.key] = d.key === key;
      setLayerVisibility(next);
      setIsolatedPartIds([]);
    } else {
      setLayerVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
    }
  };

  const handleSwitchExplorationMode = (nextMode: 'whole_body' | 'single_organ') => {
    setExplorationMode(nextMode);
    if (nextMode === 'whole_body') {
      setIsolatedPartIds([]);
      const def = createDefaultAtlasLayerVisibility();
      def.integumentary = true;
      def.reproductive = true;
      setLayerVisibility(def);
    } else if (selectedOrganId) {
      setIsolatedPartIds([selectedOrganId]);
      focusOrganId(selectedOrganId);
    }
  };

  const handleCustomGltfUpload = async (slot: AnatomyGltfSlotSpec, file: File) => {
    const group = await loadAnatomyGltfSource(file);
    const subMeshes = indexGltfSubMeshes(group);
    const builder = builderRef.current;
    const mappedOrgan =
      builder && builder.organGroups.has(slot.organId)
        ? slot.organId
        : builder?.organGroups.keys().next().value;
    if (builder && mappedOrgan) {
      builder.replaceOrganWithGltf(mappedOrgan, group);
    }
    setSessionUploads((prev) => {
      const next = new Map(prev);
      next.set(slot.organId, `${file.name} (${subMeshes.length} mesh)`);
      return next;
    });
    setCustomGltfNote(
      `Đã nạp "${file.name}" (${subMeshes.length} mesh) vào mô hình 3D Động vật.`
    );
  };

  const resetAllView = () => {
    setExplodePct(0);
    setClipAxis('none');
    setClipOffset(0);
    setClipFlip(false);
    setHiddenPartIds([]);
    setIsolatedPartIds([]);
    setSelectedOrganId(null);
    setExplorationMode('whole_body');
    applyQuickSystemPreset('all');
    setXray(false);
    setCameraView('reset');
  };

  const leftSidebar = (
    <aside
      data-testid="animal-atlas-left-sidebar"
      className="w-full lg:w-[248px] xl:w-[264px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950 flex flex-col h-full max-h-full min-h-0 overflow-hidden"
    >
      {/* 5-Class Vertebrate Switcher + Whole/Single Mode */}
      <div className="p-2.5 border-b border-slate-800 space-y-2 bg-slate-900/80">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-teal-300 font-bold">
            5 Lớp Có Xương Sống
          </span>
          {onSwitchToHuman && (
            <button
              type="button"
              onClick={onSwitchToHuman}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-teal-600/30 border border-slate-700 text-[10px] font-bold text-teal-200 cursor-pointer"
            >
              <UserRound className="w-3 h-3" /> Sang Cơ thể Người
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1 text-[11px]">
          {ANIMAL_CLASS_META.map((cls) => {
            const active = species === cls.id;
            return (
              <button
                key={cls.id}
                type="button"
                data-testid={`animal-class-${cls.id}`}
                onClick={() => setSpecies(cls.id)}
                className={`px-2 py-1 rounded-lg border text-left font-bold cursor-pointer flex items-center gap-1.5 transition-colors ${
                  cls.id === 'animal_fish' ? 'col-span-2' : ''
                } ${
                  active
                    ? 'bg-teal-600 border-teal-400 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: cls.accentHex }}
                />
                <span className="truncate">{cls.shortLabelVi}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-1 text-[11px]">
          <button
            type="button"
            onClick={() => handleSwitchExplorationMode('whole_body')}
            className={`py-1 px-2 rounded-lg border font-bold cursor-pointer ${
              explorationMode === 'whole_body'
                ? 'bg-sky-600 border-sky-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            Toàn thân
          </button>
          <button
            type="button"
            onClick={() => handleSwitchExplorationMode('single_organ')}
            className={`py-1 px-2 rounded-lg border font-bold cursor-pointer ${
              explorationMode === 'single_organ'
                ? 'bg-sky-600 border-sky-400 text-white'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            Đơn cơ quan
          </button>
        </div>

        {/* Quick System Filter Chips */}
        <div className="flex flex-wrap gap-1 pt-0.5">
          {ANIMAL_QUICK_SYSTEMS.map((qs) => (
            <button
              key={qs.id}
              type="button"
              onClick={() => applyQuickSystemPreset(qs.id)}
              title={qs.shortDescVi}
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                activeQuickId === qs.id
                  ? 'bg-teal-500/25 border-teal-400 text-teal-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {qs.labelVi}
            </button>
          ))}
        </div>
      </div>

      {/* 12 Independent System Layer Controls + Hierarchical Tree */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        <div className="flex items-center justify-between px-1 pb-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
            12 Lớp Hệ Cơ Quan
          </span>
          <button
            type="button"
            onClick={() => {
              const allOn = Object.values(layerVisibility).every(Boolean);
              const next = {} as Record<AtlasLayerKey, boolean>;
              for (const d of ATLAS_LAYER_DEFINITIONS) next[d.key] = !allOn;
              setLayerVisibility(next);
            }}
            className="text-[10px] text-teal-400 hover:text-teal-300 font-semibold cursor-pointer"
          >
            Bật/Tắt tất cả
          </button>
        </div>

        {ATLAS_LAYER_DEFINITIONS.map((def) => {
          const isOn = layerVisibility[def.key];
          const isExpanded = Boolean(expandedSystems[def.key]);
          const treeNodes = treeItemsByLayer[def.key] || [];
          const hasData = treeNodes.length > 0;

          return (
            <div
              key={def.key}
              className="rounded-lg border border-slate-800/90 bg-slate-900/60 overflow-hidden"
            >
              <div className="flex items-center gap-1.5 px-2 py-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSystems((prev) => ({ ...prev, [def.key]: !prev[def.key] }))
                  }
                  className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                  aria-label={`Mở cây ${def.labelVi}`}
                >
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/15"
                  style={{ backgroundColor: def.colorHex }}
                />
                <button
                  type="button"
                  data-testid={`animal-layer-toggle-${def.key}`}
                  onClick={() => handleToggleLayer(def.key)}
                  className="flex-1 min-w-0 text-left flex items-center justify-between gap-1 cursor-pointer"
                  title={def.descriptionVi}
                >
                  <span
                    className={`text-xs font-bold truncate ${
                      isOn ? 'text-slate-100' : 'text-slate-500'
                    }`}
                  >
                    {def.labelVi}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-slate-400 shrink-0">
                    {treeNodes.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleLayer(def.key)}
                  className={`p-1 rounded cursor-pointer ${
                    isOn
                      ? 'text-teal-400 hover:bg-slate-800'
                      : 'text-slate-600 hover:text-slate-300'
                  }`}
                  title={isOn ? 'Ẩn lớp này' : 'Hiện lớp này'}
                >
                  {isOn ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
              </div>

              {isExpanded && (
                <div className="border-t border-slate-800/80 bg-slate-950/70 max-h-40 overflow-y-auto px-1.5 py-1 space-y-0.5">
                  {!hasData ? (
                    <div className="px-2 py-1 text-[10px] text-slate-500 italic">
                      Xem trực tiếp trên mô hình 3D
                    </div>
                  ) : (
                    treeNodes.map((item) => {
                      const active = selectedOrganId === (item.parentGroupId || item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectStructure(item)}
                          className={`w-full text-left px-2 py-1 rounded text-[11px] flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                            active
                              ? 'bg-teal-600/30 border border-teal-400/50 text-white font-bold'
                              : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{item.nameVi}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Skin / Muscle / Bone Opacity Sliders */}
      <div className="p-2.5 border-t border-slate-800 bg-slate-900/70 space-y-1.5 text-[11px]">
        <label className="flex items-center gap-2">
          <span className="text-slate-300 w-14 shrink-0">Da ({Math.round(skinOpacity * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={skinOpacity}
            onChange={(e) => {
              const v = Number(e.target.value);
              setSkinOpacity(v);
              if (v > 0.02 && !layerVisibility.integumentary) {
                setLayerVisibility((p) => ({ ...p, integumentary: true }));
              }
            }}
            className="w-full accent-amber-400 h-1.5 cursor-pointer"
          />
        </label>
        <label className="flex items-center gap-2">
          <span className="text-slate-300 w-14 shrink-0">Cơ ({Math.round(muscleOpacity * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muscleOpacity}
            onChange={(e) => setMuscleOpacity(Number(e.target.value))}
            className="w-full accent-rose-400 h-1.5 cursor-pointer"
          />
        </label>
        <label className="flex items-center gap-2">
          <span className="text-slate-300 w-14 shrink-0">Xương ({Math.round(boneOpacity * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={boneOpacity}
            onChange={(e) => setBoneOpacity(Number(e.target.value))}
            className="w-full accent-slate-200 h-1.5 cursor-pointer"
          />
        </label>
      </div>
    </aside>
  );

  const rightDossierPanel = (
    <aside
      data-testid="animal-atlas-right-dossier"
      className="w-full lg:w-[272px] xl:w-[296px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-950 flex flex-col h-full max-h-full min-h-0 overflow-hidden"
    >
      {/* Mode Switcher inside Right Panel on mobile/tablet or synced with header */}
      <div className="p-2.5 border-b border-slate-800 space-y-2 bg-slate-900/80">
        {studyMode === 'explore' ? (
          <>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim()) setSelectedOrganId(null);
                }}
                placeholder="Tìm Tim, Túi khí, Mang, Vách ngăn..."
                className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-slate-950 border border-slate-700 focus:border-teal-400 text-xs text-white placeholder:text-slate-500 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={systemFilter}
              onChange={(e) => {
                setSystemFilter(e.target.value as AtlasLayerKey | 'all');
                setSelectedOrganId(null);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none"
            >
              <option value="all">Tất cả hệ động vật ({scopedStructures.length} mục)</option>
              {ATLAS_LAYER_DEFINITIONS.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.labelVi} ({(treeItemsByLayer[d.key] || []).length})
                </option>
              ))}
            </select>
          </>
        ) : (
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-teal-300">
              {studyMode === 'learn' ? 'Tour Tiến hóa So sánh' : 'Trắc nghiệm Giải phẫu 3D'}
            </span>
            <button
              type="button"
              onClick={() => setStudyMode('explore')}
              className="text-[11px] text-slate-300 hover:text-white underline cursor-pointer"
            >
              Về Hồ sơ Atlas
            </button>
          </div>
        )}
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {studyMode === 'learn' ? (
          <AnatomyGuidedToursPanel
            tours={ANIMAL_GUIDED_TOURS}
            activeTourId={activeTourId}
            activeStepIndex={activeTourStepIdx}
            lastClickedOrganId={lastClickedOrganId}
            lastClickedLabelVi={
              lastClickedOrganId ? getAnimalStructureSpec(lastClickedOrganId, species)?.nameVi : undefined
            }
            onSelectTour={(tour) => {
              setActiveTourId(tour.id);
              setActiveTourStepIdx(0);
              applyTourStep(tour as AnimalGuidedTourSpec, 0);
            }}
            onStepChange={(idx) => {
              const t = ANIMAL_GUIDED_TOURS.find((x) => x.id === activeTourId) || ANIMAL_GUIDED_TOURS[0];
              setActiveTourStepIdx(idx);
              applyTourStep(t, idx);
            }}
          />
        ) : studyMode === 'quiz' ? (
          <AnatomyTypingQuizPanel
            quizDeck={ANIMAL_QUIZ_DECK}
            activeIndex={activeQuizIdx}
            onChangeIndex={setActiveQuizIdx}
            onFocusQuizTarget={focusQuizItem}
          />
        ) : selectedSpec ? (
          <div className="space-y-2.5">
            <div className="rounded-xl border border-teal-500/45 bg-slate-900 p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-teal-300">
                    {ATLAS_LAYER_DEFINITIONS.find((d) => d.key === getAnimalLayerForStructure(selectedSpec))?.labelVi}
                  </div>
                  <h3 className="text-sm font-extrabold text-white leading-snug mt-0.5">
                    {selectedSpec.nameVi}
                  </h3>
                  <div className="text-[11px] italic text-sky-300">{selectedSpec.latinName}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{selectedSpec.regionVi}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrganId(null)}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => focusOrganId(selectedSpec.parentGroupId || selectedSpec.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  <Crosshair className="w-3 h-3" /> Tập trung
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const oid = selectedSpec.parentGroupId || selectedSpec.id;
                    setIsolatedPartIds((cur) => (cur.includes(oid) ? [] : [oid]));
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                    isolatedPartIds.includes(selectedSpec.parentGroupId || selectedSpec.id)
                      ? 'bg-amber-500 border-amber-300 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                  }`}
                >
                  <Layers className="w-3 h-3" />{' '}
                  {isolatedPartIds.includes(selectedSpec.parentGroupId || selectedSpec.id)
                    ? 'Bỏ cô lập'
                    : 'Cô lập'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const oid = selectedSpec.parentGroupId || selectedSpec.id;
                    setHiddenPartIds((prev) => (prev.includes(oid) ? prev : [...prev, oid]));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  <EyeOff className="w-3 h-3" /> Ẩn
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-[11px] leading-relaxed">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Cấu tạo giải phẫu</div>
                <div className="text-slate-100 mt-0.5">{selectedSpec.structureVi}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Chức năng sinh lí</div>
                <div className="text-slate-100 mt-0.5">{selectedSpec.functionVi}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Mô học &amp; Vi thể</div>
                <div className="text-slate-200 mt-0.5">{selectedSpec.histologyVi}</div>
              </div>
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-2.5">
                <div className="text-[10px] font-mono uppercase text-emerald-300">Tiến hóa So sánh</div>
                <div className="text-emerald-100 mt-0.5">{selectedSpec.clinicalNoteVi}</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Species Physiological Brief Card */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 space-y-1 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-white">{speciesMeta.titleVi}</span>
                <span className="text-[10px] italic text-teal-300">{speciesMeta.taxonLatin}</span>
              </div>
              <div className="text-[10px] text-slate-300">
                <span className="text-slate-400">Tuần hoàn:</span> {speciesMeta.heartChambersLabel}
              </div>
              <div className="text-[10px] text-slate-300">
                <span className="text-slate-400">Hô hấp:</span> {speciesMeta.respirationModeVi}
              </div>
              <div className="text-[10px] text-slate-400">{speciesMeta.thermoregulationVi}</div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-400 px-0.5">
              <span>{searchQuery ? 'Kết quả tìm kiếm' : 'Cơ quan trên mô hình 3D'}</span>
              <span>{searchResults.length} mục</span>
            </div>

            {searchResults.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-400">
                Không tìm thấy cấu trúc phù hợp từ khóa.
              </div>
            ) : (
              searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectStructure(item)}
                  className="w-full text-left rounded-lg border border-slate-800 bg-slate-900/70 hover:border-teal-400/60 hover:bg-slate-800/80 px-2.5 py-1.5 cursor-pointer transition-colors flex items-start gap-2"
                >
                  <span
                    className="w-2 h-2 rounded-sm mt-1.5 shrink-0"
                    style={{ backgroundColor: item.colorHex }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-100 truncate">{item.nameVi}</div>
                    <div className="text-[10px] italic text-slate-400 truncate">{item.latinName}</div>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Footer: GLB/GLTF Import + Live Heartbeat Slider */}
      <div className="p-2.5 border-t border-slate-800 bg-slate-900/80 text-[10px] text-slate-300 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-teal-300 font-bold">
            <Database className="w-3 h-3" />
            {sceneReadyCount} cụm cơ quan PBR · 12 lớp
          </span>
          <span className="font-mono text-rose-300 tabular-nums">{bpm} BPM</span>
        </div>
        {customGltfNote && (
          <div className="text-[10px] text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded px-2 py-1">
            {customGltfNote}
          </div>
        )}
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setShowWaveform((w) => !w)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-semibold cursor-pointer ${
              showWaveform
                ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <Activity className="w-3 h-3" /> Nhịp sinh lí
          </button>
          <button
            type="button"
            onClick={() => setAssetModalOpen(true)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-teal-200 font-semibold cursor-pointer shrink-0"
          >
            <FolderUp className="w-3 h-3" /> GLB/GLTF
          </button>
        </div>
      </div>
    </aside>
  );

  const stageContent = (
    <div
      data-testid="animal-anatomy-atlas-studio"
      className={`border border-slate-800 bg-slate-950 flex flex-col overflow-hidden ${
        isFullscreen ? 'flex-1 min-h-0 rounded-xl' : 'rounded-xl'
      }`}
    >
      {/* Top Studio Toolbar */}
      <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {(isFullscreen || onBack) && (
            <button
              type="button"
              onClick={() => (isFullscreen ? setIsFullscreen(false) : onBack?.())}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isFullscreen ? 'Thu nhỏ' : 'Quay lại'}</span>
            </button>
          )}
          {embeddedBadge && (
            <span className="px-2 py-0.5 rounded bg-teal-500/15 border border-teal-400/40 text-teal-300 text-[10px] font-mono font-bold uppercase shrink-0">
              {embeddedBadge}
            </span>
          )}
          <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
          <span className="text-xs sm:text-sm font-extrabold text-white truncate">
            {title || 'Animal Anatomy Atlas 3D (Giải phẫu Động vật So sánh 5 Lớp)'}
          </span>
        </div>

        {/* Study Mode Tabs */}
        <div className="flex items-center gap-1 text-[11px]">
          <button
            type="button"
            onClick={() => setStudyMode('explore')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded font-bold cursor-pointer ${
              studyMode === 'explore'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Compass className="w-3 h-3" /> Atlas 3D
          </button>
          <button
            type="button"
            onClick={() => {
              setStudyMode('learn');
              setMobileTab('dossier');
              const t = ANIMAL_GUIDED_TOURS.find((x) => x.id === activeTourId) || ANIMAL_GUIDED_TOURS[0];
              applyTourStep(t, activeTourStepIdx);
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded font-bold cursor-pointer ${
              studyMode === 'learn'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3 h-3" /> Tour Tiến hóa
          </button>
          <button
            type="button"
            onClick={() => {
              setStudyMode('quiz');
              setMobileTab('dossier');
              focusQuizItem(ANIMAL_QUIZ_DECK[activeQuizIdx] || ANIMAL_QUIZ_DECK[0]);
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded font-bold cursor-pointer ${
              studyMode === 'quiz'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Keyboard className="w-3 h-3" /> Trắc nghiệm
          </button>
        </div>

        {/* Tablet/Mobile Drawer Switcher */}
        <div className="flex lg:hidden items-center gap-1 text-[11px]">
          {(
            [
              ['viewport', '3D'],
              ['systems', '12 Lớp'],
              ['dossier', 'Chi tiết'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`px-2 py-1 rounded font-bold cursor-pointer ${
                mobileTab === id ? 'bg-teal-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Viewport Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setLiveRunning((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
              liveRunning
                ? 'bg-teal-600 border-teal-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200'
            }`}
            title="Chạy / Tạm dừng nhịp tim & hô hấp"
          >
            {liveRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span className="hidden xl:inline">{liveRunning ? 'Sinh lí' : 'Dừng'}</span>
          </button>
          <button
            type="button"
            onClick={() => setXray((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
              xray
                ? 'bg-emerald-600 border-emerald-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">X-Quang</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSelectionLabel((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
              showSelectionLabel
                ? 'bg-teal-600 border-teal-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:text-white'
            }`}
            title="Chỉ hiện nhãn cho cấu trúc đang chọn"
          >
            <Tag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Nhãn chọn</span>
          </button>
          <button
            type="button"
            onClick={() => setAutoOrbit((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
              autoOrbit
                ? 'bg-teal-600 border-teal-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:text-white'
            }`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${autoOrbit ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">Xoay 360°</span>
          </button>
          <button
            type="button"
            onClick={() => captureCanvasPng(canvasRef.current, `animal-atlas-${species}`)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">PNG</span>
          </button>
          <button
            type="button"
            onClick={resetAllView}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Đặt lại</span>
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
            title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          {onOpenFull3D && !isFullscreen && (
            <button
              type="button"
              onClick={onOpenFull3D}
              className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
            >
              Mở Lab 3D
            </button>
          )}
        </div>
      </div>

      {/* Main 3-Column Atlas Workspace */}
      <div
        className={`flex flex-col lg:flex-row min-h-0 overflow-hidden ${
          isFullscreen ? 'flex-1 min-h-0' : heightClass
        }`}
      >
        <div
          className={`${
            mobileTab === 'systems' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'
          } lg:flex lg:flex-col lg:h-full lg:max-h-full lg:min-h-0 lg:overflow-hidden`}
        >
          {leftSidebar}
        </div>

        {/* Center Wide 3D Canvas Stage */}
        <div
          data-testid="bio-animal-3d-stage"
          data-bio-mode="animal_anatomy_3d"
          data-animal-species={species}
          className={`relative flex-1 min-w-0 min-h-0 overflow-hidden bg-slate-950 ${
            mobileTab === 'viewport' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col lg:h-full'
          }`}
        >
          <div className="relative flex-1 min-h-0 overflow-hidden">
            <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing touch-none" />

            {/* On-demand single selected structure callout */}
            <div
              ref={labelOverlayRef}
              style={{ display: 'none' }}
              className="pointer-events-none absolute top-0 left-0 z-10 rounded-lg border border-teal-400/70 bg-slate-950/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg whitespace-nowrap"
            >
              {selectedSpec?.nameVi}
            </div>

            {/* Hover Name Readout */}
            {hoveredSpec && (
              <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[calc(100%-225px)] truncate rounded-lg border border-slate-700 bg-slate-950/95 px-2.5 py-1 text-xs text-slate-100 shadow-md">
                <span className="font-bold text-teal-300">{hoveredSpec.nameVi}</span>{' '}
                <span className="text-[10px] italic text-slate-400">({hoveredSpec.latinName})</span>
              </div>
            )}

            {/* Camera Views Toolbar (Front / Back / Left / Right / Top / Bottom / Iso / Reset + Zoom) */}
            <div
              data-testid="animal-atlas-camera-toolbar"
              className="absolute top-3 right-3 z-10 rounded-xl border border-slate-700/90 bg-slate-950/95 p-1.5 flex flex-col gap-1 shadow-lg"
            >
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
                    ['reset', 'Đặt lại'],
                  ] as const
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCameraView(id)}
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

            {/* Optional Live Physiological Waveform Chart */}
            {showWaveform && (
              <div className="absolute bottom-3 right-3 z-10 w-60 rounded-xl border border-slate-700 bg-slate-950/95 p-2 shadow-lg">
                <div className="flex items-center justify-between text-[10px] text-slate-300 mb-1">
                  <span className="font-bold text-emerald-300">Nhịp tim &amp; Hô hấp ({bpm} BPM)</span>
                  <button
                    type="button"
                    onClick={() => setShowWaveform(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <MiniTelemetryChart
                  title="Tín hiệu sinh lí"
                  series={[
                    { id: 'pulse', label: 'Nhịp tim', color: '#f43f5e', values: waveformHistory.map((d) => d.pulse) },
                    { id: 'breath', label: 'Hô hấp', color: '#38bdf8', values: waveformHistory.map((d) => d.breath) },
                  ]}
                  height={92}
                />
                <input
                  type="range"
                  min={25}
                  max={280}
                  step={5}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  className="w-full accent-rose-400 h-1 mt-1 cursor-pointer"
                />
              </div>
            )}

            {/* Active Hidden/Isolated Quick Restore Pills */}
            {(hiddenPartIds.length > 0 || isolatedPartIds.length > 0) && (
              <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5">
                {isolatedPartIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsolatedPartIds([])}
                    className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                  >
                    Thoát cô lập ({isolatedPartIds.length})
                  </button>
                )}
                {hiddenPartIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHiddenPartIds([])}
                    className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-amber-400/50 text-amber-200 text-[11px] font-bold cursor-pointer"
                  >
                    Hiện lại ({hiddenPartIds.length} ẩn)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Bottom Explode & Cross-Section Slicing Dock */}
          <div className="border-t border-slate-800 bg-slate-900/95 px-3 py-2 flex flex-col xl:flex-row xl:items-center justify-between gap-2 text-[11px] shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-amber-300 shrink-0">Tách lớp (Explode):</span>
              <input
                type="range"
                min={0}
                max={100}
                step={2}
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                className="w-28 sm:w-32 accent-amber-400 h-1.5 cursor-pointer"
              />
              <span className="font-mono text-amber-200 w-9 tabular-nums">{explodePct}%</span>
              <select
                value={explodeScope}
                onChange={(e) =>
                  setExplodeScope(e.target.value as 'whole_body' | 'selected_system')
                }
                className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-200 text-[11px]"
              >
                <option value="whole_body">Toàn thân</option>
                <option value="selected_system">Hệ đang chọn</option>
              </select>
              {explodePct > 0 && (
                <button
                  type="button"
                  onClick={() => setExplodePct(0)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  Đặt lại
                </button>
              )}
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
                  ['transverse', 'Ngang'],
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
                    className="w-24 sm:w-28 accent-sky-400 h-1.5 cursor-pointer"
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
        </div>

        <div
          className={`${
            mobileTab === 'dossier' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'
          } lg:flex lg:flex-col lg:h-full lg:max-h-full lg:min-h-0 lg:overflow-hidden`}
        >
          {rightDossierPanel}
        </div>
      </div>

      <AnatomyAssetManagerModal
        open={assetModalOpen}
        onClose={() => setAssetModalOpen(false)}
        bundledFiles={bundledFiles}
        sessionUploadedSlots={sessionUploads}
        onUploadSlotFile={handleCustomGltfUpload}
        onRestoreSlot={(orgId) => {
          builderRef.current?.restoreProceduralOrgan(orgId);
          setSessionUploads((prev) => {
            const next = new Map(prev);
            next.delete(orgId);
            return next;
          });
          setCustomGltfNote(null);
        }}
        activeAtlasSummary={{
          label: speciesMeta.titleVi,
          meshCount: sceneReadyCount,
          conceptCount: scopedStructures.length,
          license: 'Synapse Vertebrate PBR Studio',
        }}
      />
    </div>
  );

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[220] h-[100dvh] w-screen bg-slate-950 p-2 sm:p-3 flex flex-col overflow-hidden'
          : 'w-full'
      }
    >
      {stageContent}
    </div>
  );
};
