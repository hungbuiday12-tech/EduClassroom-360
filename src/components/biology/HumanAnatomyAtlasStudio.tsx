import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Database,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FolderUp,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Scissors,
  Search,
  Sparkles,
  Tag,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  ATLAS_LAYER_DEFINITIONS,
  AtlasCameraPreset,
  AtlasLayerKey,
  AtlasSex,
  AtlasStructureRecord,
  ClippingPlaneAxis,
  createDefaultAtlasLayerVisibility
} from './engine/anatomyAtlasTypes';
import {
  AtlasLoadedData,
  AtlasSceneController,
  createAtlasSceneController,
  loadAtlasManifestData
} from './engine/anatomyAtlasEngine';
import {
  CameraPose,
  computeAtlasPresetCameraPose,
  computeFocusPoseFromBox3,
  computeZoomStepPose,
  stepSmoothCameraTransition
} from './engine/bioCameraFocus';
import { normalizeAnatomyText } from './engine/humanAnatomyAtlasData';
import { captureCanvasPng } from '../common/SimProToolkit';
import { ViewportPortal } from '../common/ViewportPortal';
import { applySphericalOrbitDelta } from '../../lib/remoteControlBus';
import { AnatomyAssetManagerModal } from './AnatomyAssetManagerModal';
import {
  AnatomyGltfSlotSpec,
  fetchAnatomyBundledManifest,
  indexGltfSubMeshes,
  loadAnatomyGltfSource
} from './engine/bioAnatomyAssetSystem';

