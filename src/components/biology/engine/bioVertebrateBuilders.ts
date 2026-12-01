import * as THREE from 'three';
import { BioMaterialVault } from './bioMaterials';
import type {
  AnatomyBuildResult,
  AnatomySystemKey,
  AnatomyVisibilityConfig,
} from './bioAnatomyBuilder';
import {
  AtlasLayerKey,
  ClippingPlaneAxis,
  computeAnatomyClipPlaneParams,
} from './anatomyAtlasTypes';
import { resolvePartVisibilityState } from './bioCameraFocus';
import { tagOrgan, tagSubOrgan } from './bioAnatomyPrimitives';

export type VertebrateSystemId =
  | 'animal_mammal'
  | 'animal_bird'
  | 'animal_reptile'
  | 'animal_amphibian'
  | 'animal_fish';

export type SandboxRegisterOrganFn = (
  id: string,
  group: THREE.Group,
  animate?: (elapsed: number, rate: number) => void
) => void;

export interface VertebrateStudioVisibilityConfig {
  layerVisibility: Record<AtlasLayerKey, boolean>;
  skinOpacity: number;
  muscleOpacity: number;
  boneOpacity: number;
  explode: number;
  explodeScope: 'whole_body' | 'selected_system';
  selectedOrganIds: ReadonlySet<string>;
  hoveredOrganId: string | null;
  hiddenPartIds: ReadonlySet<string>;
  isolatedPartIds: ReadonlySet<string>;
  clipAxis: ClippingPlaneAxis;
  clipOffset: number;
  clipFlip: boolean;
  xray: boolean;
}

export interface VertebrateExplorerBuildResult extends AnatomyBuildResult {
  pedestal: THREE.Mesh;
  pedestalRing: THREE.Mesh;
  getWorldBoxForParts: (partIds: readonly string[]) => THREE.Box3;
  getBodyBounds: () => { min: [number, number, number]; max: [number, number, number] };
  pickPartAtRay: (raycaster: THREE.Raycaster) => { organId: string; label: string } | null;
  applyStudioState: (
    cfg: VertebrateStudioVisibilityConfig,
    simTime: number,
    dt: number,
    bpm?: number
  ) => void;
  dispose: () => void;
}

