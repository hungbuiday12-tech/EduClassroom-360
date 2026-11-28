import * as THREE from 'three';
import {
  AtlasChunkSpec,
  AtlasLayerKey,
  AtlasManifestJson,
  AtlasRawPart,
  AtlasRawSystem,
  AtlasSex,
  AtlasStructureRecord,
  buildAtlasIndex,
  ClippingPlaneAxis,
  computeAnatomyClipPlaneParams,
  mapRawSystemToLayerKey,
  RAW_SYSTEM_COLORS
} from './anatomyAtlasTypes';

export interface AtlasEngineState {
  layerVisibility: Record<AtlasLayerKey, boolean>;
  skinOpacity: number; // 0..1
  muscleOpacity: number; // 0..1
  boneOpacity: number; // 0..1
  explode: number; // 0..1
  explodeScope: 'whole_body' | 'selected_system';
  selectedIds: ReadonlySet<string>; // partIds (FJ...)
  hoveredPartId: string | null;
  hiddenPartIds: ReadonlySet<string>;
  isolatedPartIds: ReadonlySet<string>;
  clipAxis: ClippingPlaneAxis;
  clipOffset: number; // -1..1
  clipFlip: boolean;
  xray: boolean;
}

export interface AtlasLoadedData {
  sex: AtlasSex;
  manifest: AtlasManifestJson;
  structures: AtlasStructureRecord[];
  partToRecord: Map<string, AtlasStructureRecord>;
  fmaToRecord: Map<string, AtlasStructureRecord>;
  realMeshCount: number;
  namedConceptCount: number;
  layerStats: Record<AtlasLayerKey, { meshCount: number; conceptCount: number }>;
}

const manifestCache = new Map<AtlasSex, AtlasLoadedData>();
const chunkBufferCache = new Map<string, ArrayBuffer>();