interface HumanAnatomyAtlasStudioProps {
  title?: string;
  heightClass?: string;
  isEn?: boolean;
  embedded?: boolean;
  embeddedBadge?: string;
  onBack?: () => void;
  onOpenFull3D?: () => void;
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

export const HumanAnatomyAtlasStudio: React.FC<HumanAnatomyAtlasStudioProps> = ({
  title,
  heightClass = 'h-[680px]',
  embedded = false,
  embeddedBadge,
  onBack,
  onOpenFull3D
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const controllerRef = useRef<AtlasSceneController | null>(null);
  const cameraLerpRef = useRef<CameraPose | null>(null);
  const labelOverlayRef = useRef<HTMLDivElement | null>(null);

  const [isSoftwareGl] = useState(() => detectSoftwareGl());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sex, setSex] = useState<AtlasSex>('male');
  const [atlasData, setAtlasData] = useState<AtlasLoadedData | null>(null);
  const [loadProgress, setLoadProgress] = useState<{ loaded: number; total: number; percent: number }>({
    loaded: 0,
    total: 15,
    percent: 0
  });
  const [renderReady, setRenderReady] = useState(false);
  const renderReadyRef = useRef(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Layer & Dissection State
  const [layerVisibility, setLayerVisibility] = useState<Record<AtlasLayerKey, boolean>>(
    createDefaultAtlasLayerVisibility
  );
  const [explorationMode, setExplorationMode] = useState<'whole_body' | 'single_organ'>('whole_body');
  const [skinOpacity, setSkinOpacity] = useState(0.16);
  const [muscleOpacity, setMuscleOpacity] = useState(0.95);
  const [boneOpacity, setBoneOpacity] = useState(1.0);
  const [xray, setXray] = useState(false);
  const [explodePct, setExplodePct] = useState(0);
  const [explodeScope, setExplodeScope] = useState<'whole_body' | 'selected_system'>('whole_body');
  const [clipAxis, setClipAxis] = useState<ClippingPlaneAxis>('none');
  const [clipOffset, setClipOffset] = useState(0);
  const [clipFlip, setClipFlip] = useState(false);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [showSelectionLabel, setShowSelectionLabel] = useState(false);

  // Selection / Isolation / Hiding State
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const [hiddenPartIds, setHiddenPartIds] = useState<string[]>([]);
  const [isolatedPartIds, setIsolatedPartIds] = useState<string[]>([]);

  // Sidebar / Search / Tree / Mobile-Tablet Drawer State
  const [searchQuery, setSearchQuery] = useState('');
  const [systemFilter, setSystemFilter] = useState<AtlasLayerKey | 'all'>('all');
  const [expandedSystems, setExpandedSystems] = useState<Record<string, boolean>>({
    skeletal: true,
    circulatory: true
  });
  const [mobileTab, setMobileTab] = useState<'viewport' | 'systems' | 'dossier'>('viewport');
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [bundledFiles, setBundledFiles] = useState<string[]>([]);
  const [sessionUploads, setSessionUploads] = useState<Map<string, string>>(() => new Map());
  const [customGltfNote, setCustomGltfNote] = useState<string | null>(null);

  // Refs synced into WebGL animation loop cleanly without rebuilding scene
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
  const hoveredRef = useRef(hoveredPartId);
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
  hoveredRef.current = hoveredPartId;
  showLabelRef.current = showSelectionLabel;

  const selectedRecord: AtlasStructureRecord | null = useMemo(() => {
    if (!atlasData || !selectedRecordId) return null;
    return (
      atlasData.partToRecord.get(selectedRecordId) ||
      atlasData.fmaToRecord.get(selectedRecordId) ||
      atlasData.structures.find((s) => s.id === selectedRecordId) ||
      null
    );
  }, [atlasData, selectedRecordId]);

  const selectedRecordRef = useRef<AtlasStructureRecord | null>(null);
  selectedRecordRef.current = selectedRecord;

  selectedIdsSetRef.current = useMemo(
    () => new Set(selectedRecord ? selectedRecord.meshIds : []),
    [selectedRecord]
  );
  hiddenIdsSetRef.current = useMemo(() => new Set(hiddenPartIds), [hiddenPartIds]);
  isolatedIdsSetRef.current = useMemo(() => new Set(isolatedPartIds), [isolatedPartIds]);

  const hoveredRecord = useMemo(() => {
    if (!atlasData || !hoveredPartId) return null;
    return atlasData.partToRecord.get(hoveredPartId) || null;
  }, [atlasData, hoveredPartId]);

  // Fetch static manifest once
  useEffect(() => {
    const ac = new AbortController();
    void fetchAnatomyBundledManifest(ac.signal).then(setBundledFiles);
    return () => ac.abort();
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  // Helper to focus camera precisely on any AtlasStructureRecord's exact Box3
  const focusRecord = (rec: AtlasStructureRecord) => {
    const ctrl = controllerRef.current;
    const cam = cameraRef.current;
    const orb = controlsRef.current;
    if (!ctrl || !cam || !orb) return;

    const box = ctrl.getWorldBoxForParts(rec.meshIds);
    if (box.isEmpty()) {
      box.set(
        new THREE.Vector3(...rec.bounds[0]),
        new THREE.Vector3(...rec.bounds[1])
      );
    }

    const pose = computeFocusPoseFromBox3(box, {
      fovDeg: cam.fov,
      aspect: cam.aspect,
      padding: 1.55,
      minRadius: 0.015,
      minDistance: 0.06,
      maxDistance: 6.5,
      currentCameraPos: cam.position,
      currentTarget: orb.target
    });
    cameraLerpRef.current = pose;
  };

  const selectStructureRecord = (
    rec: AtlasStructureRecord,
    opts?: { autoRevealLayer?: boolean; focus?: boolean; autoIsolateIfSingleMode?: boolean }
  ) => {
    setSelectedRecordId(rec.id);
    if (opts?.autoRevealLayer !== false) {
      setLayerVisibility((prev) =>
        prev[rec.layerKey] ? prev : { ...prev, [rec.layerKey]: true }
      );
    }
    setHiddenPartIds((prev) => prev.filter((id) => !rec.meshIds.includes(id)));

    if (opts?.autoIsolateIfSingleMode ?? explorationMode === 'single_organ') {
      setIsolatedPartIds(rec.meshIds);
    } else if (isolatedPartIds.length > 0 && !rec.meshIds.some((id) => isolatedPartIds.includes(id))) {
      setIsolatedPartIds([]);
    }

    if (opts?.focus !== false) {
      // Allow state refs to update then frame cleanly
      requestAnimationFrame(() => focusRecord(rec));
    }
  };

  const setCameraView = (preset: AtlasCameraPreset) => {
    const ctrl = controllerRef.current;
    const cam = cameraRef.current;
    if (!ctrl || !cam) return;

    const targetBox =
      selectedRecord && preset !== 'reset'
        ? ctrl.getWorldBoxForParts(selectedRecord.meshIds)
        : new THREE.Box3(
            new THREE.Vector3(...ctrl.bodyBoundsMin),
            new THREE.Vector3(...ctrl.bodyBoundsMax)
          );

    if (preset === 'reset') {
      const fullBox = new THREE.Box3(
        new THREE.Vector3(...ctrl.bodyBoundsMin),
        new THREE.Vector3(...ctrl.bodyBoundsMax)
      );
      cameraLerpRef.current = computeAtlasPresetCameraPose('reset', fullBox, cam.fov, cam.aspect);
      return;
    }

    if (targetBox.isEmpty()) {
      targetBox.set(
        new THREE.Vector3(...ctrl.bodyBoundsMin),
        new THREE.Vector3(...ctrl.bodyBoundsMax)
      );
    }
    cameraLerpRef.current = computeAtlasPresetCameraPose(preset, targetBox, cam.fov, cam.aspect);
  };

  const handleZoomStep = (factor: number) => {
    const cam = cameraRef.current;
    const orb = controlsRef.current;
    if (!cam || !orb) return;
    const nextPos = computeZoomStepPose(cam.position, orb.target, factor, 0.05, 8.0);
    cameraLerpRef.current = { position: nextPos, target: orb.target.clone() };
  };

  // Main WebGL2 + Progressive Multi-Mesh Streaming Setup
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    const abortCtrl = new AbortController();

    setLoadError(null);
    setRenderReady(false);
    renderReadyRef.current = false;
    setSelectedRecordId(null);
    setHiddenPartIds([]);
    setIsolatedPartIds([]);
    setLoadProgress({ loaded: 0, total: 15, percent: 0 });

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b121c);

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.015, 40);
    camera.position.set(0.75, 1.08, 2.35);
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
    renderer.toneMappingExposure = 1.05;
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
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.72;
    }

    // Calibrated Medical Studio Three-Point Lighting
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x16202e, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.45);
    keyLight.position.set(2.4, 3.6, 2.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 12;
      keyLight.shadow.camera.left = -1.5;
      keyLight.shadow.camera.right = 1.5;
      keyLight.shadow.camera.top = 2.2;
      keyLight.shadow.camera.bottom = -0.5;
      keyLight.shadow.bias = -0.0004;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcce2ff, 0.65);
    fillLight.position.set(-2.6, 1.8, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xd8f0ff, 0.58);
    rimLight.position.set(0, 2.4, -3.0);
    scene.add(rimLight);