function makeSculptedBlob(
  rx: number,
  ry: number,
  rz: number,
  segW = 28,
  segH = 20,
  deform?: (v: THREE.Vector3, n: THREE.Vector3) => void
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, segW, segH);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.copy(v).normalize();
    v.set(v.x * rx, v.y * ry, v.z * rz);
    if (deform) deform(v, n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeTube(
  pts: Array<[number, number, number]>,
  radius: number,
  tubSeg = 28,
  radSeg = 12,
  taper?: (t: number) => number
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, tubSeg, radius, radSeg, false);
  if (!taper) return geo;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  const stride = radSeg + 1;
  for (let i = 0; i <= tubSeg; i++) {
    const t = i / tubSeg;
    curve.getPointAt(t, c);
    const scale = taper(t);
    for (let j = 0; j < stride; j++) {
      const idx = i * stride + j;
      if (idx >= pos.count) break;
      v.fromBufferAttribute(pos, idx);
      v.sub(c).multiplyScalar(scale).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function makeFinShapeGeometry(points: Array<[number, number]>, thickness = 0.025): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: thickness * 0.3,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Legacy helper preserved for older sandbox callers.
 */
export function buildVertebrateAnimalScene(
  systemId: VertebrateSystemId,
  shell: THREE.Group,
  vault: BioMaterialVault,
  isLowEnd: boolean,
  registerOrgan: SandboxRegisterOrganFn
): void {
  const built = buildVertebrateAnatomyExplorer(systemId, vault, isLowEnd);
  shell.add(built.skinGroup);
  built.organGroups.forEach((grp, id) => {
    registerOrgan(id, grp);
  });
}

/**
 * High-detail 12-Layer Comparative Vertebrate Anatomy Explorer builder
 * (Mammal / Bird / Reptile / Amphibian / Teleost Fish) matching Human Anatomy Atlas 3D
 * with PBR tissue materials, hierarchical organ/sub-organ picking, real WebGL X/Y/Z
 * geometry cross-section slicing, explode scopes, live heartbeat/respiration/gill motion,
 * and dynamic GLB/GLTF organ slot override support.
 */
export function buildVertebrateAnatomyExplorer(
  systemId: VertebrateSystemId,
  vault: BioMaterialVault,
  isLowEnd = false
): VertebrateExplorerBuildResult {
  const root = new THREE.Group();
  root.name = `vertebrate_anatomy_explorer_${systemId}`;

  const segHi = isLowEnd ? 20 : 34;
  const segMed = isLowEnd ? 14 : 24;

  const skinGroup = new THREE.Group();
  skinGroup.name = 'layer_integumentary';

  const systemGroups: Record<AnatomySystemKey, THREE.Group> = {
    skeletal: new THREE.Group(),
    muscular: new THREE.Group(),
    circulatory: new THREE.Group(),
    respiratory: new THREE.Group(),
    digestive: new THREE.Group(),
    nervous: new THREE.Group(),
    urinary: new THREE.Group(),
    endocrine: new THREE.Group(),
    lymphatic: new THREE.Group(),
    reproductive: new THREE.Group(),
    sensory: new THREE.Group(),
  };

  Object.entries(systemGroups).forEach(([k, g]) => {
    g.name = `layer_${k}`;
    root.add(g);
  });
  root.add(skinGroup);

  const organGroups = new Map<string, THREE.Group>();
  const subOrganGroups = new Map<string, THREE.Object3D>();
  const interactables: THREE.Object3D[] = [];
  const animCallbacks: Array<(elapsed: number, rate: number) => void> = [];
  const gltfOverrides = new Map<string, { originalChildren: THREE.Object3D[]; gltfGroup: THREE.Group }>();

  // Unique layer materials for smooth per-layer opacity & clipping
  const skinColorMap: Record<VertebrateSystemId, number> = {
    animal_mammal: 0xf4c2b8,
    animal_bird: 0xbae6fd,
    animal_reptile: 0x84cc16,
    animal_amphibian: 0x34d399,
    animal_fish: 0x67e8f9,
  };
  const skinMat = vault.createUniqueMaterial('skin_shell', {
    color: skinColorMap[systemId],
    opacity: 0.16,
    transparent: true,
    side: THREE.DoubleSide,
    roughness:
      systemId === 'animal_amphibian' || systemId === 'animal_fish'
        ? 0.2
        : systemId === 'animal_reptile'
        ? 0.42
        : 0.52,
  });
  const boneMat = vault.createUniqueMaterial('compact_bone', {
    opacity: 0.96,
    transparent: true,
  });
  const cartilageMat = vault.createUniqueMaterial('cartilage', {
    opacity: 0.9,
    transparent: true,
  });
  const muscleMat = vault.createUniqueMaterial('skeletal_muscle', {
    opacity: 0.5,
    transparent: true,
  });

  const cardiacMat = vault.createUniqueMaterial('cardiac_muscle');
  const arteryMat = vault.createUniqueMaterial('arterial_vessel');
  const veinMat = vault.createUniqueMaterial('venous_vessel');
  const lungMat = vault.createUniqueMaterial('lung_parenchyma', {
    opacity: 0.9,
    transparent: true,
  });
  const liverMat = vault.createUniqueMaterial('liver_parenchyma');
  const stomachMat = vault.createUniqueMaterial('gastric_mucosa', { color: 0xe3844f });
  const intestineMat = vault.createUniqueMaterial('gastric_mucosa', { color: 0xd97736 });
  const brainMat = vault.createUniqueMaterial('brain_cortex');
  const nerveMat = vault.createUniqueMaterial('nerve_myelin');
  const kidneyMat = vault.createUniqueMaterial('renal_cortex');
  const endocrineMat = vault.createUniqueMaterial('lipid_membrane', {
    color: 0x34d399,
    roughness: 0.34,
  });
  const lymphMat = vault.createUniqueMaterial('renal_cortex', {
    color: 0x7da878,
    roughness: 0.38,
  });
  const reproMat = vault.createUniqueMaterial('gastric_mucosa', {
    color: 0xd946ef,
    roughness: 0.36,
  });
  const eyeCorneaMat = vault.createUniqueMaterial('lipid_membrane', {
    color: 0x0f172a,
    roughness: 0.1,
  });
  const eyeScleraMat = vault.createUniqueMaterial('compact_bone', {
    color: 0xf8fafc,
    roughness: 0.22,
  });
  const irisMat = vault.createUniqueMaterial('lipid_membrane', {
    color: systemId === 'animal_reptile' || systemId === 'animal_amphibian' ? 0xf59e0b : 0x38bdf8,
    roughness: 0.16,
  });

  // Calibrated dark medical pedestal + teal boundary ring
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.9, 0.06, 56),
    new THREE.MeshStandardMaterial({ color: 0x16202e, roughness: 0.5, metalness: 0.22 })
  );
  pedestal.position.y = -1.36;
  pedestal.receiveShadow = true;
  root.add(pedestal);

  const pedestalRing = new THREE.Mesh(
    new THREE.RingGeometry(1.73, 1.77, 64),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    })
  );
  pedestalRing.rotation.x = -Math.PI / 2;
  pedestalRing.position.y = -1.328;
  root.add(pedestalRing);

  // Subtle translucent cross-section slice guide plane
  const sliceGuideMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sliceGuideMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.0), sliceGuideMat);
  sliceGuideMesh.visible = false;
  root.add(sliceGuideMesh);

  const activeClipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);

  const registerLayeredGroup = (
    id: string,
    label: string,
    sysKey: AnatomySystemKey,
    group: THREE.Group,
    explodeDir: [number, number, number],
    animate?: (t: number, rate: number) => void
  ) => {
    tagOrgan(group, id, label, sysKey);
    group.userData.explodeDir = explodeDir;
    group.userData.curExplodePos = new THREE.Vector3(0, 0, 0);
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = !isLowEnd;
        obj.receiveShadow = true;
      }
    });
    systemGroups[sysKey].add(group);
    organGroups.set(id, group);
    interactables.push(group);
    if (animate) animCallbacks.push(animate);
    return group;
  };

  // Register integumentary skin group cleanly so skin can also be clicked / inspected
  const addSkinGroupAsOrgan = (id: string, label: string) => {
    tagOrgan(skinGroup, id, label, 'skeletal');
    skinGroup.userData.isIntegumentaryLayer = true;
    skinGroup.userData.explodeDir = [0, 0.25, 0];
    skinGroup.userData.curExplodePos = new THREE.Vector3(0, 0, 0);
  };

  // Helper: articulated vertebral column along a 3D curve
  const buildVertebrae = (
    targetGrp: THREE.Group,
    pts: Array<[number, number, number]>,
    count: number,
    rad: number,
    spineHeight: number
  ) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.92, rad, 0.085, 12), boneMat);
      body.position.copy(p);
      body.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
      targetGrp.add(body);

      const spinous = new THREE.Mesh(new THREE.BoxGeometry(0.032, spineHeight, 0.026), boneMat);
      spinous.position.copy(p).add(new THREE.Vector3(0, spineHeight * 0.55, 0));
      spinous.rotation.z = -0.26;
      targetGrp.add(spinous);
    }
  };

  // Helper: multi-part eyeball (sclera + iris + pupil)
  const addEyePair = (targetGrp: THREE.Group, x: number, y: number, z: number, r: number) => {
    for (const side of [-1, 1]) {
      const eyeG = new THREE.Group();
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), eyeScleraMat);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.68, 14, 12), irisMat);
      iris.position.set(-r * 0.32, 0, side * r * 0.36);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.44, 12, 10), eyeCorneaMat);
      pupil.position.set(-r * 0.46, 0, side * r * 0.48);
      eyeG.add(sclera, iris, pupil);
      eyeG.position.set(x, y, side * z);
      targetGrp.add(eyeG);
    }
  };

  // Helper: populate Endocrine, Lymphatic & Reproductive organs so all 12 layers are complete
  const addSecondaryVisceraSystems = (opts: {
    thyroidPos: [number, number, number];
    adrenalX: number;
    adrenalY: number;
    adrenalZ: number;
    spleenPos: [number, number, number];
    thymusPos: [number, number, number];
    gonadX: number;
    gonadY: number;
    gonadZ: number;
    labelPrefix: string;
  }) => {
    const endoG = new THREE.Group();
    const thyroid = new THREE.Mesh(makeSculptedBlob(0.08, 0.08, 0.14, 14, 10), endocrineMat);
    thyroid.position.set(...opts.thyroidPos);
    endoG.add(thyroid);
    for (const side of [-1, 1]) {
      const adr = new THREE.Mesh(makeSculptedBlob(0.065, 0.055, 0.06, 12, 10), endocrineMat);
      adr.position.set(opts.adrenalX, opts.adrenalY, side * opts.adrenalZ);
      endoG.add(adr);
    }
    registerLayeredGroup(
      'animal_endocrine',
      `Tuyến Giáp & Thượng thận (${opts.labelPrefix})`,
      'endocrine',
      endoG,
      [-0.15, 0.45, 0.35]
    );

    const lymphG = new THREE.Group();
    const spleen = new THREE.Mesh(makeSculptedBlob(0.18, 0.09, 0.11, 14, 12), lymphMat);
    spleen.position.set(...opts.spleenPos);
    const thymus = new THREE.Mesh(makeSculptedBlob(0.11, 0.08, 0.11, 12, 10), lymphMat);
    thymus.position.set(...opts.thymusPos);
    lymphG.add(spleen, thymus);
    registerLayeredGroup(
      'animal_lymphatic',
      `Lá lách & Tuyến ức Miễn dịch (${opts.labelPrefix})`,
      'lymphatic',
      lymphG,
      [0.35, -0.1, -0.45]
    );

    const reproG = new THREE.Group();
    for (const side of [-1, 1]) {
      const gonad = new THREE.Mesh(makeSculptedBlob(0.11, 0.075, 0.075, 12, 10), reproMat);
      gonad.position.set(opts.gonadX, opts.gonadY, side * opts.gonadZ);
      const duct = new THREE.Mesh(
        makeTube(
          [
            [opts.gonadX, opts.gonadY, side * opts.gonadZ],
            [opts.gonadX + 0.3, opts.gonadY - 0.08, side * (opts.gonadZ * 0.4)],
            [opts.gonadX + 0.5, opts.gonadY - 0.12, 0],
          ],
          0.022,
          10,
          8
        ),
        reproMat
      );
      reproG.add(gonad, duct);
    }
    registerLayeredGroup(
      'animal_reproductive',
      `Tuyến Sinh dục & Ống dẫn (${opts.labelPrefix})`,
      'reproductive',
      reproG,
      [0.65, -0.35, 0]
    );
  };

  // =========================================================================
  // 1. MAMMAL (RABBIT — 4-Chamber Heart Left Arch, Diaphragm, Skeleton, Cecum)
  // =========================================================================
  if (systemId === 'animal_mammal') {
    const torsoShell = new THREE.Mesh(
      makeSculptedBlob(1.68, 0.82, 0.68, segHi, 18, (v) => {
        if (v.x < -0.85) v.y += 0.24 * (-v.x - 0.85);
        if (v.x > 0.65) v.y -= 0.06 * (v.x - 0.65);
      }),
      skinMat
    );
    const headShell = new THREE.Mesh(
      makeSculptedBlob(0.56, 0.39, 0.35, segMed, 16, (v) => {
        if (v.x < -0.1) {
          const t = Math.min(1, (-v.x - 0.1) / 0.46);
          v.y *= 1 - t * 0.42;
          v.z *= 1 - t * 0.45;
        }
      }),
      skinMat
    );
    headShell.position.set(-1.38, 0.5, 0);
    const tailShell = new THREE.Mesh(makeSculptedBlob(0.2, 0.2, 0.18, 14, 12), skinMat);
    tailShell.position.set(1.66, -0.02, 0);
    skinGroup.add(torsoShell, headShell, tailShell);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        makeSculptedBlob(0.11, 0.54, 0.048, 16, 12, (v) => {
          if (v.z > 0) v.z *= 0.38;
          v.x -= v.y * 0.22;
        }),
        skinMat
      );
      ear.position.set(-0.98, 1.06, side * 0.14);
      ear.rotation.z = -0.35;
      const hindLegSkin = new THREE.Mesh(makeSculptedBlob(0.46, 0.34, 0.22, 16, 12), skinMat);
      hindLegSkin.position.set(0.95, -0.58, side * 0.44);
      const foreLegSkin = new THREE.Mesh(makeSculptedBlob(0.22, 0.42, 0.16, 14, 10), skinMat);
      foreLegSkin.position.set(-0.82, -0.56, side * 0.34);
      skinGroup.add(ear, hindLegSkin, foreLegSkin);
    }
    addSkinGroupAsOrgan('animal_skin', 'Bộ lông & Da Thú (Thỏ)');

    // SKELETAL SYSTEM
    const skelG = new THREE.Group();
    const skull = new THREE.Mesh(
      makeSculptedBlob(0.5, 0.33, 0.29, segHi, 16, (v) => {
        if (v.x < -0.08) {
          const t = Math.min(1, (-v.x - 0.08) / 0.42);
          v.y *= 1 - t * 0.48;
          v.z *= 1 - t * 0.52;
        }
      }),
      boneMat
    );
    skull.position.set(-1.35, 0.49, 0);
    const mandible = new THREE.Mesh(
      makeTube(
        [
          [-1.12, 0.3, 0.12],
          [-1.48, 0.26, 0.06],
          [-1.72, 0.3, 0],
          [-1.48, 0.26, -0.06],
          [-1.12, 0.3, -0.12],
        ],
        0.042,
        16,
        8
      ),
      boneMat
    );
    skelG.add(skull, mandible);

    buildVertebrae(
      skelG,
      [
        [-1.08, 0.46, 0],
        [-0.55, 0.42, 0],
        [0.15, 0.52, 0],
        [0.85, 0.46, 0],
        [1.48, 0.12, 0],
      ],
      19,
      0.055,
      0.09
    );

    for (let i = 0; i < 9; i++) {
      const rx = -0.78 + i * 0.12;
      const archR = 0.32 + Math.sin((i / 8) * Math.PI) * 0.15;
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(
          makeTube(
            [
              [rx, 0.44, side * 0.05],
              [rx + 0.02, 0.22, side * archR],
              [rx + 0.04, -0.18, side * (archR * 0.72)],
              [rx + 0.05, -0.44, side * 0.05],
            ],
            0.022,
            14,
            8
          ),
          boneMat
        );
        skelG.add(rib);
      }
    }
    const sternum = new THREE.Mesh(makeTube([[-0.76, -0.42, 0], [0.22, -0.44, 0]], 0.036, 12, 8), cartilageMat);
    skelG.add(sternum);

    for (const side of [-1, 1]) {
      const scapula = new THREE.Mesh(makeSculptedBlob(0.18, 0.28, 0.03, 14, 10), boneMat);
      scapula.position.set(-0.74, 0.18, side * 0.34);
      scapula.rotation.z = -0.35;
      const foreLimb = new THREE.Mesh(
        makeTube(
          [
            [-0.78, 0.04, side * 0.34],
            [-0.64, -0.42, side * 0.34],
            [-0.86, -0.88, side * 0.33],
            [-1.02, -0.94, side * 0.33],
          ],
          0.044,
          16,
          8
        ),
        boneMat
      );
      const pelvis = new THREE.Mesh(makeSculptedBlob(0.32, 0.15, 0.12, 14, 10), boneMat);
      pelvis.position.set(1.06, 0.16, side * 0.24);
      pelvis.rotation.z = -0.42;
      const hindLimb = new THREE.Mesh(
        makeTube(
          [
            [1.04, 0.12, side * 0.34],
            [0.74, -0.46, side * 0.42],
            [1.18, -0.88, side * 0.42],
            [0.62, -0.96, side * 0.4],
          ],
          0.052,
          18,
          8
        ),
        boneMat
      );
      skelG.add(scapula, foreLimb, pelvis, hindLimb);
    }
    registerLayeredGroup('animal_skeleton', 'Bộ xương Thỏ (Sọ · Lồng ngực · Chi)', 'skeletal', skelG, [0, 0, -0.55]);

    // MUSCULAR SYSTEM
    const muscG = new THREE.Group();
    const dorsalMuscle = new THREE.Mesh(makeSculptedBlob(1.05, 0.38, 0.48, segMed, 14), muscleMat);
    dorsalMuscle.position.set(0.12, 0.28, 0);
    muscG.add(dorsalMuscle);
    for (const side of [-1, 1]) {
      const pec = new THREE.Mesh(makeSculptedBlob(0.45, 0.28, 0.24, 16, 12), muscleMat);
      pec.position.set(-0.56, -0.22, side * 0.28);
      const thigh = new THREE.Mesh(makeSculptedBlob(0.46, 0.36, 0.24, 16, 12), muscleMat);
      thigh.position.set(0.92, -0.25, side * 0.42);
      thigh.rotation.z = 0.28;
      muscG.add(pec, thigh);
    }
    registerLayeredGroup('animal_muscles', 'Hệ Cơ Vân Thỏ', 'muscular', muscG, [0, 0, 0.55]);

    // NERVOUS & SENSORY
    const neuroG = new THREE.Group();
    const cerebrum = new THREE.Mesh(makeSculptedBlob(0.24, 0.18, 0.2, 20, 14), brainMat);
    cerebrum.position.set(-1.2, 0.57, 0);
    const cerebellum = new THREE.Mesh(makeSculptedBlob(0.12, 0.11, 0.14, 16, 12), brainMat);
    cerebellum.position.set(-0.98, 0.52, 0);
    const spinalCord = new THREE.Mesh(
      makeTube(
        [
          [-0.95, 0.48, 0],
          [-0.2, 0.46, 0],
          [0.65, 0.5, 0],
          [1.38, 0.18, 0],
        ],
        0.03,
        24,
        8
      ),
      nerveMat
    );
    neuroG.add(cerebrum, cerebellum, spinalCord);
    registerLayeredGroup('animal_brain_nervous', 'Não bộ & Tủy sống Thỏ', 'nervous', neuroG, [-0.35, 0.6, 0]);

    const sensG = new THREE.Group();
    addEyePair(sensG, -1.42, 0.56, 0.22, 0.085);
    registerLayeredGroup('animal_sensory', 'Mắt & Thính giác Thỏ', 'sensory', sensG, [-0.55, 0.35, 0.3]);

    // CIRCULATORY: 4-Chamber Heart + Left Aortic Arch + Vena Cava
    const mhG = new THREE.Group();
    const mhVent = new THREE.Mesh(
      makeSculptedBlob(0.28, 0.34, 0.24, segHi, 16, (v) => {
        if (v.y < 0) {
          const t = Math.abs(v.y) / 0.34;
          v.x *= 1 - t * 0.42;
          v.z *= 1 - t * 0.32;
        }
      }),
      cardiacMat
    );
    mhVent.position.set(-0.46, -0.18, 0.1);
    mhVent.rotation.z = 0.25;
    const mhRA = new THREE.Mesh(makeSculptedBlob(0.12, 0.11, 0.11, 14, 12), veinMat);
    mhRA.position.set(-0.56, 0.06, 0);
    const mhLA = new THREE.Mesh(makeSculptedBlob(0.12, 0.11, 0.11, 14, 12), arteryMat);
    mhLA.position.set(-0.34, 0.08, 0.16);
    const mhAorta = new THREE.Mesh(
      makeTube(
        [
          [-0.45, 0.02, 0.1],
          [-0.54, 0.28, 0.12],
          [-0.25, 0.34, 0.04],
          [0.9, 0.28, -0.02],
        ],
        0.048,
        24,
        10
      ),
      arteryMat
    );
    const mhCava = new THREE.Mesh(
      makeTube(
        [
          [0.95, 0.14, -0.12],
          [-0.25, 0.12, -0.12],
          [-0.56, 0.04, -0.02],
        ],
        0.042,
        18,
        8
      ),
      veinMat
    );
    mhG.add(mhVent, mhRA, mhLA, mhAorta, mhCava);
    registerLayeredGroup('mammal_heart', 'Tim 4 Ngăn Hoàn Chỉnh (Thú)', 'circulatory', mhG, [-0.2, -0.35, 0.65], (t, bpm) => {
      const b = Math.pow(Math.max(0, Math.sin((t * bpm * Math.PI) / 60)), 6);
      mhVent.scale.setScalar(1 - b * 0.085);
    });

    // RESPIRATORY: Trachea + Lungs + Diaphragm
    const mlG = new THREE.Group();
    const mTrachea = new THREE.Mesh(
      makeTube(
        [
          [-1.08, 0.44, 0],
          [-0.65, 0.32, 0],
          [-0.36, 0.24, 0],
        ],
        0.052,
        16,
        10
      ),
      cartilageMat
    );
    mlG.add(mTrachea);
    for (const side of [-1, 1]) {
      const lung = new THREE.Mesh(
        makeSculptedBlob(0.45, 0.28, 0.22, segHi, 16, (v) => {
          if (v.x < -0.1) v.y *= 0.72;
        }),
        lungMat
      );
      lung.position.set(-0.24, 0.16, side * 0.24);
      mlG.add(lung);
    }
    const diaphragm = new THREE.Mesh(
      makeSculptedBlob(0.11, 0.45, 0.42, 20, 14, (v) => {
        if (v.x > 0) v.x *= 0.25;
      }),
      vault.createUniqueMaterial('skeletal_muscle', { color: 0xbe2b37 })
    );
    diaphragm.position.set(0.24, 0.02, 0);
    mlG.add(diaphragm);
    registerLayeredGroup('mammal_lungs_diaphragm', 'Phổi Phế Nang & Cơ Hoành', 'respiratory', mlG, [0, 0.42, 0.3], (t, r) => {
      const inh = 1 + 0.05 * Math.sin(t * (r / 20));
      mlG.scale.set(1, inh, inh);
    });

    // DIGESTIVE: Liver + Stomach + Large Spiral Cecum
    const cecG = new THREE.Group();
    const liver = new THREE.Mesh(makeSculptedBlob(0.28, 0.34, 0.3, 18, 14), liverMat);
    liver.position.set(0.36, 0.14, -0.08);
    const stomach = new THREE.Mesh(makeSculptedBlob(0.26, 0.22, 0.2, 18, 14), stomachMat);
    stomach.position.set(0.5, 0.15, 0.12);
    const cecumTube = new THREE.Mesh(
      makeTube(
        [
          [0.54, 0.06, 0.12],
          [0.92, 0.1, 0.24],
          [1.3, -0.05, 0.08],
          [1.12, -0.28, -0.2],
          [0.64, -0.32, -0.16],
          [0.46, -0.16, 0.04],
        ],
        0.155,
        36,
        14,
        (t) => 0.72 + Math.sin(t * Math.PI * 10) * 0.16
      ),
      intestineMat
    );
    cecG.add(liver, stomach, cecumTube);
    registerLayeredGroup('mammal_cecum', 'Gan, Dạ dày & Manh tràng Thú', 'digestive', cecG, [0.55, -0.25, 0.35]);

    // URINARY: Kidneys
    const urG = new THREE.Group();
    for (const side of [-1, 1]) {
      const k = new THREE.Mesh(makeSculptedBlob(0.16, 0.1, 0.1, 14, 12), kidneyMat);
      k.position.set(0.75 + (side > 0 ? 0.06 : 0), 0.28, side * 0.22);
      urG.add(k);
    }
    registerLayeredGroup('animal_kidneys', 'Đôi Thận & Tiết niệu', 'urinary', urG, [0.4, 0.1, -0.45]);

    addSecondaryVisceraSystems({
      thyroidPos: [-0.88, 0.38, 0],
      adrenalX: 0.72,
      adrenalY: 0.36,
      adrenalZ: 0.22,
      spleenPos: [0.64, 0.12, 0.28],
      thymusPos: [-0.62, 0.12, 0.04],
      gonadX: 0.96,
      gonadY: -0.05,
      gonadZ: 0.16,
      labelPrefix: 'Thú',
    });
  }

  // =========================================================================
  // 2. BIRD (PIGEON — 9 Air Sacs, Parabronchi Lungs, High-BPM Heart, Keel, Wings)
  // =========================================================================
  else if (systemId === 'animal_bird') {
    const bodyShell = new THREE.Mesh(
      makeSculptedBlob(1.56, 0.88, 0.72, segHi, 18, (v) => {
        if (v.x < -0.85) v.y += 0.36;
        if (v.x > 0.78) {
          v.y *= 0.46;
          v.z *= 0.46;
        }
      }),
      skinMat
    );
    const headShell = new THREE.Mesh(makeSculptedBlob(0.38, 0.34, 0.28, segMed, 14), skinMat);
    headShell.position.set(-1.35, 0.85, 0);
    const beakShell = new THREE.Mesh(
      makeTube(
        [
          [-1.58, 0.84, 0],
          [-1.92, 0.8, 0],
        ],
        0.09,
        12,
        10,
        (t) => Math.max(0.12, 1 - t * 0.88)
      ),
      cartilageMat
    );
    const tailFan = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [0, -0.14],
          [0.92, -0.36],
          [0.98, 0.36],
          [0, 0.14],
        ],
        0.036
      ),
      skinMat
    );
    tailFan.rotation.x = Math.PI / 2;
    tailFan.position.set(1.68, 0.1, 0);
    skinGroup.add(bodyShell, headShell, beakShell, tailFan);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        makeFinShapeGeometry(
          [
            [-0.45, 0],
            [0.2, 0.18],
            [1.1, 0.88],
            [0.85, 0.05],
          ],
          0.03
        ),
        skinMat
      );
      wing.rotation.x = side * (Math.PI / 2 - 0.18);
      wing.position.set(0.05, 0.34, side * 0.65);
      skinGroup.add(wing);
    }
    addSkinGroupAsOrgan('animal_skin', 'Bộ lông Vũ & Da Chim (Bồ câu)');

    // SKELETAL
    const keelG = new THREE.Group();
    const birdSkull = new THREE.Mesh(makeSculptedBlob(0.32, 0.26, 0.22, segMed, 14), boneMat);
    birdSkull.position.set(-1.34, 0.85, 0);
    const bonyBeak = new THREE.Mesh(
      makeTube(
        [
          [-1.55, 0.84, 0],
          [-1.88, 0.8, 0],
        ],
        0.075,
        12,
        8,
        (t) => Math.max(0.1, 1 - t * 0.9)
      ),
      boneMat
    );
    keelG.add(birdSkull, bonyBeak);

    buildVertebrae(
      keelG,
      [
        [-1.18, 0.78, 0],
        [-0.95, 0.56, 0],
        [-0.42, 0.54, 0],
        [0.45, 0.48, 0],
        [1.35, 0.14, 0],
      ],
      18,
      0.048,
      0.075
    );

    const keelBlade = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [-0.72, 0.18],
          [0.65, 0.14],
          [0.45, -0.18],
          [-0.45, -0.34],
          [-0.78, -0.14],
        ],
        0.085
      ),
      boneMat
    );
    keelBlade.position.set(-0.1, -0.62, 0);
    keelG.add(keelBlade);

    for (const side of [-1, 1]) {
      const coracoid = new THREE.Mesh(
        makeTube(
          [
            [-0.68, -0.44, side * 0.08],
            [-0.78, -0.14, side * 0.26],
          ],
          0.042,
          10,
          8
        ),
        boneMat
      );
      const wingBone = new THREE.Mesh(
        makeTube(
          [
            [-0.42, 0.26, side * 0.34],
            [-0.08, 0.35, side * 0.88],
            [0.65, 0.38, side * 1.15],
          ],
          0.036,
          16,
          8
        ),
        boneMat
      );
      const legBone = new THREE.Mesh(
        makeTube(
          [
            [0.35, 0.1, side * 0.25],
            [0.2, -0.58, side * 0.28],
            [0.38, -1.1, side * 0.26],
            [0.14, -1.16, side * 0.26],
          ],
          0.034,
          14,
          8
        ),
        boneMat
      );
      keelG.add(coracoid, wingBone, legBone);
    }
    registerLayeredGroup('bird_keel', 'Bộ xương & Xương Ức Lưỡi Hái (Keel)', 'skeletal', keelG, [0, -0.45, -0.45]);

    // MUSCULAR
    const bMuscG = new THREE.Group();
    for (const side of [-1, 1]) {
      const pecMajor = new THREE.Mesh(makeSculptedBlob(0.76, 0.38, 0.28, segMed, 14), muscleMat);
      pecMajor.position.set(-0.16, -0.42, side * 0.24);
      const wingMusc = new THREE.Mesh(makeSculptedBlob(0.32, 0.14, 0.42, 14, 12), muscleMat);
      wingMusc.position.set(-0.2, 0.28, side * 0.62);
      bMuscG.add(pecMajor, wingMusc);
    }
    registerLayeredGroup('animal_muscles', 'Cơ Ngực Kéo Cánh Bay (Chim)', 'muscular', bMuscG, [0, -0.25, 0.55]);

    // NERVOUS & SENSORY
    const bNeuroG = new THREE.Group();
    const bBrain = new THREE.Mesh(makeSculptedBlob(0.2, 0.16, 0.17, 18, 14), brainMat);
    bBrain.position.set(-1.3, 0.88, 0);
    const bSpinal = new THREE.Mesh(
      makeTube(
        [
          [-1.15, 0.82, 0],
          [-0.85, 0.58, 0],
          [0.1, 0.52, 0],
          [1.15, 0.24, 0],
        ],
        0.028,
        20,
        8
      ),
      nerveMat
    );
    bNeuroG.add(bBrain, bSpinal);
    registerLayeredGroup('animal_brain_nervous', 'Não bộ & Tiểu não Thăng bằng Bay', 'nervous', bNeuroG, [-0.3, 0.6, 0]);

    const bSensG = new THREE.Group();
    addEyePair(bSensG, -1.42, 0.9, 0.16, 0.088);
    registerLayeredGroup('animal_sensory', 'Thị giác Sắc nét Chim', 'sensory', bSensG, [-0.5, 0.4, 0.25]);

    // RESPIRATORY: Parabronchial Lungs + 9 Air Sacs
    const bLungG = new THREE.Group();
    const bTrachea = new THREE.Mesh(
      makeTube(
        [
          [-1.12, 0.75, 0],
          [-0.72, 0.56, 0],
          [-0.36, 0.42, 0],
        ],
        0.062,
        16,
        10
      ),
      cartilageMat
    );
    bLungG.add(bTrachea);
    for (const side of [-1, 1]) {
      const pLung = new THREE.Mesh(
        makeSculptedBlob(0.38, 0.17, 0.18, segHi, 14, (v) => {
          v.y -= Math.abs(Math.sin(v.x * 16)) * 0.018;
        }),
        lungMat
      );
      pLung.position.set(-0.15, 0.44, side * 0.24);
      bLungG.add(pLung);
    }
    registerLayeredGroup('bird_lungs', 'Phổi Ống Khí Cố Định (Parabronchi)', 'respiratory', bLungG, [0, 0.55, -0.35]);

    const sacG = new THREE.Group();
    const sacMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0x38bdf8,
      opacity: 0.56,
      transparent: true,
      roughness: 0.18,
    });
    const sacSpecs: Array<[number, number, number, number, number, number]> = [
      [-0.78, 0.22, 0, 0.2, 0.16, 0.16],
      [-0.58, 0.14, 0.34, 0.18, 0.15, 0.15],
      [-0.58, 0.14, -0.34, 0.18, 0.15, 0.15],
      [0.06, 0.12, 0.32, 0.22, 0.17, 0.17],
      [0.06, 0.12, -0.32, 0.22, 0.17, 0.17],
      [0.48, 0.1, 0.35, 0.26, 0.2, 0.2],
      [0.48, 0.1, -0.35, 0.26, 0.2, 0.2],
      [0.98, 0.06, 0.28, 0.34, 0.24, 0.22],
      [0.98, 0.06, -0.28, 0.34, 0.24, 0.22],
    ];
    const sacMeshes: THREE.Mesh[] = [];
    sacSpecs.forEach(([x, y, z, rx, ry, rz]) => {
      const m = new THREE.Mesh(makeSculptedBlob(rx, ry, rz, 18, 12), sacMat);
      m.position.set(x, y, z);
      sacG.add(m);
      sacMeshes.push(m);
    });
    registerLayeredGroup('bird_air_sacs', 'Hệ 9 Túi Khí Bễ Thổi 1 Chiều', 'respiratory', sacG, [0.55, 0.18, 0.4], (t, rate) => {
      const phase = Math.sin(t * (rate / 12));
      sacMeshes.forEach((m, idx) => {
        const isPost = idx >= 5;
        m.scale.setScalar(1 + 0.14 * (isPost ? phase : -phase));
      });
    });

    // CIRCULATORY
    const bhG = new THREE.Group();
    const bHeartVent = new THREE.Mesh(
      makeSculptedBlob(0.28, 0.36, 0.25, segHi, 16, (v) => {
        if (v.y < 0) v.x *= 0.65 + (v.y + 0.36) * 0.9;
      }),
      cardiacMat
    );
    bHeartVent.position.set(-0.55, -0.14, 0);
    const bAorta = new THREE.Mesh(
      makeTube(
        [
          [-0.54, 0.08, 0],
          [-0.64, 0.32, -0.14],
          [-0.36, 0.36, -0.18],
          [0.6, 0.32, -0.05],
        ],
        0.052,
        20,
        8
      ),
      arteryMat
    );
    bhG.add(bHeartVent, bAorta);
    registerLayeredGroup('bird_heart', 'Tim 4 Ngăn Nhịp Cao & Cung Chủ Phải', 'circulatory', bhG, [-0.5, -0.25, 0.55], (t, r) => {
      const b = Math.pow(Math.max(0, Math.sin(t * (r / 8))), 4);
      bHeartVent.scale.setScalar(1 - b * 0.085);
    });

    // DIGESTIVE & URINARY
    const bDigG = new THREE.Group();
    const crop = new THREE.Mesh(makeSculptedBlob(0.18, 0.18, 0.16, 16, 12), stomachMat);
    crop.position.set(-0.88, 0.2, 0.04);
    const bLiver = new THREE.Mesh(makeSculptedBlob(0.26, 0.24, 0.24, 16, 12), liverMat);
    bLiver.position.set(0.18, 0.02, -0.06);
    const gizzard = new THREE.Mesh(makeSculptedBlob(0.24, 0.22, 0.2, 18, 14), vault.createUniqueMaterial('skeletal_muscle', { color: 0xb91c1c }));
    gizzard.position.set(0.38, -0.1, 0.08);
    const bIntestine = new THREE.Mesh(
      makeTube(
        [
          [0.45, -0.18, 0.08],
          [0.75, -0.22, -0.12],
          [1.05, -0.1, 0.12],
          [1.3, 0.02, 0],
        ],
        0.075,
        20,
        8
      ),
      intestineMat
    );
    bDigG.add(crop, bLiver, gizzard, bIntestine);
    registerLayeredGroup('animal_digestive', 'Diều, Mề Cơ & Ống Tiêu hóa Chim', 'digestive', bDigG, [0.35, -0.35, 0.35]);

    const bUrG = new THREE.Group();
    for (const side of [-1, 1]) {
      const k = new THREE.Mesh(makeSculptedBlob(0.24, 0.08, 0.09, 14, 10), kidneyMat);
      k.position.set(0.75, 0.28, side * 0.16);
      bUrG.add(k);
    }
    registerLayeredGroup('animal_kidneys', 'Thận 3 Thùy (Không bóng đái)', 'urinary', bUrG, [0.4, 0.2, -0.45]);

    addSecondaryVisceraSystems({
      thyroidPos: [-0.96, 0.52, 0],
      adrenalX: 0.65,
      adrenalY: 0.34,
      adrenalZ: 0.16,
      spleenPos: [0.42, 0.12, -0.18],
      thymusPos: [-0.82, 0.44, 0.12],
      gonadX: 0.85,
      gonadY: 0.05,
      gonadZ: 0.15,
      labelPrefix: 'Chim',
    });
  }

  // =========================================================================
  // 3. REPTILE (LIZARD — Keratin Scales, 3-Chamber Heart + Partial Septum, Septate Lungs)
  // =========================================================================
  else if (systemId === 'animal_reptile') {
    const repTorso = new THREE.Mesh(
      makeSculptedBlob(1.45, 0.46, 0.62, segHi, 16, (v) => {
        if (v.x < -0.6) v.y += 0.12 * (-v.x - 0.6);
        if (v.y < 0) v.y *= 0.68;
      }),
      skinMat
    );
    const repHead = new THREE.Mesh(
      makeSculptedBlob(0.46, 0.25, 0.28, segMed, 14, (v) => {
        if (v.x < -0.05) {
          const t = Math.min(1, (-v.x - 0.05) / 0.4);
          v.y *= 1 - t * 0.45;
          v.z *= 1 - t * 0.5;
        }
      }),
      skinMat
    );
    repHead.position.set(-1.38, 0.22, 0);
    const repTail = new THREE.Mesh(
      makeTube(
        [
          [1.25, 0.02, 0],
          [1.88, -0.05, 0.12],
          [2.45, -0.1, -0.06],
        ],
        0.16,
        24,
        12,
        (t) => Math.max(0.14, 1 - t * 0.86)
      ),
      skinMat
    );
    skinGroup.add(repTorso, repHead, repTail);
    for (const side of [-1, 1]) {
      const fLeg = new THREE.Mesh(makeSculptedBlob(0.18, 0.34, 0.14, 12, 10), skinMat);
      fLeg.position.set(-0.78, -0.22, side * 0.54);
      fLeg.rotation.x = side * 0.45;
      const hLeg = new THREE.Mesh(makeSculptedBlob(0.22, 0.38, 0.16, 12, 10), skinMat);
      hLeg.position.set(0.84, -0.22, side * 0.6);
      hLeg.rotation.x = side * 0.45;
      skinGroup.add(fLeg, hLeg);
    }
    addSkinGroupAsOrgan('reptile_scales_ribs', 'Lớp Da Vảy Sừng Bò Sát (Thằn lằn)');

    // SKELETAL (Skull + Long Spine + Full Closed Thoracic Ribcage + Sprawling Limbs)
    const rSkelG = new THREE.Group();
    const rSkull = new THREE.Mesh(
      makeSculptedBlob(0.42, 0.21, 0.24, segMed, 12, (v) => {
        if (v.x < -0.05) {
          const t = (-v.x - 0.05) / 0.37;
          v.y *= 1 - t * 0.46;
          v.z *= 1 - t * 0.5;
        }
      }),
      boneMat
    );
    rSkull.position.set(-1.36, 0.22, 0);
    rSkelG.add(rSkull);
    buildVertebrae(
      rSkelG,
      [
        [-1.08, 0.22, 0],
        [-0.35, 0.24, 0],
        [0.45, 0.2, 0],
        [1.25, 0.06, 0],
        [2.25, -0.08, -0.04],
      ],
      24,
      0.044,
      0.07
    );
    for (let i = 0; i < 10; i++) {
      const rx = -0.78 + i * 0.14;
      const arch = 0.36 * (1 - Math.abs(i - 4.5) / 9);
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(
          makeTube(
            [
              [rx, 0.22, side * 0.04],
              [rx + 0.02, 0.05, side * arch],
              [rx + 0.04, -0.26, side * 0.06],
            ],
            0.018,
            10,
            6
          ),
          boneMat
        );
        rSkelG.add(rib);
      }
    }
    for (const side of [-1, 1]) {
      const fore = new THREE.Mesh(
        makeTube(
          [
            [-0.78, 0.06, side * 0.26],
            [-0.78, -0.05, side * 0.56],
            [-0.86, -0.45, side * 0.62],
          ],
          0.036,
          12,
          8
        ),
        boneMat
      );
      const hind = new THREE.Mesh(
        makeTube(
          [
            [0.84, 0.06, side * 0.26],
            [0.84, -0.06, side * 0.62],
            [0.92, -0.46, side * 0.68],
          ],
          0.042,
          12,
          8
        ),
        boneMat
      );
      rSkelG.add(fore, hind);
    }
    registerLayeredGroup('animal_skeleton', 'Bộ xương Bò sát (Lồng ngực xương sườn kín)', 'skeletal', rSkelG, [0, 0, -0.5]);

    const rMuscG = new THREE.Group();
    const rTrunkM = new THREE.Mesh(makeSculptedBlob(1.05, 0.26, 0.44, segMed, 12), muscleMat);
    rTrunkM.position.set(0.05, 0.04, 0);
    rMuscG.add(rTrunkM);
    for (const side of [-1, 1]) {
      const thigh = new THREE.Mesh(makeSculptedBlob(0.2, 0.28, 0.16, 12, 10), muscleMat);
      thigh.position.set(0.84, -0.2, side * 0.56);
      rMuscG.add(thigh);
    }
    registerLayeredGroup('animal_muscles', 'Cơ Liên sườn & Chi bò ngang', 'muscular', rMuscG, [0, 0, 0.5]);

    const rNeuroG = new THREE.Group();
    const rBrain = new THREE.Mesh(makeSculptedBlob(0.22, 0.12, 0.14, 14, 10), brainMat);
    rBrain.position.set(-1.26, 0.25, 0);
    const rSpinal = new THREE.Mesh(makeTube([[-1.12, 0.23, 0], [1.45, 0.05, 0]], 0.025, 16, 8), nerveMat);
    rNeuroG.add(rBrain, rSpinal);
    registerLayeredGroup('animal_brain_nervous', 'Não & Tủy sống Bò sát', 'nervous', rNeuroG, [-0.3, 0.55, 0]);

    const rSensG = new THREE.Group();
    addEyePair(rSensG, -1.36, 0.28, 0.2, 0.075);
    registerLayeredGroup('animal_sensory', 'Mắt có Mí & Cơ quan Jacobson', 'sensory', rSensG, [-0.5, 0.3, 0.3]);

    // CIRCULATORY: 3-Chamber Heart with Partial Ventricular Septum
    const rhG = new THREE.Group();
    const partialMat = vault.createUniqueMaterial('cardiac_muscle', { color: 0xc026d3 });
    const rVent = new THREE.Mesh(makeSculptedBlob(0.26, 0.24, 0.22, segHi, 14), partialMat);
    rVent.position.set(-0.52, -0.1, 0.04);
    const septumGuide = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.03), arteryMat);
    septumGuide.position.set(-0.52, -0.14, 0.04);
    const rAtrL = new THREE.Mesh(makeSculptedBlob(0.13, 0.12, 0.12, 12, 10), arteryMat);
    rAtrL.position.set(-0.62, 0.08, 0.14);
    const rAtrR = new THREE.Mesh(makeSculptedBlob(0.13, 0.12, 0.12, 12, 10), veinMat);
    rAtrR.position.set(-0.62, 0.08, -0.06);
    const rAorta = new THREE.Mesh(makeTube([[-0.5, 0.02, 0.04], [-0.42, 0.18, 0.14], [0.6, 0.16, 0]], 0.04, 16, 8), arteryMat);
    rhG.add(rVent, septumGuide, rAtrL, rAtrR, rAorta);
    registerLayeredGroup('reptile_heart_3_5', 'Tim 3 Ngăn Có Vách Ngăn Hụt (Bò sát)', 'circulatory', rhG, [-0.3, -0.35, 0.5], (t, bpm) => {
      const b = Math.pow(Math.max(0, Math.sin(t * (bpm / 14))), 5);
      rVent.scale.setScalar(1 - b * 0.085);
    });

    // RESPIRATORY: Septate Spongy Lungs (solely pulmonary, no skin breathing)
    const rlG = new THREE.Group();
    const rTrachea = new THREE.Mesh(makeTube([[-1.12, 0.18, 0], [-0.46, 0.12, 0]], 0.042, 14, 8), cartilageMat);
    rlG.add(rTrachea);
    for (const side of [-1, 1]) {
      const sLung = new THREE.Mesh(
        makeSculptedBlob(0.46, 0.2, 0.18, segHi, 14, (v, n) => {
          v.addScaledVector(n, Math.sin(v.x * 22) * Math.cos(v.y * 22) * 0.015);
        }),
        lungMat
      );
      sLung.position.set(-0.14, 0.08, side * 0.24);
      rlG.add(sLung);
    }
    registerLayeredGroup('reptile_lungs', 'Phổi Nhiều Vách Ngăn (Hô hấp hoàn toàn qua phổi)', 'respiratory', rlG, [0, 0.45, 0.3], (t, r) => {
      rlG.scale.setScalar(1 + 0.055 * Math.sin(t * (r / 18)));
    });

    const rDigG = new THREE.Group();
    const rLiver = new THREE.Mesh(makeSculptedBlob(0.28, 0.16, 0.2, 14, 10), liverMat);
    rLiver.position.set(0.18, -0.02, -0.08);
    const rStom = new THREE.Mesh(makeSculptedBlob(0.3, 0.14, 0.14, 14, 10), stomachMat);
    rStom.position.set(0.45, -0.04, 0.12);
    const rGut = new THREE.Mesh(makeTube([[0.52, -0.06, 0.1], [0.85, -0.1, -0.08], [1.14, -0.06, 0]], 0.065, 16, 8), intestineMat);
    rDigG.add(rLiver, rStom, rGut);
    registerLayeredGroup('animal_digestive', 'Gan, Dạ dày & Ruột Bò sát', 'digestive', rDigG, [0.35, -0.3, 0.35]);

    const rUrG = new THREE.Group();
    for (const side of [-1, 1]) {
      const k = new THREE.Mesh(makeSculptedBlob(0.22, 0.075, 0.075, 12, 10), kidneyMat);
      k.position.set(0.78, 0.14, side * 0.16);
      rUrG.add(k);
    }
    registerLayeredGroup('animal_kidneys', 'Thận Hậu Bài Tiết Axit Uric Tiết Kiệm Nước', 'urinary', rUrG, [0.35, 0.15, -0.4]);

    addSecondaryVisceraSystems({
      thyroidPos: [-0.88, 0.15, 0],
      adrenalX: 0.72,
      adrenalY: 0.18,
      adrenalZ: 0.16,
      spleenPos: [0.48, 0.05, -0.18],
      thymusPos: [-0.72, 0.12, 0.08],
      gonadX: 0.9,
      gonadY: -0.02,
      gonadZ: 0.15,
      labelPrefix: 'Bò sát',
    });
  }

  // =========================================================================
  // 4. AMPHIBIAN (FROG — Cutaneous Capillaries, 3-Chamber Heart, Urostyle)
  // =========================================================================
  else if (systemId === 'animal_amphibian') {
    const frogTorso = new THREE.Mesh(
      makeSculptedBlob(1.42, 0.68, 0.92, segHi, 16, (v) => {
        if (v.x < -0.5) v.y *= 0.82;
        if (v.y < 0) v.y *= 0.58;
      }),
      skinMat
    );
    skinGroup.add(frogTorso);
    for (const side of [-1, 1]) {
      const hindSkin = new THREE.Mesh(makeSculptedBlob(0.54, 0.24, 0.27, 16, 12), skinMat);
      hindSkin.position.set(0.82, -0.2, side * 0.74);
      hindSkin.rotation.y = side * 0.35;
      const foreSkin = new THREE.Mesh(makeSculptedBlob(0.22, 0.28, 0.16, 12, 10), skinMat);
      foreSkin.position.set(-0.68, -0.25, side * 0.56);
      skinGroup.add(hindSkin, foreSkin);
    }
    addSkinGroupAsOrgan('animal_skin', 'Lớp Da Trần Ẩm Nhầy (Ếch)');

    // SKELETAL
    const aSkelG = new THREE.Group();
    const fSkull = new THREE.Mesh(
      makeSculptedBlob(0.48, 0.22, 0.44, segMed, 12, (v) => {
        if (v.x < -0.1) v.z *= 1 - (-v.x - 0.1) * 0.6;
      }),
      boneMat
    );
    fSkull.position.set(-1.05, 0.24, 0);
    aSkelG.add(fSkull);
    buildVertebrae(
      aSkelG,
      [
        [-0.75, 0.26, 0],
        [0, 0.32, 0],
        [0.48, 0.24, 0],
      ],
      8,
      0.048,
      0.06
    );
    const urostyle = new THREE.Mesh(makeTube([[0.48, 0.24, 0], [1.15, 0.08, 0]], 0.036, 12, 8), boneMat);
    aSkelG.add(urostyle);
    for (const side of [-1, 1]) {
      const fLeg = new THREE.Mesh(
        makeTube(
          [
            [-0.58, 0.04, side * 0.4],
            [-0.75, -0.35, side * 0.56],
            [-0.95, -0.45, side * 0.58],
          ],
          0.038,
          12,
          8
        ),
        boneMat
      );
      const hLeg = new THREE.Mesh(
        makeTube(
          [
            [0.85, 0.1, side * 0.26],
            [0.35, -0.14, side * 0.72],
            [1.12, -0.32, side * 0.78],
            [0.72, -0.46, side * 0.82],
          ],
          0.046,
          16,
          8
        ),
        boneMat
      );
      aSkelG.add(fLeg, hLeg);
    }
    registerLayeredGroup('animal_skeleton', 'Bộ xương Ếch (Xương cùng Urostyle & Chi bật)', 'skeletal', aSkelG, [0, 0, -0.5]);

    const aMuscG = new THREE.Group();
    const trunkMusc = new THREE.Mesh(makeSculptedBlob(0.85, 0.28, 0.58, segMed, 12), muscleMat);
    trunkMusc.position.set(0.05, 0.12, 0);
    aMuscG.add(trunkMusc);
    for (const side of [-1, 1]) {
      const thighMusc = new THREE.Mesh(makeSculptedBlob(0.46, 0.22, 0.22, 16, 12), muscleMat);
      thighMusc.position.set(0.75, -0.18, side * 0.68);
      thighMusc.rotation.y = side * 0.35;
      aMuscG.add(thighMusc);
    }
    registerLayeredGroup('animal_muscles', 'Cơ Đùi Bật Nhảy (Ếch)', 'muscular', aMuscG, [0, 0, 0.5]);

    const aNeuroG = new THREE.Group();
    const aBrain = new THREE.Mesh(makeSculptedBlob(0.24, 0.12, 0.16, 16, 12), brainMat);
    aBrain.position.set(-0.98, 0.28, 0);
    const aSpinal = new THREE.Mesh(makeTube([[-0.82, 0.26, 0], [0.55, 0.26, 0]], 0.028, 16, 8), nerveMat);
    aNeuroG.add(aBrain, aSpinal);
    registerLayeredGroup('animal_brain_nervous', 'Não & Tủy sống Lưỡng cư', 'nervous', aNeuroG, [-0.35, 0.55, 0]);

    const aSensG = new THREE.Group();
    addEyePair(aSensG, -1.04, 0.38, 0.28, 0.095);
    for (const side of [-1, 1]) {
      const tympanum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.02, 22),
        vault.createUniqueMaterial('lipid_membrane', { color: 0xfde047 })
      );
      tympanum.rotation.x = Math.PI / 2;
      tympanum.position.set(-0.78, 0.26, side * 0.44);
      aSensG.add(tympanum);
    }
    registerLayeredGroup('animal_sensory', 'Mắt Lồi & Màng Nhĩ Ếch', 'sensory', aSensG, [-0.45, 0.35, 0.35]);

    // CIRCULATORY: 3-Chamber Heart
    const h3G = new THREE.Group();
    const mixedMat = vault.createUniqueMaterial('cardiac_muscle', { color: 0xa855f7 });
    const vent3 = new THREE.Mesh(
      makeSculptedBlob(0.28, 0.32, 0.26, segHi, 16, (v) => {
        if (v.y < 0) {
          v.x *= 0.72;
          v.z *= 0.72;
        }
      }),
      mixedMat
    );
    vent3.position.set(-0.22, -0.14, 0.1);
    const atrL = new THREE.Mesh(makeSculptedBlob(0.16, 0.15, 0.15, 14, 12), arteryMat);
    atrL.position.set(-0.36, 0.12, 0.24);
    const atrR = new THREE.Mesh(makeSculptedBlob(0.16, 0.15, 0.15, 14, 12), veinMat);
    atrR.position.set(-0.36, 0.12, -0.04);
    const conus = new THREE.Mesh(
      makeTube(
        [
          [-0.22, 0.04, 0.1],
          [-0.45, 0.24, 0.12],
          [-0.55, 0.32, 0.28],
        ],
        0.042,
        14,
        8
      ),
      mixedMat
    );
    h3G.add(vent3, atrL, atrR, conus);
    registerLayeredGroup('amph_heart_3', 'Tim 3 Ngăn Máu Pha (2 Tâm Nhĩ · 1 Thất)', 'circulatory', h3G, [0, -0.25, 0.65], (t, r) => {
      const beat = Math.pow(Math.max(0, Math.sin(t * (r / 12))), 5);
      vent3.scale.setScalar(1 - beat * 0.085);
    });

    // RESPIRATORY: Saccular Lungs + Cutaneous Capillary Plexus
    const plG = new THREE.Group();
    for (const side of [-1, 1]) {
      const sac = new THREE.Mesh(
        makeSculptedBlob(0.42, 0.24, 0.22, segHi, 14, (v, n) => {
          v.addScaledVector(n, Math.sin(v.x * 16) * Math.cos(v.y * 16) * 0.012);
        }),
        lungMat
      );
      sac.position.set(0.16, 0.12, side * 0.42);
      plG.add(sac);
    }
    registerLayeredGroup('amph_lungs', 'Đôi Phổi Túi Đơn Giản (Ếch)', 'respiratory', plG, [-0.45, 0.35, 0.25], (t, r) => {
      plG.scale.setScalar(1 + 0.07 * Math.sin(t * (r / 15)));
    });

    const cutaG = new THREE.Group();
    const capMat = vault.createUniqueMaterial('arterial_vessel', { color: 0x10b981 });
    for (const side of [-1, 1]) {
      const capBranch = new THREE.Mesh(
        makeTube(
          [
            [-0.75, 0.28, side * 0.3],
            [-0.1, 0.52, side * 0.44],
            [0.65, 0.4, side * 0.36],
          ],
          0.025,
          20,
          8
        ),
        capMat
      );
      const capLat = new THREE.Mesh(
        makeTube(
          [
            [-0.45, 0.2, side * 0.56],
            [0.2, 0.24, side * 0.68],
            [0.85, 0.12, side * 0.45],
          ],
          0.018,
          18,
          8
        ),
        arteryMat
      );
      cutaG.add(capBranch, capLat);
    }
    registerLayeredGroup('amph_skin', 'Mạng Mao Mạch Hô Hấp Qua Da Ẩm', 'respiratory', cutaG, [0, 0.62, 0]);

    const aDigG = new THREE.Group();
    const aLiver = new THREE.Mesh(makeSculptedBlob(0.28, 0.22, 0.26, 16, 12), liverMat);
    aLiver.position.set(0.05, -0.05, -0.12);
    const aStomach = new THREE.Mesh(makeSculptedBlob(0.26, 0.18, 0.18, 16, 12), stomachMat);
    aStomach.position.set(0.32, -0.08, 0.18);
    const aGut = new THREE.Mesh(
      makeTube(
        [
          [0.42, -0.1, 0.18],
          [0.72, -0.16, -0.08],
          [0.98, -0.08, 0.06],
        ],
        0.072,
        18,
        8
      ),
      intestineMat
    );
    aDigG.add(aLiver, aStomach, aGut);
    registerLayeredGroup('animal_digestive', 'Gan, Dạ dày & Ruột Ếch', 'digestive', aDigG, [0.4, -0.3, 0.35]);

    const aUrG = new THREE.Group();
    for (const side of [-1, 1]) {
      const k = new THREE.Mesh(makeSculptedBlob(0.22, 0.08, 0.08, 14, 10), kidneyMat);
      k.position.set(0.45, 0.15, side * 0.18);
      aUrG.add(k);
    }
    registerLayeredGroup('animal_kidneys', 'Đôi Thận Giữa & Bàng quang Tái hấp thu', 'urinary', aUrG, [0.35, 0.1, -0.4]);

    addSecondaryVisceraSystems({
      thyroidPos: [-0.62, 0.14, 0],
      adrenalX: 0.45,
      adrenalY: 0.2,
      adrenalZ: 0.18,
      spleenPos: [0.35, 0.05, -0.22],
      thymusPos: [-0.6, 0.22, 0.24],
      gonadX: 0.6,
      gonadY: -0.04,
      gonadZ: 0.2,
      labelPrefix: 'Ếch',
    });
  }

  // =========================================================================
  // 5. FISH (TELEOST — 2-Chamber Heart, 4 Gills, Swim Bladder, Myomeres, Lateral Line)
  // =========================================================================
  else {
    const fishBody = new THREE.Mesh(
      makeSculptedBlob(2.12, 0.8, 0.45, segHi, 18, (v) => {
        if (v.x > 0.4) {
          const t = (v.x - 0.4) / 1.72;
          v.y *= 1 - t * 0.72;
          v.z *= 1 - t * 0.7;
        }
        if (v.x < -1.08) {
          const t = (-v.x - 1.08) / 1.04;
          v.y *= 1 - t * 0.44;
          v.z *= 1 - t * 0.54;
        }
      }),
      skinMat
    );
    const dorsalFin = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [-0.4, 0],
          [0.05, 0.6],
          [0.7, 0.26],
          [0.54, 0],
        ],
        0.026
      ),
      skinMat
    );
    dorsalFin.position.set(0.15, 0.88, 0);
    const caudalFin = new THREE.Mesh(
      makeFinShapeGeometry(
        [
          [-0.35, -0.14],
          [0.45, -0.76],
          [0.24, 0],
          [0.45, 0.76],
          [-0.35, 0.14],
        ],
        0.026
      ),
      skinMat
    );
    caudalFin.position.set(2.35, 0, 0);
    skinGroup.add(fishBody, dorsalFin, caudalFin);
    addSkinGroupAsOrgan('animal_skin', 'Vảy Xương & Da Nhầy (Cá)');

    // SKELETAL
    const fSkelG = new THREE.Group();
    const fishSkull = new THREE.Mesh(
      makeSculptedBlob(0.45, 0.34, 0.25, segMed, 14, (v) => {
        if (v.x < -0.1) {
          const t = (-v.x - 0.1) / 0.35;
          v.y *= 1 - t * 0.5;
          v.z *= 1 - t * 0.55;
        }
      }),
      boneMat
    );
    fishSkull.position.set(-1.55, 0.08, 0);
    fSkelG.add(fishSkull);
    buildVertebrae(
      fSkelG,
      [
        [-1.12, 0.14, 0],
        [-0.2, 0.2, 0],
        [0.85, 0.12, 0],
        [1.92, 0.02, 0],
      ],
      22,
      0.04,
      0.16
    );
    for (let i = 0; i < 11; i++) {
      const rx = -0.72 + i * 0.13;
      const depth = 0.44 * (1 - i / 14);
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(
          makeTube(
            [
              [rx, 0.16, side * 0.04],
              [rx + 0.04, -depth * 0.4, side * 0.22],
              [rx + 0.08, -depth, side * 0.08],
            ],
            0.015,
            10,
            6
          ),
          boneMat
        );
        fSkelG.add(rib);
      }
    }
    registerLayeredGroup('animal_skeleton', 'Bộ xương Cá Xương (Sọ · Cột sống · Xương dăm)', 'skeletal', fSkelG, [0, 0, -0.45]);

    // MUSCULAR
    const fMuscG = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const mx = -0.45 + i * 0.32;
      const scale = 1 - i * 0.095;
      for (const side of [-1, 1]) {
        const myo = new THREE.Mesh(makeSculptedBlob(0.15 * scale, 0.46 * scale, 0.16 * scale, 14, 12), muscleMat);
        myo.position.set(mx, 0.05, side * 0.22 * scale);
        myo.rotation.z = 0.25;
        fMuscG.add(myo);
      }
    }
    registerLayeredGroup('animal_muscles', 'Khối Cơ Đoạn Myomere Bơi Đẩy', 'muscular', fMuscG, [0, 0, 0.45]);

    // NERVOUS & SENSORY
    const fNeuroG = new THREE.Group();
    const fBrain = new THREE.Mesh(makeSculptedBlob(0.24, 0.14, 0.15, 16, 12), brainMat);
    fBrain.position.set(-1.38, 0.18, 0);
    const fSpinal = new THREE.Mesh(makeTube([[-1.2, 0.18, 0], [1.65, 0.04, 0]], 0.024, 20, 8), nerveMat);
    fNeuroG.add(fBrain, fSpinal);
    registerLayeredGroup('animal_brain_nervous', 'Não & Tủy sống Cá', 'nervous', fNeuroG, [-0.3, 0.5, 0]);

    const latG = new THREE.Group();
    const canalMat = vault.createUniqueMaterial('nerve_myelin', { color: 0x22d3ee });
    addEyePair(latG, -1.62, 0.14, 0.19, 0.095);
    for (const side of [-1, 1]) {
      const canalPts: Array<[number, number, number]> = [
        [-0.85, 0.12, side * 0.3],
        [-0.1, 0.15, side * 0.44],
        [0.8, 0.1, side * 0.35],
        [1.75, 0.03, side * 0.14],
      ];
      latG.add(new THREE.Mesh(makeTube(canalPts, 0.026, 22, 8), canalMat));
      for (const [nx, ny, nz] of canalPts) {
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), canalMat);
        node.position.set(nx, ny, nz);
        latG.add(node);
      }
    }
    registerLayeredGroup('fish_lateral_line', 'Đường Bên Cảm Nhận Sóng Nước & Mắt Cá', 'sensory', latG, [0.4, 0.1, 0.5]);

    // CIRCULATORY
    const fhG = new THREE.Group();
    const fVent = new THREE.Mesh(makeSculptedBlob(0.23, 0.21, 0.2, 20, 14), vault.createUniqueMaterial('cardiac_muscle', { color: 0x3b82f6 }));
    fVent.position.set(-1.12, -0.34, 0);
    const fAtrium = new THREE.Mesh(makeSculptedBlob(0.17, 0.16, 0.16, 18, 12), veinMat);
    fAtrium.position.set(-0.86, -0.24, 0);
    const ventralAorta = new THREE.Mesh(
      makeTube(
        [
          [-1.12, -0.26, 0],
          [-1.08, -0.12, 0],
          [-0.95, 0.04, 0],
        ],
        0.045,
        14,
        8
      ),
      veinMat
    );
    const dorsalAorta = new THREE.Mesh(
      makeTube(
        [
          [-0.92, 0.14, 0],
          [0.15, 0.15, 0],
          [1.45, 0.04, 0],
        ],
        0.034,
        18,
        8
      ),
      arteryMat
    );
    fhG.add(fVent, fAtrium, ventralAorta, dorsalAorta);
    registerLayeredGroup('fish_heart_2', 'Tim 2 Ngăn Tuần Hoàn Đơn (Cá)', 'circulatory', fhG, [-0.55, -0.4, 0.4], (t, r) => {
      const b = Math.pow(Math.max(0, Math.sin(t * (r / 14))), 5);
      fVent.scale.setScalar(1 - b * 0.09);
    });

    // RESPIRATORY: 4 Pairs of Countercurrent Gill Arches
    const gillG = new THREE.Group();
    const archMat = vault.createUniqueMaterial('compact_bone', { color: 0xe2e8f0 });
    const lamellaMat = vault.createUniqueMaterial('arterial_vessel', { color: 0xef4444 });
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(0.31 - i * 0.015, 0.02, 10, 20, Math.PI * 0.88),
          archMat
        );
        arc.position.set(-1.08 + i * 0.105, 0.05, side * 0.2);
        arc.rotation.z = -Math.PI * 0.44;
        gillG.add(arc);

        const filamentFringe = new THREE.Mesh(
          new THREE.TorusGeometry(0.335 - i * 0.015, 0.025, 10, 20, Math.PI * 0.85),
          lamellaMat
        );
        filamentFringe.position.set(-1.06 + i * 0.105, 0.05, side * 0.2);
        filamentFringe.rotation.z = -Math.PI * 0.43;
        gillG.add(filamentFringe);
      }
    }
    registerLayeredGroup('fish_gills', '4 Đôi Cung Mang & Phiến Mang Ngược Dòng', 'respiratory', gillG, [-0.45, 0.35, 0.55], (t, r) => {
      gillG.scale.z = 1 + 0.08 * Math.sin(t * (r / 14));
    });

    // DIGESTIVE & HYDROSTATIC
    const sbG = new THREE.Group();
    const sbMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0xe0f2fe,
      opacity: 0.78,
      transparent: true,
      roughness: 0.15,
    });
    const sbAnt = new THREE.Mesh(makeSculptedBlob(0.45, 0.21, 0.21, 20, 14), sbMat);
    sbAnt.position.set(-0.08, 0.28, 0);
    const sbPost = new THREE.Mesh(
      makeSculptedBlob(0.55, 0.19, 0.19, 20, 14, (v) => {
        if (v.x > 0.1) v.y *= 1 - (v.x - 0.1) * 0.5;
      }),
      sbMat
    );
    sbPost.position.set(0.62, 0.26, 0);
    sbG.add(sbAnt, sbPost);
    registerLayeredGroup('fish_swim_bladder', 'Bong Bóng Khí Thủy Tĩnh 2 Ngăn', 'digestive', sbG, [0.25, 0.55, 0], (t, r) => {
      sbG.scale.setScalar(1 + 0.03 * Math.sin(t * (r / 20)));
    });

    const fDigG = new THREE.Group();
    const fLiver = new THREE.Mesh(makeSculptedBlob(0.24, 0.18, 0.18, 16, 12), liverMat);
    fLiver.position.set(-0.56, -0.14, 0.06);
    const fStomach = new THREE.Mesh(makeSculptedBlob(0.32, 0.18, 0.18, 16, 12), stomachMat);
    fStomach.position.set(-0.22, -0.16, -0.05);
    const fGut = new THREE.Mesh(makeTube([[-0.1, -0.18, 0], [0.55, -0.26, 0.06], [0.95, -0.22, 0]], 0.068, 16, 8), intestineMat);
    fDigG.add(fLiver, fStomach, fGut);
    registerLayeredGroup('animal_digestive', 'Gan, Dạ dày & Ruột Cá', 'digestive', fDigG, [0.1, -0.45, 0.35]);

    const fUrG = new THREE.Group();
    const ribbonKidney = new THREE.Mesh(makeTube([[-0.55, 0.42, 0], [0.85, 0.35, 0]], 0.048, 16, 8), kidneyMat);
    fUrG.add(ribbonKidney);
    registerLayeredGroup('animal_kidneys', 'Thận Dải Lưng & Điều hòa Thẩm thấu', 'urinary', fUrG, [0.2, 0.35, -0.35]);

    addSecondaryVisceraSystems({
      thyroidPos: [-1.02, -0.12, 0],
      adrenalX: -0.2,
      adrenalY: 0.34,
      adrenalZ: 0.12,
      spleenPos: [-0.28, -0.22, 0.16],
      thymusPos: [-0.88, 0.22, 0.15],
      gonadX: 0.42,
      gonadY: 0.08,
      gonadZ: 0.14,
      labelPrefix: 'Cá xương',
    });
  }

  // Register any sub-organ anchor tags if present
  organGroups.forEach((grp, id) => {
    grp.traverse((child) => {
      if (child !== grp && child.userData.focusAnchorFor) {
        subOrganGroups.set(String(child.userData.focusAnchorFor), child);
      }
    });
    if (!subOrganGroups.has(id)) {
      tagSubOrgan(grp, id, id, String(grp.userData.partLabel || id), grp.userData.systemKey as AnatomySystemKey);
    }
  });

  // Compute specimen full body bounds once right after creation
  root.updateMatrixWorld(true);
  const fullBodyBox = new THREE.Box3();
  const addGrpToBox = (g: THREE.Object3D) => {
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o !== pedestal && o !== pedestalRing && o !== sliceGuideMesh) {
        const b = new THREE.Box3().setFromObject(o);
        if (!b.isEmpty()) fullBodyBox.union(b);
      }
    });
  };
  addGrpToBox(skinGroup);
  Object.values(systemGroups).forEach(addGrpToBox);
  if (fullBodyBox.isEmpty()) {
    fullBodyBox.set(new THREE.Vector3(-2, -1.2, -1.2), new THREE.Vector3(2, 1.2, 1.2));
  }
  const bodyBoundsMin: [number, number, number] = [fullBodyBox.min.x, fullBodyBox.min.y, fullBodyBox.min.z];
  const bodyBoundsMax: [number, number, number] = [fullBodyBox.max.x, fullBodyBox.max.y, fullBodyBox.max.z];

  const allOrganIds = Array.from(organGroups.keys());
  const allSelectableIds = Array.from(new Set([...allOrganIds, ...subOrganGroups.keys()]));

  const updateClipPlane = (clipAxis: ClippingPlaneAxis, clipOffset: number, clipFlip: boolean) => {
    const params = computeAnatomyClipPlaneParams(clipAxis, clipOffset, bodyBoundsMin, bodyBoundsMax, clipFlip);
    const hasClip = Boolean(params);
    if (params) {
      activeClipPlane.normal.set(...params.normal);
      activeClipPlane.constant = params.constant;

      sliceGuideMesh.visible = true;
      const midX = (bodyBoundsMin[0] + bodyBoundsMax[0]) * 0.5;
      const midY = (bodyBoundsMin[1] + bodyBoundsMax[1]) * 0.5;
      const midZ = (bodyBoundsMin[2] + bodyBoundsMax[2]) * 0.5;
      if (clipAxis === 'sagittal') {
        const coord = bodyBoundsMin[0] + (bodyBoundsMax[0] - bodyBoundsMin[0]) * ((clipOffset + 1) * 0.5);
        sliceGuideMesh.position.set(coord, midY, midZ);
        sliceGuideMesh.rotation.set(0, Math.PI / 2, 0);
      } else if (clipAxis === 'coronal') {
        const coord = bodyBoundsMin[2] + (bodyBoundsMax[2] - bodyBoundsMin[2]) * ((clipOffset + 1) * 0.5);
        sliceGuideMesh.position.set(midX, midY, coord);
        sliceGuideMesh.rotation.set(0, 0, 0);
      } else {
        const coord = bodyBoundsMin[1] + (bodyBoundsMax[1] - bodyBoundsMin[1]) * ((clipOffset + 1) * 0.5);
        sliceGuideMesh.position.set(midX, coord, midZ);
        sliceGuideMesh.rotation.set(Math.PI / 2, 0, 0);
      }
    } else {
      sliceGuideMesh.visible = false;
    }

    const applyMatClip = (obj: THREE.Object3D) => {
      obj.traverse((c) => {
        const m = (c as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!m) return;
        const arr = Array.isArray(m) ? m : [m];
        for (const mat of arr) {
          const target = hasClip ? [activeClipPlane] : null;
          const hadClip = Boolean(mat.clippingPlanes && mat.clippingPlanes.length > 0);
          mat.clippingPlanes = target;
          if ('clipShadows' in mat) (mat as THREE.MeshPhysicalMaterial).clipShadows = true;
          if (hadClip !== hasClip) mat.needsUpdate = true;
        }
      });
    };

    applyMatClip(skinGroup);
    organGroups.forEach((grp) => applyMatClip(grp));
  };

  const applyMaterialStyling = (
    grp: THREE.Group,
    opts: {
      dimmed: boolean;
      isSelected: boolean;
      isHovered: boolean;
      simTime: number;
    }
  ) => {
    grp.traverse((child) => {
      const m = (child as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
      if (!m || !('opacity' in m)) return;
      if (m.userData.__origOpacity === undefined) {
        m.userData.__origOpacity = m.opacity;
        m.userData.__origTransparent = m.transparent;
        m.userData.__origEmissiveHex = m.emissive ? m.emissive.getHex() : 0x000000;
        m.userData.__origEmissiveInt = m.emissiveIntensity ?? 0;
      }
      const isManagedLayerMat = m === muscleMat || m === boneMat || m === lungMat || m === skinMat;

      if (opts.dimmed) {
        m.transparent = true;
        m.opacity = Math.min(m.opacity, 0.14);
        m.depthWrite = false;
      } else if (!isManagedLayerMat) {
        m.transparent = Boolean(m.userData.__origTransparent);
        m.opacity = Number(m.userData.__origOpacity ?? 1);
        m.depthWrite = !m.transparent || m.opacity > 0.72;
      }

      if (m.emissive) {
        if (opts.isSelected) {
          m.emissive.setHex(0x14b8a6);
          m.emissiveIntensity = 0.24 + Math.sin(opts.simTime * 4) * 0.06;
        } else if (opts.isHovered) {
          m.emissive.setHex(0x38bdf8);
          m.emissiveIntensity = 0.28;
        } else {
          m.emissive.setHex(Number(m.userData.__origEmissiveHex ?? 0x000000));
          m.emissiveIntensity = Number(m.userData.__origEmissiveInt ?? 0);
        }
      }
    });
  };

  const applyStudioState = (
    cfg: VertebrateStudioVisibilityConfig,
    simTime: number,
    dt: number,
    bpm = 72
  ) => {
    const sOpacity = cfg.xray ? Math.min(0.14, cfg.skinOpacity) : cfg.skinOpacity;
    const integEnabled = cfg.layerVisibility.integumentary !== false;
    skinGroup.visible = integEnabled && sOpacity > 0.02 && cfg.isolatedPartIds.size === 0;
    skinMat.opacity = sOpacity;
    skinMat.transparent = true;
    skinMat.depthWrite = sOpacity > 0.72;

    const mOpacity = cfg.xray ? Math.min(0.16, cfg.muscleOpacity) : cfg.muscleOpacity;
    muscleMat.opacity = mOpacity;
    muscleMat.transparent = mOpacity < 0.99;
    muscleMat.depthWrite = mOpacity > 0.72;

    const bOpacity = cfg.xray ? Math.min(0.28, cfg.boneOpacity) : cfg.boneOpacity;
    boneMat.opacity = bOpacity;
    boneMat.transparent = bOpacity < 0.99;
    boneMat.depthWrite = bOpacity > 0.72;

    lungMat.opacity = cfg.xray ? 0.34 : 0.9;

    for (const cb of animCallbacks) {
      cb(simTime, bpm);
    }

    const activeSelectedSys = new Set<AnatomySystemKey>();
    cfg.selectedOrganIds.forEach((oid) => {
      const g = organGroups.get(oid);
      if (g?.userData.systemKey) activeSelectedSys.add(g.userData.systemKey as AnatomySystemKey);
    });

    const dampLambda = Math.min(18, Math.max(8, dt > 0 ? 12 : 12));
    for (const [orgId, grp] of organGroups.entries()) {
      const dir = (grp.userData.explodeDir as [number, number, number]) || [0, 0, 0];
      const sysKey = grp.userData.systemKey as AnatomySystemKey;
      const shouldExplode =
        cfg.explode > 0.005 &&
        (cfg.explodeScope === 'whole_body' ||
          activeSelectedSys.size === 0 ||
          activeSelectedSys.has(sysKey) ||
          cfg.selectedOrganIds.has(orgId));
      const targetMult = shouldExplode ? cfg.explode * 0.95 : 0;
      const curPos = (grp.userData.curExplodePos as THREE.Vector3) || grp.position;
      if (dt > 0) {
        curPos.x = THREE.MathUtils.damp(curPos.x, dir[0] * targetMult, dampLambda, dt);
        curPos.y = THREE.MathUtils.damp(curPos.y, dir[1] * targetMult, dampLambda, dt);
        curPos.z = THREE.MathUtils.damp(curPos.z, dir[2] * targetMult, dampLambda, dt);
      } else {
        curPos.set(dir[0] * targetMult, dir[1] * targetMult, dir[2] * targetMult);
      }
      grp.position.copy(curPos);

      const sysOn = cfg.layerVisibility[sysKey as AtlasLayerKey] !== false;
      const isHidden = cfg.hiddenPartIds.has(orgId);
      const hasIso = cfg.isolatedPartIds.size > 0;
      const isIso = cfg.isolatedPartIds.has(orgId);

      let visible = !isHidden && (hasIso ? isIso : sysOn);
      if (!hasIso) {
        if (sysKey === 'muscular' && mOpacity <= 0.02) visible = false;
        if (sysKey === 'skeletal' && bOpacity <= 0.02) visible = false;
      }
      grp.visible = visible;

      applyMaterialStyling(grp, {
        dimmed: false,
        isSelected: cfg.selectedOrganIds.has(orgId),
        isHovered: cfg.hoveredOrganId === orgId,
        simTime,
      });
    }

    updateClipPlane(cfg.clipAxis, cfg.clipOffset, cfg.clipFlip);
    pedestal.visible = cfg.explode < 0.15 && cfg.isolatedPartIds.size === 0;
    pedestalRing.visible = pedestal.visible;
  };

  // Legacy applyState adapter preserved for backwards compatibility
  const applyState = (cfg: AnatomyVisibilityConfig, simTime: number, bpm = 72) => {
    const sOpacity = cfg.xray ? Math.min(0.14, cfg.skinOpacity) : cfg.skinOpacity;
    skinGroup.visible = sOpacity > 0.02 && !cfg.isolatedPartId;
    skinMat.opacity = sOpacity;
    skinMat.transparent = true;
    skinMat.depthWrite = sOpacity > 0.72;

    const mOpacity = cfg.xray ? Math.min(0.16, cfg.muscleOpacity) : cfg.muscleOpacity;
    muscleMat.opacity = mOpacity;
    muscleMat.transparent = mOpacity < 0.99;
    muscleMat.depthWrite = mOpacity > 0.72;

    const bOpacity = cfg.xray ? Math.min(0.28, cfg.boneOpacity) : cfg.boneOpacity;
    boneMat.opacity = bOpacity;
    boneMat.transparent = bOpacity < 0.99;
    boneMat.depthWrite = bOpacity > 0.72;

    lungMat.opacity = cfg.xray ? 0.34 : 0.88;

    for (const cb of animCallbacks) {
      cb(simTime, bpm);
    }

    for (const [orgId, grp] of organGroups.entries()) {
      const dir = (grp.userData.explodeDir as [number, number, number]) || [0, 0, 0];
      grp.position.set(dir[0] * cfg.explode * 0.95, dir[1] * cfg.explode * 0.95, dir[2] * cfg.explode * 0.95);

      const sysKey = grp.userData.systemKey as AnatomySystemKey;
      const sysOn = cfg.enabledSystems[sysKey];
      const decision = resolvePartVisibilityState(orgId, {
        allPartIds: allSelectableIds,
        hiddenPartIds: cfg.hiddenPartIds,
        isolatedPartId: cfg.isolatedPartId,
      });

      const isolatedMatchesGroup = cfg.isolatedPartId === orgId;
      grp.visible = Boolean(sysOn && decision.visible);
      if (sysKey === 'muscular' && mOpacity <= 0.02 && !isolatedMatchesGroup) grp.visible = false;
      if (sysKey === 'skeletal' && bOpacity <= 0.02 && !isolatedMatchesGroup) grp.visible = false;

      applyMaterialStyling(grp, {
        dimmed: decision.dimmed,
        isSelected: Boolean(cfg.highlightedPartId) && cfg.highlightedPartId === orgId,
        isHovered: false,
        simTime,
      });
    }
  };

  const getWorldBoxForParts = (partIds: readonly string[]): THREE.Box3 => {
    const out = new THREE.Box3();
    root.updateMatrixWorld(true);
    for (const pid of partIds) {
      const grp = organGroups.get(pid);
      if (!grp || !grp.visible) continue;
      const b = new THREE.Box3().setFromObject(grp);
      if (!b.isEmpty()) out.union(b);
    }
    return out;
  };

  const pickPartAtRay = (raycaster: THREE.Raycaster): { organId: string; label: string } | null => {
    const visibleTargets: THREE.Object3D[] = [];
    organGroups.forEach((grp) => {
      if (grp.visible) visibleTargets.push(grp);
    });
    const hits = raycaster.intersectObjects(visibleTargets, true);
    for (const hit of hits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        const oid = cur.userData?.organId || cur.userData?.partId;
        if (oid && organGroups.has(String(oid))) {
          return {
            organId: String(oid),
            label: String(cur.userData?.partLabel || oid),
          };
        }
        cur = cur.parent;
      }
    }
    return null;
  };

  const replaceOrganWithGltf = (organId: string, gltfGroup: THREE.Group): boolean => {
    const target = organGroups.get(organId);
    if (!target) return false;
    if (!gltfOverrides.has(organId)) {
      gltfOverrides.set(organId, {
        originalChildren: [...target.children],
        gltfGroup,
      });
    }
    target.clear();
    const box = new THREE.Box3().setFromObject(gltfGroup);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const normScale = 0.65 / maxDim;
    gltfGroup.scale.multiplyScalar(normScale);
    gltfGroup.position.sub(center.multiplyScalar(normScale));
    tagOrgan(gltfGroup, organId, String(target.userData.partLabel || organId), target.userData.systemKey);
    target.add(gltfGroup);
    return true;
  };

  const restoreProceduralOrgan = (organId: string): boolean => {
    const target = organGroups.get(organId);
    const entry = gltfOverrides.get(organId);
    if (!target || !entry) return false;
    target.clear();
    entry.originalChildren.forEach((c) => target.add(c));
    gltfOverrides.delete(organId);
    return true;
  };

  const dispose = () => {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) geometries.add(m.geometry);
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mt) => materials.add(mt));
        else materials.add(m.material);
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((mt) => mt.dispose());
  };

  return {
    root,
    interactables,
    systemGroups,
    skinGroup,
    organGroups,
    subOrganGroups,
    pedestal,
    pedestalRing,
    replaceOrganWithGltf,
    restoreProceduralOrgan,
    hasGltfOverride: (id) => gltfOverrides.has(id),
    applyState,
    applyStudioState,
    getWorldBoxForParts,
    getBodyBounds: () => ({ min: bodyBoundsMin, max: bodyBoundsMax }),
    pickPartAtRay,
    dispose,
  };
}