export async function loadAtlasManifestData(
  sex: AtlasSex,
  signal?: AbortSignal
): Promise<AtlasLoadedData> {
  const existing = manifestCache.get(sex);
  if (existing) return existing;

  const url =
    sex === 'female'
      ? './assets/anatomy/atlas/atlas-female.json'
      : './assets/anatomy/atlas/atlas-male.json';
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Không thể tải dữ liệu giải phẫu ${sex} (${res.status}).`);
  }
  const manifest = (await res.json()) as AtlasManifestJson;
  const indexed = buildAtlasIndex(manifest);
  const loaded: AtlasLoadedData = {
    sex,
    manifest,
    ...indexed
  };
  manifestCache.set(sex, loaded);
  return loaded;
}

export async function decodeCompressedChunkBuffer(
  chunk: AtlasChunkSpec,
  signal?: AbortSignal
): Promise<ArrayBuffer> {
  const cacheKey = `${chunk.gzip || chunk.url}:${chunk.bytes}`;
  const cached = chunkBufferCache.get(cacheKey);
  if (cached) return cached;

  const targetUrl = chunk.gzip || chunk.url;
  const response = await fetch(targetUrl, { signal });
  if (!response.ok) {
    throw new Error(`Không thể tải gói dữ liệu ${targetUrl} (${response.status}).`);
  }

  const payload = await response.arrayBuffer();
  const sig = new Uint8Array(payload, 0, Math.min(2, payload.byteLength));
  const isGzip = sig.length >= 2 && sig[0] === 0x1f && sig[1] === 0x8b;

  let buffer: ArrayBuffer;
  if (isGzip && typeof DecompressionStream !== 'undefined') {
    buffer = await new Response(
      new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))
    ).arrayBuffer();
  } else {
    buffer = payload;
  }

  if (buffer.byteLength !== chunk.bytes) {
    throw new Error(
      `Gói dữ liệu ${targetUrl} không khớp kích thước (${buffer.byteLength} !== ${chunk.bytes}).`
    );
  }
  chunkBufferCache.set(cacheKey, buffer);
  return buffer;
}

/**
 * Merges indexed BufferGeometries belonging to the same raw anatomical system within a streamed chunk,
 * preserving each part's unique `partIndex` attribute for GPU-driven per-mesh visibility, explosion & highlighting.
 */
function mergeSystemPartGeometries(
  parts: Array<{ partIndex: number; geometry: THREE.BufferGeometry }>
): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const item of parts) {
    totalVerts += item.geometry.getAttribute('position').count;
    totalIndices += item.geometry.getIndex()!.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Int16Array(totalVerts * 3);
  const partIndices = new Float32Array(totalVerts);
  const indices = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (const item of parts) {
    const posAttr = item.geometry.getAttribute('position') as THREE.BufferAttribute;
    const normAttr = item.geometry.getAttribute('normal') as THREE.BufferAttribute;
    const idxAttr = item.geometry.getIndex()!;
    const vCount = posAttr.count;

    positions.set(posAttr.array as Float32Array, vOffset * 3);
    normals.set(normAttr.array as Int16Array, vOffset * 3);
    partIndices.fill(item.partIndex, vOffset, vOffset + vCount);

    const srcIdx = idxAttr.array as Uint32Array;
    for (let k = 0; k < srcIdx.length; k++) {
      indices[iOffset + k] = srcIdx[k] + vOffset;
    }

    vOffset += vCount;
    iOffset += srcIdx.length;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true));
  merged.setAttribute('partIndex', new THREE.BufferAttribute(partIndices, 1));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  return merged;
}

const SYSTEM_EXPLODE_AXES: Record<AtlasLayerKey, [number, number, number]> = {
  integumentary: [0, 0.04, 0.56],
  muscular: [0, 0.02, 0.36],
  skeletal: [0, 0, -0.34],
  respiratory: [0, 0.14, 0.24],
  circulatory: [0.28, 0.08, 0.2],
  digestive: [-0.26, -0.06, 0.24],
  nervous: [0, 0.34, -0.18],
  urinary: [0.22, -0.1, -0.22],
  endocrine: [-0.22, 0.18, 0.12],
  lymphatic: [0.26, 0.12, 0.08],
  reproductive: [0, -0.32, 0.22],
  sensory: [0, 0.28, 0.28]
};

export interface AtlasSceneController {
  root: THREE.Group;
  bodyBoundsMin: [number, number, number];
  bodyBoundsMax: [number, number, number];
  bodyCenter: THREE.Vector3;
  clipPlane: THREE.Plane;
  applyState: (state: AtlasEngineState, dt: number) => boolean;
  pickPartAtRay: (raycaster: THREE.Raycaster) => { part: AtlasRawPart; distance: number; point: THREE.Vector3 } | null;
  getWorldBoxForParts: (partIds: readonly string[]) => THREE.Box3;
  getLoadedChunkCount: () => number;
  getTotalChunkCount: () => number;
  dispose: () => void;
}

export function createAtlasSceneController(
  data: AtlasLoadedData,
  options: {
    isLowEnd?: boolean;
    onChunkProgress?: (loadedChunks: number, totalChunks: number, percent: number) => void;
    onAllLoaded?: () => void;
    onError?: (err: Error) => void;
  }
): AtlasSceneController {
  const { manifest } = data;
  const parts = manifest.parts;
  const root = new THREE.Group();
  root.name = `human_atlas_${data.sex}`;

  // Compute whole-body bounds from part metadata immediately (before chunks even finish streaming!)
  const bodyMin: [number, number, number] = [Infinity, Infinity, Infinity];
  const bodyMax: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const partCenters: THREE.Vector3[] = new Array(parts.length);
  const partLocalBoxes: THREE.Box3[] = new Array(parts.length);
  const partIndexById = new Map<string, number>();

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    partIndexById.set(p.id, i);
    const min = p.bounds[0];
    const max = p.bounds[1];
    for (let k = 0; k < 3; k++) {
      if (min[k] < bodyMin[k]) bodyMin[k] = min[k];
      if (max[k] > bodyMax[k]) bodyMax[k] = max[k];
    }
    partCenters[i] = new THREE.Vector3(
      (min[0] + max[0]) * 0.5,
      (min[1] + max[1]) * 0.5,
      (min[2] + max[2]) * 0.5
    );
    partLocalBoxes[i] = new THREE.Box3(
      new THREE.Vector3(min[0], min[1], min[2]),
      new THREE.Vector3(max[0], max[1], max[2])
    );
  }

  const bodyCenter = new THREE.Vector3(
    (bodyMin[0] + bodyMax[0]) * 0.5,
    (bodyMin[1] + bodyMax[1]) * 0.5,
    (bodyMin[2] + bodyMax[2]) * 0.5
  );

  // GPU DataTextures for zero-CPU-reupload per-part transform & highlight state
  const texWidth = THREE.MathUtils.ceilPowerOfTwo(Math.max(1, parts.length));
  const partTransformData = new Float32Array(texWidth * 4);
  for (let i = 0; i < parts.length; i++) {
    const lk = mapRawSystemToLayerKey(parts[i].system);
    partTransformData[i * 4 + 3] = lk === 'integumentary' || lk === 'reproductive' ? 0.0 : 1.0;
  }
  const partTransformTex = new THREE.DataTexture(
    partTransformData,
    texWidth,
    1,
    THREE.RGBAFormat,
    THREE.FloatType
  );
  partTransformTex.minFilter = THREE.NearestFilter;
  partTransformTex.magFilter = THREE.NearestFilter;
  partTransformTex.needsUpdate = true;

  // r = selected(255), g = hovered(255), b = dimmed(255), a = customOpacityByte(0..255)
  const partStateData = new Uint8Array(texWidth * 4);
  const partStateTex = new THREE.DataTexture(
    partStateData,
    texWidth,
    1,
    THREE.RGBAFormat,
    THREE.UnsignedByteType
  );
  partStateTex.minFilter = THREE.NearestFilter;
  partStateTex.magFilter = THREE.NearestFilter;
  partStateTex.needsUpdate = true;

  const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10);
  let clipActive = false;

  // Material factory per rawSystem with medical-grade PBR properties + shader hook for per-part GPU animation
  const systemMaterials = new Map<AtlasRawSystem, THREE.MeshPhysicalMaterial>();
  const getSystemMaterial = (rawSys: AtlasRawSystem): THREE.MeshPhysicalMaterial => {
    const existing = systemMaterials.get(rawSys);
    if (existing) return existing;

    const hex = RAW_SYSTEM_COLORS[rawSys] || '#aebbb8';
    const isSkin = rawSys === 'integumentary';
    const isBone = rawSys === 'skeletal' || rawSys === 'borrowed';
    const isVesselOrHeart = rawSys === 'cardiac' || rawSys === 'arterial' || rawSys === 'venous';
    const isMuscle = rawSys === 'muscular' || rawSys === 'donor-muscle';
    const isSensory = rawSys === 'sensory';

    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      roughness: isBone ? 0.44 : isVesselOrHeart ? 0.36 : isMuscle ? 0.54 : isSkin ? 0.62 : 0.48,
      metalness: isBone ? 0.04 : 0.02,
      clearcoat: isVesselOrHeart ? 0.28 : isSensory ? 0.42 : isMuscle ? 0.1 : 0.04,
      clearcoatRoughness: 0.32,
      side: THREE.DoubleSide,
      transparent: isSkin,
      opacity: isSkin ? 0.16 : 1.0,
      depthWrite: !isSkin,
      clippingPlanes: [],
      clipShadows: true
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPartTransformTex = { value: partTransformTex };
      shader.uniforms.uPartStateTex = { value: partStateTex };
      shader.uniforms.uTexWidth = { value: texWidth };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute float partIndex;
          uniform sampler2D uPartTransformTex;
          uniform sampler2D uPartStateTex;
          uniform float uTexWidth;
          varying vec4 vPartState;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float pU = (partIndex + 0.5) / uTexWidth;
          vec4 pTr = texture2D(uPartTransformTex, vec2(pU, 0.5));
          vPartState = texture2D(uPartStateTex, vec2(pU, 0.5));
          if (pTr.w < 0.5) {
            transformed = vec3(0.0);
          } else {
            transformed += pTr.xyz;
          }`
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          if (pTr.w < 0.5) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          }`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec4 vPartState;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          if (vPartState.r > 0.5) {
            totalEmissiveRadiance += vec3(0.08, 0.45, 0.42);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.18, 0.88, 0.78), 0.32);
          } else if (vPartState.g > 0.5) {
            totalEmissiveRadiance += vec3(0.16, 0.14, 0.04);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98, 0.78, 0.25), 0.22);
          } else if (vPartState.b > 0.5) {
            diffuseColor.a *= 0.16;
            diffuseColor.rgb *= 0.55;
          }`
        );
    };
    mat.customProgramCacheKey = () => `anatomy_atlas_${rawSys}`;

    systemMaterials.set(rawSys, mat);
    return mat;
  };

  // Picker meshes stored per partIndex for exact single-mesh raycasting (never rendered in GPU loop)
  const pickerMeshes: Array<THREE.Mesh | undefined> = new Array(parts.length);
  const pickerMat = new THREE.MeshBasicMaterial();
  const batchedGeometries: THREE.BufferGeometry[] = [];
  const partGeometries: THREE.BufferGeometry[] = [];

  // Visual subtle anatomical pedestal disc + subtle cross-section plane visual guide
  const clipHelperGeo = new THREE.PlaneGeometry(1.4, 2.0);
  const clipHelperMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const clipHelperMesh = new THREE.Mesh(clipHelperGeo, clipHelperMat);
  clipHelperMesh.visible = false;
  root.add(clipHelperMesh);

  const abortCtrl = new AbortController();
  let disposed = false;
  let loadedChunkCount = 0;
  let currentExplode = 0;

  // Group part indices by chunk for streaming
  const partsByChunk: number[][] = Array.from({ length: manifest.chunks.length }, () => []);
  for (let i = 0; i < parts.length; i++) {
    const ch = parts[i].chunk;
    if (partsByChunk[ch]) partsByChunk[ch].push(i);
  }

  const streamChunk = async (chunkIdx: number) => {
    const chunkSpec = manifest.chunks[chunkIdx];
    const buffer = await decodeCompressedChunkBuffer(chunkSpec, abortCtrl.signal);
    if (disposed || abortCtrl.signal.aborted) return;

    const indicesInChunk = partsByChunk[chunkIdx] || [];
    const groupedBySys = new Map<
      AtlasRawSystem,
      Array<{ partIndex: number; geometry: THREE.BufferGeometry }>
    >();

    for (const partIdx of indicesInChunk) {
      const p = parts[partIdx];
      const geo = new THREE.BufferGeometry();
      // Copy typed slices into standalone buffers so cached chunk ArrayBuffer cannot be detached or mutated
      const posSlice = new Float32Array(
        buffer.slice(p.positions, p.positions + p.vertexCount * 3 * 4)
      );
      const normSlice = new Int16Array(
        buffer.slice(p.normals, p.normals + p.vertexCount * 3 * 2)
      );
      const idxSlice = new Uint32Array(
        buffer.slice(p.indices, p.indices + p.indexCount * 4)
      );

      geo.setAttribute('position', new THREE.BufferAttribute(posSlice, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normSlice, 3, true));
      geo.setIndex(new THREE.BufferAttribute(idxSlice, 1));
      geo.boundingBox = partLocalBoxes[partIdx].clone();
      geo.boundingSphere = new THREE.Sphere();
      geo.boundingBox.getBoundingSphere(geo.boundingSphere);

      partGeometries.push(geo);
      const picker = new THREE.Mesh(geo, pickerMat);
      picker.userData.partId = p.id;
      picker.userData.partIndex = partIdx;
      pickerMeshes[partIdx] = picker;

      let arr = groupedBySys.get(p.system);
      if (!arr) {
        arr = [];
        groupedBySys.set(p.system, arr);
      }
      arr.push({ partIndex: partIdx, geometry: geo });
    }

    for (const [rawSys, list] of groupedBySys.entries()) {
      const mergedGeo = mergeSystemPartGeometries(list);
      batchedGeometries.push(mergedGeo);
      const mat = getSystemMaterial(rawSys);
      const batchMesh = new THREE.Mesh(mergedGeo, mat);
      batchMesh.name = `atlas_batch_${rawSys}_c${chunkIdx}`;
      batchMesh.frustumCulled = false; // dynamic vertex offset in shader can move outside un-exploded bounding sphere
      batchMesh.castShadow = !options.isLowEnd && rawSys !== 'integumentary';
      batchMesh.receiveShadow = !options.isLowEnd;
      batchMesh.userData.rawSystem = rawSys;
      batchMesh.userData.layerKey = mapRawSystemToLayerKey(rawSys);
      root.add(batchMesh);
    }

    loadedChunkCount += 1;
    const pct = Math.round((loadedChunkCount / manifest.chunks.length) * 100);
    options.onChunkProgress?.(loadedChunkCount, manifest.chunks.length, pct);
  };

  // Progressive concurrent streaming (3 chunks at a time)
  void (async () => {
    try {
      let cursor = 0;
      const concurrency = 3;
      await Promise.all(
        Array.from({ length: concurrency }, async () => {
          while (cursor < manifest.chunks.length && !disposed) {
            const idx = cursor++;
            await streamChunk(idx);
          }
        })
      );
      if (!disposed) {
        options.onAllLoaded?.();
      }
    } catch (err) {
      if (!disposed && !(err instanceof DOMException && err.name === 'AbortError')) {
        options.onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    }
  })();

  // Scratch vectors to avoid per-frame allocations
  const scratchOffset = new THREE.Vector3();
  const scratchRayBox = new THREE.Box3();
  const scratchHit = new THREE.Vector3();
  let lastStateKey = '';

  const applyState = (state: AtlasEngineState, dt: number): boolean => {
    const targetExp = state.explode;
    const expMoving = Math.abs(currentExplode - targetExp) > 0.0005;
    if (expMoving) {
      currentExplode = THREE.MathUtils.damp(currentExplode, targetExp, 9, Math.max(0.004, dt));
      if (Math.abs(currentExplode - targetExp) < 0.0008) currentExplode = targetExp;
    }

    // Update Clipping Plane
    const clipParams = computeAnatomyClipPlaneParams(
      state.clipAxis,
      state.clipOffset,
      bodyMin,
      bodyMax,
      state.clipFlip
    );
    if (clipParams) {
      clipPlane.normal.set(clipParams.normal[0], clipParams.normal[1], clipParams.normal[2]);
      clipPlane.constant = clipParams.constant;
      clipActive = true;
      clipHelperMesh.visible = true;
      const planeCoord = -clipParams.constant * (clipParams.normal[0] + clipParams.normal[1] + clipParams.normal[2]);
      if (state.clipAxis === 'sagittal') {
        clipHelperMesh.rotation.set(0, Math.PI / 2, 0);
        clipHelperMesh.position.set(planeCoord, bodyCenter.y, bodyCenter.z);
        clipHelperMesh.scale.set(0.7, 1.0, 1);
      } else if (state.clipAxis === 'coronal') {
        clipHelperMesh.rotation.set(0, 0, 0);
        clipHelperMesh.position.set(bodyCenter.x, bodyCenter.y, planeCoord);
        clipHelperMesh.scale.set(0.85, 1.0, 1);
      } else {
        clipHelperMesh.rotation.set(Math.PI / 2, 0, 0);
        clipHelperMesh.position.set(bodyCenter.x, planeCoord, bodyCenter.z);
        clipHelperMesh.scale.set(0.75, 0.5, 1);
      }
    } else {
      clipActive = false;
      clipHelperMesh.visible = false;
    }

    // Sync materials opacity / xray / clipping
    for (const [rawSys, mat] of systemMaterials.entries()) {
      const layer = mapRawSystemToLayerKey(rawSys);
      const sysOn = state.layerVisibility[layer];
      let desiredOpacity = 1.0;
      if (layer === 'integumentary') {
        desiredOpacity = state.xray ? Math.min(0.12, state.skinOpacity) : state.skinOpacity;
      } else if (layer === 'muscular') {
        desiredOpacity = state.xray ? Math.min(0.18, state.muscleOpacity) : state.muscleOpacity;
      } else if (layer === 'skeletal') {
        desiredOpacity = state.xray ? Math.min(0.28, state.boneOpacity) : state.boneOpacity;
      }

      const hasIsolate = state.isolatedPartIds.size > 0;
      const shouldBeTransparent =
        desiredOpacity < 0.99 || (hasIsolate && layer !== 'integumentary');

      if (mat.opacity !== desiredOpacity) {
        mat.opacity = desiredOpacity;
      }
      if (mat.transparent !== shouldBeTransparent) {
        mat.transparent = shouldBeTransparent;
        mat.needsUpdate = true;
      }
      mat.depthWrite = !shouldBeTransparent || desiredOpacity > 0.72;
      mat.visible = sysOn && desiredOpacity > 0.015;

      const wantedClip = clipActive ? [clipPlane] : [];
      if ((mat.clippingPlanes?.length || 0) !== wantedClip.length) {
        mat.clippingPlanes = wantedClip;
      } else if (clipActive && mat.clippingPlanes && mat.clippingPlanes[0]) {
        mat.clippingPlanes[0].copy(clipPlane);
      }
    }

    // Determine active scope for per-system vs whole-body explosion
    let activeExplodeLayer: AtlasLayerKey | null = null;
    if (state.explodeScope === 'selected_system' && state.selectedIds.size > 0) {
      const firstId = state.selectedIds.values().next().value;
      const idx = firstId ? partIndexById.get(firstId) : undefined;
      if (idx !== undefined) {
        activeExplodeLayer = mapRawSystemToLayerKey(parts[idx].system);
      }
    }

    // Build compact dirty check key
    const stateKey = [
      currentExplode.toFixed(4),
      state.explodeScope,
      activeExplodeLayer || '',
      state.hoveredPartId || '',
      state.xray ? 1 : 0,
      Array.from(state.selectedIds).join(','),
      Array.from(state.hiddenPartIds).join(','),
      Array.from(state.isolatedPartIds).join(','),
      Object.entries(state.layerVisibility)
        .map(([k, v]) => `${k}:${v ? 1 : 0}`)
        .join('|'),
      loadedChunkCount
    ].join('#');

    if (stateKey !== lastStateKey || expMoving) {
      const hasIsolate = state.isolatedPartIds.size > 0;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const layer = mapRawSystemToLayerKey(p.system);
        const sysOn = state.layerVisibility[layer];
        const isHidden = state.hiddenPartIds.has(p.id);
        const isSelected = state.selectedIds.has(p.id);
        const isHovered = state.hoveredPartId === p.id;
        const isIsolatedTarget = state.isolatedPartIds.has(p.id);

        const visible = !isHidden && (sysOn || isSelected || isIsolatedTarget) && (!hasIsolate || isIsolatedTarget);
        const dimmed = false; // in isolate mode we cleanly hide non-isolated or keep 100% crisp focus!

        let dx = 0;
        let dy = 0;
        let dz = 0;

        if (currentExplode > 0.0005 && visible) {
          const c = partCenters[i];
          const shouldExplodeThis =
            state.explodeScope === 'whole_body' ||
            !activeExplodeLayer ||
            layer === activeExplodeLayer;

          if (shouldExplodeThis) {
            const sysAxis = SYSTEM_EXPLODE_AXES[layer] || [0, 0, 0];
            // Ordered non-overlapping radial offset from anatomical body/region center + system layer separation
            const rx = c.x - bodyCenter.x;
            const ry = c.y - bodyCenter.y;
            const rz = c.z - bodyCenter.z;
            const radialScale = state.explodeScope === 'selected_system' ? 1.35 : 0.72;
            const sysScale = state.explodeScope === 'selected_system' ? 0.25 : 1.0;

            dx = (sysAxis[0] * sysScale + rx * radialScale) * currentExplode;
            dy = (sysAxis[1] * sysScale + ry * radialScale * 0.65) * currentExplode;
            dz = (sysAxis[2] * sysScale + rz * radialScale) * currentExplode;
          }
        }

        partTransformData[i * 4] = dx;
        partTransformData[i * 4 + 1] = dy;
        partTransformData[i * 4 + 2] = dz;
        partTransformData[i * 4 + 3] = visible ? 1.0 : 0.0;

        partStateData[i * 4] = isSelected ? 255 : 0;
        partStateData[i * 4 + 1] = isHovered ? 255 : 0;
        partStateData[i * 4 + 2] = dimmed ? 255 : 0;
        partStateData[i * 4 + 3] = 255;

        const picker = pickerMeshes[i];
        if (picker) {
          picker.position.set(dx, dy, dz);
          picker.updateMatrixWorld(true);
        }
      }

      partTransformTex.needsUpdate = true;
      partStateTex.needsUpdate = true;
      lastStateKey = stateKey;
      return true;
    }

    return expMoving;
  };

  const pickPartAtRay = (
    raycaster: THREE.Raycaster
  ): { part: AtlasRawPart; distance: number; point: THREE.Vector3 } | null => {
    let bestDist = Infinity;
    let bestIdx = -1;
    const bestPoint = new THREE.Vector3();

    // Check whether solid non-skin meshes are visible so user can click straight through translucent skin!
    let hasSolidVisible = false;
    for (let i = 0; i < parts.length; i++) {
      if (partTransformData[i * 4 + 3] > 0.5 && parts[i].system !== 'integumentary') {
        hasSolidVisible = true;
        break;
      }
    }

    for (let i = 0; i < parts.length; i++) {
      if (partTransformData[i * 4 + 3] < 0.5) continue;
      const picker = pickerMeshes[i];
      if (!picker) continue;
      if (hasSolidVisible && parts[i].system === 'integumentary') continue;

      scratchOffset.set(
        partTransformData[i * 4],
        partTransformData[i * 4 + 1],
        partTransformData[i * 4 + 2]
      );
      scratchRayBox.copy(partLocalBoxes[i]).translate(scratchOffset);
      if (!raycaster.ray.intersectBox(scratchRayBox, scratchHit)) continue;

      const hits = raycaster.intersectObject(picker, false);
      if (hits.length > 0) {
        for (const h of hits) {
          // Respect active clipping plane so hidden clipped-away side cannot intercept clicks!
          if (clipActive && clipPlane.distanceToPoint(h.point) < -1e-4) {
            continue;
          }
          if (h.distance < bestDist) {
            bestDist = h.distance;
            bestIdx = i;
            bestPoint.copy(h.point);
          }
          break;
        }
      }
    }

    if (bestIdx < 0) return null;
    return {
      part: parts[bestIdx],
      distance: bestDist,
      point: bestPoint
    };
  };

  const getWorldBoxForParts = (partIds: readonly string[]): THREE.Box3 => {
    const out = new THREE.Box3();
    for (const pid of partIds) {
      const idx = partIndexById.get(pid);
      if (idx === undefined) continue;
      scratchOffset.set(
        partTransformData[idx * 4],
        partTransformData[idx * 4 + 1],
        partTransformData[idx * 4 + 2]
      );
      scratchRayBox.copy(partLocalBoxes[idx]).translate(scratchOffset);
      out.union(scratchRayBox);
    }
    return out;
  };

  const dispose = () => {
    disposed = true;
    abortCtrl.abort();
    for (const g of batchedGeometries) g.dispose();
    for (const g of partGeometries) g.dispose();
    for (const m of systemMaterials.values()) m.dispose();
    clipHelperGeo.dispose();
    clipHelperMat.dispose();
    pickerMat.dispose();
    partTransformTex.dispose();
    partStateTex.dispose();
  };

  return {
    root,
    bodyBoundsMin: bodyMin,
    bodyBoundsMax: bodyMax,
    bodyCenter,
    clipPlane,
    applyState,
    pickPartAtRay,
    getWorldBoxForParts,
    getLoadedChunkCount: () => loadedChunkCount,
    getTotalChunkCount: () => manifest.chunks.length,
    dispose
  };
}