    // Clean calibrated medical pedestal at y=0 (BodyParts3D is Y-up in meters, feet at y=0, head at y~1.7m)
    const pedestalGeo = new THREE.CylinderGeometry(0.46, 0.49, 0.025, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x16202e,
      roughness: 0.55,
      metalness: 0.2
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.set(0, -0.015, 0);
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const ringGeo = new THREE.RingGeometry(0.455, 0.465, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = -0.001;
    scene.add(ringMesh);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.05;
    controls.maxDistance = 8.0;
    controls.target.set(0, 0.88, 0);
    controls.update();
    controlsRef.current = controls;

    const cancelLerp = () => {
      cameraLerpRef.current = null;
    };
    controls.addEventListener('start', cancelLerp);

    let activeController: AtlasSceneController | null = null;
    let activeLoadedData: AtlasLoadedData | null = null;

    void loadAtlasManifestData(sex, abortCtrl.signal)
      .then((loaded) => {
        if (disposed || abortCtrl.signal.aborted) return;
        activeLoadedData = loaded;
        setAtlasData(loaded);
        setLoadProgress({
          loaded: 0,
          total: loaded.manifest.chunks.length,
          percent: 0
        });

        const ctrl = createAtlasSceneController(loaded, {
          isLowEnd: isSoftwareGl,
          onChunkProgress: (lc, tc, pct) => {
            if (!disposed) setLoadProgress({ loaded: lc, total: tc, percent: pct });
          },
          onError: (err) => {
            if (!disposed) setLoadError(err.message);
          }
        });

        activeController = ctrl;
        controllerRef.current = ctrl;
        scene.add(ctrl.root);

        const fullBox = new THREE.Box3(
          new THREE.Vector3(...ctrl.bodyBoundsMin),
          new THREE.Vector3(...ctrl.bodyBoundsMax)
        );
        const initialPose = computeAtlasPresetCameraPose(
          'iso',
          fullBox,
          camera.fov,
          camera.aspect
        );
        camera.position.copy(initialPose.position);
        controls.target.copy(initialPose.target);
        controls.update();
      })
      .catch((err) => {
        if (!disposed && !(err instanceof DOMException && err.name === 'AbortError')) {
          setLoadError(err instanceof Error ? err.message : 'Lỗi tải Atlas giải phẫu');
        }
      });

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
      if (ev.buttons !== 0 || ev.pointerType === 'touch' || !activeController) return;
      const now = performance.now();
      if (now - lastHoverAt < 65) return;
      lastHoverAt = now;
      if (!updatePointer(ev)) return;
      raycaster.setFromCamera(pointer, camera);
      const hit = activeController.pickPartAtRay(raycaster);
      const nextId = hit ? hit.part.id : null;
      if (nextId !== hoveredRef.current) {
        setHoveredPartId(nextId);
        renderer.domElement.style.cursor = nextId ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
      if (!activeController || !activeLoadedData) return;
      if (!updatePointer(ev)) return;

      raycaster.setFromCamera(pointer, camera);
      const hit = activeController.pickPartAtRay(raycaster);
      if (!hit) return;

      const rec = activeLoadedData.partToRecord.get(hit.part.id);
      if (rec) {
        setSelectedRecordId(rec.id);
        setHiddenPartIds((prev) => prev.filter((id) => !rec.meshIds.includes(id)));
        requestAnimationFrame(() => {
          const box = activeController!.getWorldBoxForParts(rec.meshIds);
          if (!box.isEmpty()) {
            cameraLerpRef.current = computeFocusPoseFromBox3(box, {
              fovDeg: camera.fov,
              aspect: camera.aspect,
              padding: 1.55,
              minRadius: 0.015,
              minDistance: 0.06,
              maxDistance: 6.5,
              currentCameraPos: camera.position,
              currentTarget: controls.target
            });
          }
        });
      }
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
    let lastTs = performance.now();
    const scratchProj = new THREE.Vector3();
    const scratchSelBox = new THREE.Box3();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status =
          sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) frameId = window.setTimeout(poll, 6);
        else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 75);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (activeController) {
        activeController.applyState(
          {
            layerVisibility: layerVisRef.current,
            skinOpacity: skinOpRef.current,
            muscleOpacity: muscleOpRef.current,
            boneOpacity: boneOpRef.current,
            explode: explodeRef.current,
            explodeScope: explodeScopeRef.current,
            selectedIds: selectedIdsSetRef.current,
            hoveredPartId: hoveredRef.current,
            hiddenPartIds: hiddenIdsSetRef.current,
            isolatedPartIds: isolatedIdsSetRef.current,
            clipAxis: clipAxisRef.current,
            clipOffset: clipOffsetRef.current,
            clipFlip: clipFlipRef.current,
            xray: xrayRef.current
          },
          dt
        );
        pedestal.visible = explodeRef.current < 0.15 && isolatedIdsSetRef.current.size === 0;
        ringMesh.visible = pedestal.visible;
      }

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
      if (
        !renderReadyRef.current &&
        activeController &&
        activeController.getTotalChunkCount() > 0 &&
        activeController.getLoadedChunkCount() >= activeController.getTotalChunkCount()
      ) {
        renderReadyRef.current = true;
        setRenderReady(true);
      }

      // Clean on-demand selection label (zero clutter by default)
      const lblEl = labelOverlayRef.current;
      const selRec = selectedRecordRef.current;
      if (lblEl) {
        if (showLabelRef.current && selRec && activeController) {
          const b = activeController.getWorldBoxForParts(selRec.meshIds);
          if (!b.isEmpty()) {
            scratchSelBox.copy(b);
          } else {
            scratchSelBox.set(
              new THREE.Vector3(...selRec.bounds[0]),
              new THREE.Vector3(...selRec.bounds[1])
            );
          }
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
              Math.max(12, Math.min(cw - 220, sx))
            )}px, ${Math.round(Math.max(12, Math.min(ch - 52, sy - 34)))}px, 0)`;
          } else {
            lblEl.style.display = 'none';
          }
        } else {
          lblEl.style.display = 'none';
        }
      }

      if (isSoftwareGl) afterDraw(animate);
      else frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      abortCtrl.abort();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      controls.removeEventListener('start', cancelLerp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      activeController?.dispose();
      controllerRef.current = null;
      pedestalGeo.dispose();
      pedestalMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      controls.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [sex, isSoftwareGl]);

  const ROOT_ONTOLOGY_FILTER = useMemo(
    () =>
      new Set([
        'physical anatomical entity',
        'anatomical entity',
        'material anatomical entity',
        'human body',
        'body',
        'body proper',
        'trunk',
        'thoracic segment of trunk',
        'abdominopelvic segment of trunk',
        'anatomical structure',
        'cardinal body part',
        'organ',
        'solid organ',
        'nonparenchymatous organ',
        'parenchymatous organ',
        'cavitated organ',
        'muscle organ',
        'region of vascular tree organ',
        'anatomical set',
        'organ system',
        'cardiovascular system',
        'alimentary system',
        'muscular system',
        'skeletal system',
        'nervous system',
        'respiratory system',
        'urinary system',
        'endocrine system',
        'lymphatic system',
        'reproductive system'
      ]),
    []
  );

  const FEATURED_PRIORITY_NAMES = useMemo(
    () =>
      new Set([
        'heart',
        'brain',
        'liver',
        'stomach',
        'right lung',
        'left lung',
        'right kidney',
        'left kidney',
        'skull',
        'cranium',
        'mandible',
        'left femur',
        'right femur',
        'pancreas',
        'spleen',
        'trachea',
        'esophagus',
        'urinary bladder',
        'arch of aorta',
        'gallbladder',
        'uterus',
        'skin'
      ]),
    []
  );

  // Filtered search results across ALL real FMA concepts & individual meshes
  const searchResults = useMemo(() => {
    if (!atlasData) return [];
    const q = normalizeAnatomyText(searchQuery);
    const pool =
      systemFilter === 'all'
        ? atlasData.structures
        : atlasData.structures.filter((s) => s.layerKey === systemFilter);

    if (!q) {
      // Show prominent real organs & multi-mesh anatomical structures first (skip abstract FMA buckets)
      const concrete = pool.filter((s) => {
        const low = s.nameEn.toLowerCase();
        if (ROOT_ONTOLOGY_FILTER.has(low)) return false;
        if (/^(subdivision of|set of|wall of|region of)\b/i.test(low) && s.meshCount > 40) return false;
        return s.meshCount < Math.max(220, atlasData.realMeshCount * 0.2);
      });
      const prioritized = [...concrete].sort((a, b) => {
        const aFeat = FEATURED_PRIORITY_NAMES.has(a.nameEn.toLowerCase()) ? 1 : 0;
        const bFeat = FEATURED_PRIORITY_NAMES.has(b.nameEn.toLowerCase()) ? 1 : 0;
        if (aFeat !== bFeat) return bFeat - aFeat;
        return Number(b.isCompoundConcept) - Number(a.isCompoundConcept) || b.triangleCount - a.triangleCount;
      });
      return prioritized.slice(0, 60);
    }

    const hits: AtlasStructureRecord[] = [];
    for (const item of pool) {
      const hay = normalizeAnatomyText(
        `${item.nameVi} ${item.nameEn} ${item.latinName} ${item.fmaId} ${item.id}`
      );
      if (hay.includes(q)) {
        hits.push(item);
        if (hits.length >= 80) break;
      }
    }
    return hits;
  }, [atlasData, searchQuery, systemFilter, ROOT_ONTOLOGY_FILTER, FEATURED_PRIORITY_NAMES]);

  // Per-system hierarchical tree items for left sidebar
  const treeItemsByLayer = useMemo(() => {
    const out: Record<AtlasLayerKey, AtlasStructureRecord[]> = {} as Record<
      AtlasLayerKey,
      AtlasStructureRecord[]
    >;
    for (const def of ATLAS_LAYER_DEFINITIONS) {
      out[def.key] = [];
    }
    if (!atlasData) return out;
    for (const item of atlasData.structures) {
      const low = item.nameEn.toLowerCase();
      if (ROOT_ONTOLOGY_FILTER.has(low)) continue;
      if (item.meshCount >= Math.max(220, atlasData.realMeshCount * 0.2)) continue;
      out[item.layerKey].push(item);
    }
    for (const key of Object.keys(out) as AtlasLayerKey[]) {
      out[key].sort((a, b) => {
        const aFeat = FEATURED_PRIORITY_NAMES.has(a.nameEn.toLowerCase()) ? 1 : 0;
        const bFeat = FEATURED_PRIORITY_NAMES.has(b.nameEn.toLowerCase()) ? 1 : 0;
        if (aFeat !== bFeat) return bFeat - aFeat;
        return Number(b.isCompoundConcept) - Number(a.isCompoundConcept) || a.nameEn.localeCompare(b.nameEn);
      });
    }
    return out;
  }, [atlasData, ROOT_ONTOLOGY_FILTER, FEATURED_PRIORITY_NAMES]);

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
      setLayerVisibility(createDefaultAtlasLayerVisibility());
    } else if (selectedRecord) {
      setIsolatedPartIds(selectedRecord.meshIds);
      focusRecord(selectedRecord);
    }
  };

  const handleCustomGltfUpload = async (slot: AnatomyGltfSlotSpec, file: File) => {
    const group = await loadAnatomyGltfSource(file);
    const subMeshes = indexGltfSubMeshes(group);
    setSessionUploads((prev) => {
      const next = new Map(prev);
      next.set(slot.organId, `${file.name} (${subMeshes.length} mesh)`);
      return next;
    });
    setCustomGltfNote(
      `Đã phân tích "${file.name}": ${subMeshes.length} mesh riêng biệt được lập chỉ mục (không gộp lưới).`
    );
  };

  const resetAllView = () => {
    setExplodePct(0);
    setClipAxis('none');
    setClipOffset(0);
    setClipFlip(false);
    setHiddenPartIds([]);
    setIsolatedPartIds([]);
    setSelectedRecordId(null);
    setExplorationMode('whole_body');
    setLayerVisibility(createDefaultAtlasLayerVisibility());
    setSkinOpacity(0.16);
    setMuscleOpacity(0.95);
    setBoneOpacity(1.0);
    setXray(false);
    setCameraView('reset');
  };

  const leftSidebar = (
    <aside
      data-testid="atlas-left-sidebar"
      className="w-full lg:w-[244px] xl:w-[258px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950 flex flex-col h-full max-h-full min-h-0 overflow-hidden"
    >
      {/* Sex & Mode Header */}
      <div className="p-2.5 border-b border-slate-800 space-y-2 bg-slate-900/80">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-teal-300 font-bold">
            Mẫu giải phẫu chuẩn
          </span>
          <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
            <button
              type="button"
              data-testid="atlas-sex-male"
              onClick={() => setSex('male')}
              className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                sex === 'male' ? 'bg-teal-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Nam (2.234)
            </button>
            <button
              type="button"
              data-testid="atlas-sex-female"
              onClick={() => setSex('female')}
              className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                sex === 'female' ? 'bg-teal-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Nữ (1.220)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 text-[11px]">
          <button
            type="button"
            data-testid="atlas-mode-whole"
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
            data-testid="atlas-mode-single"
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
      </div>

      {/* 12 Independent System Layer Controls + Hierarchical Tree */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        <div className="flex items-center justify-between px-1 pb-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
            Hệ cơ quan &amp; Cây phân cấp
          </span>
          <button
            type="button"
            onClick={() => {
              const allOn = Object.values(layerVisibility).every(Boolean);
              const next = {} as Record<AtlasLayerKey, boolean>;
              for (const d of ATLAS_LAYER_DEFINITIONS) {
                next[d.key] = !allOn;
              }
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
          const meshCount = atlasData?.layerStats[def.key]?.meshCount ?? 0;
          const treeNodes = treeItemsByLayer[def.key] || [];
          const hasData = meshCount > 0;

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
                  data-testid={`atlas-layer-toggle-${def.key}`}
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
                    {meshCount}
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
                <div className="border-t border-slate-800/80 bg-slate-950/70 max-h-44 overflow-y-auto px-1.5 py-1 space-y-0.5">
                  {!hasData ? (
                    <div className="px-2 py-1 text-[10px] text-slate-500 italic">
                      Chưa có mesh riêng trong bộ dữ liệu hiện tại
                    </div>
                  ) : (
                    treeNodes.slice(0, 80).map((item) => {
                      const active = selectedRecord?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-testid={`atlas-tree-item-${item.id}`}
                          onClick={() => selectStructureRecord(item)}
                          className={`w-full text-left px-2 py-1 rounded text-[11px] flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                            active
                              ? 'bg-teal-600/30 border border-teal-400/50 text-white font-bold'
                              : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{item.nameVi}</span>
                          {item.meshCount > 1 && (
                            <span className="text-[9px] font-mono text-sky-300 shrink-0">
                              {item.meshCount}m
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                  {treeNodes.length > 80 && (
                    <div className="px-2 py-1 text-[10px] text-slate-500">
                      +{treeNodes.length - 80} cấu trúc khác (dùng ô tìm kiếm bên phải)
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Opacity & X-Ray Controls */}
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
      data-testid="atlas-right-dossier"
      className="w-full lg:w-[264px] xl:w-[288px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-950 flex flex-col h-full max-h-full min-h-0 overflow-hidden"
    >
      {/* Search + System Filter */}
      <div className="p-2.5 border-b border-slate-800 space-y-2 bg-slate-900/80">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            data-testid="atlas-search-input"
            value={searchQuery}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              if (val.trim()) setSelectedRecordId(null);
            }}
            placeholder="Tìm Việt / Anh / FMA (vd: Heart, Dạ dày, Femur)..."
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
          data-testid="atlas-system-filter"
          value={systemFilter}
          onChange={(e) => {
            setSystemFilter(e.target.value as AtlasLayerKey | 'all');
            setSelectedRecordId(null);
          }}
          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none"
        >
          <option value="all">Tất cả hệ cơ quan ({atlasData?.structures.length || 0} mục)</option>
          {ATLAS_LAYER_DEFINITIONS.map((d) => (
            <option key={d.key} value={d.key}>
              {d.labelVi} ({atlasData?.layerStats[d.key]?.meshCount ?? 0} mesh)
            </option>
          ))}
        </select>
      </div>

      {/* Selected Structure Dossier OR Search Results */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {selectedRecord ? (
          <div data-testid="atlas-structure-dossier" className="space-y-2.5">
            <div className="rounded-xl border border-teal-500/45 bg-slate-900 p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-teal-300">
                    {ATLAS_LAYER_DEFINITIONS.find((d) => d.key === selectedRecord.layerKey)?.labelVi}
                  </div>
                  <h3 className="text-sm font-extrabold text-white leading-snug mt-0.5">
                    {selectedRecord.nameVi}
                  </h3>
                  <div className="text-xs text-sky-300 font-medium">{selectedRecord.nameEn}</div>
                  <div className="text-[11px] italic text-slate-400">
                    {selectedRecord.latinName} · <span className="font-mono">{selectedRecord.fmaId}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRecordId(null)}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                  title="Đóng chi tiết cấu trúc"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                <button
                  type="button"
                  data-testid="atlas-focus-selected-btn"
                  onClick={() => focusRecord(selectedRecord)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  <Crosshair className="w-3 h-3" /> Tập trung
                </button>
                <button
                  type="button"
                  data-testid="atlas-isolate-selected-btn"
                  onClick={() =>
                    setIsolatedPartIds((cur) =>
                      cur.length > 0 && cur.some((id) => selectedRecord.meshIds.includes(id))
                        ? []
                        : selectedRecord.meshIds
                    )
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                    isolatedPartIds.some((id) => selectedRecord.meshIds.includes(id))
                      ? 'bg-amber-500 border-amber-300 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                  }`}
                >
                  <Layers className="w-3 h-3" />{' '}
                  {isolatedPartIds.some((id) => selectedRecord.meshIds.includes(id))
                    ? 'Bỏ cô lập'
                    : 'Cô lập'}
                </button>
                <button
                  type="button"
                  data-testid="atlas-hide-selected-btn"
                  onClick={() =>
                    setHiddenPartIds((prev) =>
                      Array.from(new Set([...prev, ...selectedRecord.meshIds]))
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  <EyeOff className="w-3 h-3" /> Ẩn
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-[11px] leading-relaxed">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Vị trí giải phẫu</div>
                <div className="text-slate-100 mt-0.5">{selectedRecord.locationVi}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Mô tả chức năng</div>
                <div className="text-slate-100 mt-0.5">{selectedRecord.functionVi}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-400">ID / Mesh</div>
                  <div className="font-mono text-teal-300">
                    {selectedRecord.id} ({selectedRecord.meshCount} mesh)
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-400">Độ chi tiết</div>
                  <div className="font-mono text-slate-200">
                    {selectedRecord.triangleCount.toLocaleString('vi-VN')} tam giác
                  </div>
                </div>
              </div>

              {selectedRecord.parentId && (
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Cấu trúc cha</div>
                  <button
                    type="button"
                    onClick={() => {
                      const pRec = atlasData?.fmaToRecord.get(selectedRecord.parentId!);
                      if (pRec) selectStructureRecord(pRec);
                    }}
                    className="text-sky-300 hover:text-sky-200 underline text-left mt-0.5 cursor-pointer"
                  >
                    {selectedRecord.parentNameVi || selectedRecord.parentId}
                  </button>
                </div>
              )}

              {selectedRecord.relatedIds.length > 0 && (
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">
                    Cấu trúc liên quan ({selectedRecord.relatedIds.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selectedRecord.relatedIds.slice(0, 6).map((rid) => {
                      const rRec = atlasData?.partToRecord.get(rid);
                      if (!rRec) return null;
                      return (
                        <button
                          key={rid}
                          type="button"
                          onClick={() => selectStructureRecord(rRec)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-teal-600/30 border border-slate-700 text-[10px] text-slate-200 cursor-pointer truncate max-w-full"
                        >
                          {rRec.nameVi}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {selectedRecord.verifiedStatus === 'verified_fma'
                      ? 'Đã xác minh danh mục FMA / BodyParts3D'
                      : 'Đã xác minh HuBMAP HRA'}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400">{selectedRecord.source}</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-400 px-0.5">
              <span>{searchQuery ? 'Kết quả tìm kiếm' : 'Cấu trúc giải phẫu tiêu biểu'}</span>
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
                  data-testid={`atlas-search-result-${item.id}`}
                  onClick={() => selectStructureRecord(item)}
                  className="w-full text-left rounded-lg border border-slate-800 bg-slate-900/70 hover:border-teal-400/60 hover:bg-slate-800/80 px-2.5 py-1.5 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100 truncate">{item.nameVi}</span>
                    <span className="text-[10px] font-mono text-teal-300 shrink-0">
                      {item.meshCount > 1 ? `${item.meshCount} mesh` : item.fmaId}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{item.nameEn}</div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Real Dataset Telemetry & Custom GLB Import Footer */}
      <div className="p-2.5 border-t border-slate-800 bg-slate-900/80 text-[10px] text-slate-300 space-y-1.5">
        <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
          <span className="inline-flex items-center gap-1 text-teal-300 font-bold">
            <Database className="w-3 h-3" />
            {atlasData ? `${atlasData.realMeshCount.toLocaleString('vi-VN')} mesh thực` : 'Đang nạp...'}
          </span>
          <span className="text-slate-400">
            {atlasData ? `${atlasData.namedConceptCount.toLocaleString('vi-VN')} khái niệm FMA` : ''}
          </span>
        </div>
        {customGltfNote && (
          <div className="text-[10px] text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded px-2 py-1">
            {customGltfNote}
          </div>
        )}
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-slate-500 truncate">
            {sex === 'male' ? 'BodyParts3D 4.0 (CC BY 4.0)' : 'HuBMAP HRA v1.10 (CC BY 4.0)'}
          </span>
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
      data-testid="human-anatomy-atlas-studio"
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
            {title || 'Human Anatomy Atlas 3D (Giải phẫu Người Đa lưới Khoa học)'}
          </span>
        </div>

        {/* Tablet/Mobile Panel Switcher */}
        <div className="flex lg:hidden items-center gap-1 text-[11px]">
          {(
            [
              ['viewport', '3D'],
              ['systems', '12 Lớp'],
              ['dossier', 'Chi tiết']
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`px-2 py-1 rounded font-bold cursor-pointer ${
                mobileTab === id
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1 shrink-0">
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
            data-testid="atlas-toggle-label-btn"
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
            onClick={() => captureCanvasPng(canvasRef.current, `human-atlas-${sex}`)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">PNG</span>
          </button>
          <button
            type="button"
            data-testid="atlas-reset-all-btn"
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
          isFullscreen ? 'flex-1 min-h-[480px]' : heightClass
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
          data-testid="bio-3d-stage"
          data-bio-mode="human_anatomy_3d"
          data-atlas-sex={sex}
          data-load-percent={loadProgress.percent}
          data-render-ready={renderReady ? 'true' : 'false'}
          data-real-mesh-count={atlasData?.realMeshCount || 0}
          data-named-concept-count={atlasData?.namedConceptCount || 0}
          data-selected-part-id={selectedRecord?.id || ''}
          className={`relative flex-1 min-w-0 min-h-0 overflow-hidden bg-slate-950 ${
            mobileTab === 'viewport' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col lg:h-full'
          }`}
        >
          <div className="relative flex-1 min-h-0 overflow-hidden">
            <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing touch-none" />

            {/* On-demand single selected structure callout (off by default for zero clutter) */}
            <div
              ref={labelOverlayRef}
              style={{ display: 'none' }}
              className="pointer-events-none absolute top-0 left-0 z-10 rounded-lg border border-teal-400/70 bg-slate-950/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg whitespace-nowrap"
            >
              {selectedRecord?.nameVi}
            </div>

            {/* Hover Name Readout (constrained width so it never collides with camera toolbar) */}
            {hoveredRecord && (
              <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[calc(100%-225px)] truncate rounded-lg border border-slate-700 bg-slate-950/95 px-2.5 py-1 text-xs text-slate-100 shadow-md">
                <span className="font-bold text-teal-300">{hoveredRecord.nameVi}</span>{' '}
                <span className="text-[10px] font-mono text-slate-400">({hoveredRecord.fmaId})</span>
              </div>
            )}

            {/* Chunk Streaming Progress */}
            {loadProgress.percent < 100 && !loadError && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 rounded-lg border border-teal-500/40 bg-slate-950/95 px-3 py-1.5 text-[11px] text-teal-200 flex items-center gap-2">
                <span className="font-mono font-bold tabular-nums">{loadProgress.percent}%</span>
                <span>
                  Đang nạp mô hình đa lưới ({loadProgress.loaded}/{loadProgress.total} gói)...
                </span>
              </div>
            )}

            {loadError && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 rounded-lg border border-rose-500/50 bg-rose-950/95 px-3 py-1.5 text-xs text-rose-200">
                {loadError}
              </div>
            )}

            {/* Camera Views Toolbar (Front / Back / Left / Right / Top / Bottom / Iso / Zoom) */}
            <div
              data-testid="atlas-camera-toolbar"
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
                    ['reset', 'Đặt lại']
                  ] as const
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    data-testid={`atlas-cam-${id}`}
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
                  data-testid="atlas-zoom-in"
                  onClick={() => handleZoomStep(0.76)}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title="Phóng to"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid="atlas-zoom-out"
                  onClick={() => handleZoomStep(1.28)}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title="Thu nhỏ"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Active Hidden/Isolated Quick Restore Pill */}
            {(hiddenPartIds.length > 0 || isolatedPartIds.length > 0) && (
              <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5">
                {isolatedPartIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsolatedPartIds([])}
                    className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                  >
                    Thoát cô lập ({isolatedPartIds.length} mesh)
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
            {/* Exploded View Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-amber-300 shrink-0">Tách lớp (Explode):</span>
              <input
                type="range"
                data-testid="atlas-explode-slider"
                min={0}
                max={100}
                step={2}
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                className="w-28 sm:w-36 accent-amber-400 h-1.5 cursor-pointer"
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

            {/* Real WebGL Geometry Cross-Section Slicing */}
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
                  data-testid={`atlas-clip-${axis}`}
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
                    data-testid="atlas-clip-slider"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={clipOffset}
                    onChange={(e) => setClipOffset(Number(e.target.value))}
                    className="w-24 sm:w-28 accent-sky-400 h-1.5 cursor-pointer"
                  />
                  <button
                    type="button"
                    data-testid="atlas-clip-flip"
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
          setSessionUploads((prev) => {
            const next = new Map(prev);
            next.delete(orgId);
            return next;
          });
          setCustomGltfNote(null);
        }}
        activeAtlasSummary={
          atlasData
            ? {
                label:
                  sex === 'male'
                    ? 'Nam (BodyParts3D 4.0 Full-Body)'
                    : 'Nữ (HuBMAP Human Reference Atlas v1.10)',
                meshCount: atlasData.realMeshCount,
                conceptCount: atlasData.namedConceptCount,
                license: 'CC BY 4.0'
              }
            : null
        }
      />
    </div>
  );

  if (embedded) {
    return (
      <ViewportPortal active={isFullscreen}>
        <div
          className={
            isFullscreen
              ? 'fixed inset-0 z-[100] h-[100dvh] w-screen bg-slate-950 p-2 sm:p-3 flex flex-col'
              : 'w-full'
          }
        >
          {stageContent}
        </div>
      </ViewportPortal>
    );
  }

  return (
    <ViewportPortal active={isFullscreen}>
      <div
        className={
          isFullscreen
            ? 'fixed inset-0 z-[100] h-[100dvh] w-screen bg-slate-950 p-2 sm:p-3 flex flex-col'
            : 'w-full'
        }
      >
        {stageContent}
      </div>
    </ViewportPortal>
  );
};
