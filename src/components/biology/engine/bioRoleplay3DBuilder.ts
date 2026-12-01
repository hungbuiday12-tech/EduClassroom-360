import * as THREE from 'three';
import { BioMaterialVault } from './bioMaterials';
import { ClippingPlaneAxis, computeAnatomyClipPlaneParams } from './anatomyAtlasTypes';

export type RoleDomain = 'plant' | 'animal';
export type PlantSpeciesId = 'bean' | 'cactus' | 'mangrove';
export type AnimalSpeciesId = 'frog' | 'butterfly' | 'salmon' | 'polar_bear';
export type RoleplaySpeciesId = PlantSpeciesId | AnimalSpeciesId;
export type RoleplayClimateId = 'normal' | 'drought' | 'pollution' | 'warming';

export interface RoleplayPartMetadata {
  id: string;
  nameVi: string;
  systemVi: string;
  detailVi: string;
}

export interface Roleplay3DState {
  speciesId: RoleplaySpeciesId;
  domain: RoleDomain;
  stageIdx: number; // 0..3
  stageProgress: number; // 0..100
  xrayMode: boolean;
  isDaytime: boolean;
  stomataOpen: boolean;
  rootAlloc: number; // 15..85
  morphAdapted: boolean;
  pollinated: boolean;
  water: number;
  atp: number;
  oxygen: number;
  hidingCamo: boolean;
  climateId: RoleplayClimateId;
  playerWorldPos: { x: number; y: number; z: number };
  facingYaw: number;
  selectedPartId?: string | null;
  hoveredPartId?: string | null;
  clipAxis?: ClippingPlaneAxis;
  clipOffset?: number;
  clipFlip?: boolean;
  explode?: number; // 0..1
}

export interface Roleplay3DBundle {
  root: THREE.Group;
  habitatFloor: THREE.Object3D;
  organismRoot: THREE.Group;
  targetsGroup: THREE.Group;
  interactables: THREE.Object3D[];
  partMetaMap: Map<string, RoleplayPartMetadata>;
  waterLineY: number;
  clipPlane: THREE.Plane;
  getWorldBoxForPart: (partId: string) => THREE.Box3;
  getFullSpecimenBox: () => THREE.Box3;
  pickPartAtRay: (
    raycaster: THREE.Raycaster
  ) => { partId: string; point: THREE.Vector3; distance: number } | null;
  update: (
    state: Roleplay3DState,
    targets: Array<{
      id: number;
      kind: 'food' | 'predator' | 'pollinator';
      x: number;
      y: number;
      z: number;
      vx: number;
      vz: number;
    }>,
    elapsed: number
  ) => void;
}

function sculptedSphere(
  rx: number,
  ry: number,
  rz: number,
  segW = 28,
  segH = 18,
  deform?: (v: THREE.Vector3) => void
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, segW, segH);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.set(v.x * rx, v.y * ry, v.z * rz);
    if (deform) deform(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function sculptedTube(
  pts: Array<[number, number, number]>,
  radius: number,
  tubSeg = 26,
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
    const s = taper(t);
    for (let j = 0; j < stride; j++) {
      const idx = i * stride + j;
      if (idx >= pos.count) break;
      v.fromBufferAttribute(pos, idx);
      v.sub(c).multiplyScalar(s).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function extrudeShapeGeo(points: Array<[number, number]>, depth = 0.025): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.35,
    bevelSize: depth * 0.25,
    bevelSegments: 3
  });
  geo.center();
  return geo;
}

function addArticulatedVertebrae(
  parent: THREE.Group,
  pts: Array<[number, number, number]>,
  count: number,
  radius: number,
  boneMat: THREE.Material
): void {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const spineCord = new THREE.Mesh(new THREE.TubeGeometry(curve, count * 2, radius * 0.58, 10, false), boneMat);
  parent.add(spineCord);

  const vertGeo = new THREE.CylinderGeometry(radius * 0.95, radius * 0.95, radius * 1.15, 10);
  const spinousGeo = new THREE.BoxGeometry(radius * 0.45, radius * 1.65, radius * 0.36);
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, tan);

    const segMesh = new THREE.Mesh(vertGeo, boneMat);
    segMesh.position.copy(p);
    segMesh.quaternion.copy(q);

    const spinous = new THREE.Mesh(spinousGeo, boneMat);
    spinous.position.set(p.x, p.y + radius * 1.15, p.z);
    spinous.quaternion.copy(q);

    parent.add(segMesh, spinous);
  }
}

export function buildRoleplay3DScene(
  speciesId: RoleplaySpeciesId,
  stageIdx: number,
  vault: BioMaterialVault,
  isLowEnd: boolean
): Roleplay3DBundle {
  const root = new THREE.Group();
  root.name = `roleplay_3d_${speciesId}_s${stageIdx}`;

  const seg = isLowEnd ? 18 : 32;
  const segMed = isLowEnd ? 14 : 22;
  const partMetaMap = new Map<string, RoleplayPartMetadata>();
  const partObjectsMap = new Map<string, THREE.Object3D[]>();
  const interactables: THREE.Object3D[] = [];
  const outerShellMeshes: THREE.Mesh[] = [];
  const xrayInternalGroups: THREE.Object3D[] = [];
  const explodeTargets: Array<{ obj: THREE.Object3D; basePos: THREE.Vector3; dir: THREE.Vector3 }> = [];
  const trackedHighlightMeshes: Array<{ mesh: THREE.Mesh; partId: string }> = [];
  const clippableMaterials = new Set<THREE.Material>();

  const registerClippable = (mat: THREE.Material | THREE.Material[]) => {
    const arr = Array.isArray(mat) ? mat : [mat];
    for (const m of arr) {
      if ('clipShadows' in m) {
        (m as THREE.Material & { clipShadows?: boolean }).clipShadows = true;
      }
      clippableMaterials.add(m);
    }
  };

  const regPart = (
    obj: THREE.Object3D,
    meta: RoleplayPartMetadata,
    isOuter = false,
    isXrayOnly = false,
    explodeDir?: [number, number, number]
  ) => {
    partMetaMap.set(meta.id, meta);
    const arr = partObjectsMap.get(meta.id) || [];
    arr.push(obj);
    partObjectsMap.set(meta.id, arr);

    obj.userData.roleplayPartId = meta.id;
    obj.traverse((ch) => {
      ch.userData.roleplayPartId = meta.id;
      if (ch instanceof THREE.Mesh) {
        ch.castShadow = !isLowEnd;
        ch.receiveShadow = true;
        registerClippable(ch.material);
        const m = ch.material as THREE.MeshPhysicalMaterial;
        if (m) {
          if (m.userData.__origOpacity === undefined) {
            m.userData.__origOpacity = m.opacity;
            m.userData.__origTransparent = m.transparent;
            m.userData.__origEmissiveHex = m.emissive ? m.emissive.getHex() : 0x000000;
            m.userData.__origEmissiveInt = m.emissiveIntensity ?? 0;
          }
          if (isOuter) outerShellMeshes.push(ch);
        }
        trackedHighlightMeshes.push({ mesh: ch, partId: meta.id });
      }
    });
    if (isXrayOnly) xrayInternalGroups.push(obj);
    if (explodeDir) {
      explodeTargets.push({
        obj,
        basePos: obj.position.clone(),
        dir: new THREE.Vector3(...explodeDir)
      });
    }
    interactables.push(obj);
  };

  // -----------------------------------------------------------------------
  // 1. CALIBRATED MEDICAL & BIOME DIORAMA PEDESTAL
  // -----------------------------------------------------------------------
  const diorama = new THREE.Group();
  root.add(diorama);

  let waterLineY = -0.05;
  let habitatFloor: THREE.Object3D;

  const isAquatic = speciesId === 'frog' || speciesId === 'salmon';
  const isTidal = speciesId === 'mangrove';
  const isArctic = speciesId === 'polar_bear';
  const isDesert = speciesId === 'cactus';

  const platterMat = new THREE.MeshStandardMaterial({
    color: 0x16202e,
    roughness: 0.48,
    metalness: 0.28
  });
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.58, 0.16, 64), platterMat);
  platter.position.y = -1.25;
  platter.receiveShadow = true;
  diorama.add(platter);

  const rimColor = isAquatic ? 0x38bdf8 : isDesert ? 0xf59e0b : isArctic ? 0x7dd3fc : 0x2dd4bf;
  const rimGlow = new THREE.Mesh(
    new THREE.RingGeometry(3.35, 3.41, 72),
    new THREE.MeshBasicMaterial({
      color: rimColor,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide
    })
  );
  rimGlow.rotation.x = -Math.PI / 2;
  rimGlow.position.y = -1.168;
  diorama.add(rimGlow);

  if (isAquatic) {
    waterLineY = 0.48;
    const bedMat = vault.createUniqueMaterial('soil_terrain', {
      color: speciesId === 'salmon' ? 0x3f4e63 : 0x423020,
      roughness: 0.88
    });
    registerClippable(bedMat);
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.25, 0.48, 48), bedMat);
    bed.position.y = -0.94;
    bed.receiveShadow = true;
    diorama.add(bed);
    habitatFloor = bed;

    const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72, metalness: 0.08 });
    for (let i = 0; i < 18; i++) {
      const ang = i * 1.37;
      const rad = 0.65 + (i % 5) * 0.46;
      const peb = new THREE.Mesh(sculptedSphere(0.16, 0.085, 0.125, 14, 10), pebbleMat);
      peb.position.set(Math.cos(ang) * rad, -0.68, Math.sin(ang) * rad);
      peb.rotation.y = ang;
      peb.castShadow = !isLowEnd;
      peb.receiveShadow = true;
      diorama.add(peb);
    }

    // Aquatic reeds along shoreline
    const reedMat = vault.getMaterial('plant_epidermis', { color: 0x15803d });
    for (let r = 0; r < 6; r++) {
      const ang = -2.2 + r * 0.45;
      const rx = Math.cos(ang) * 2.45;
      const rz = Math.sin(ang) * 2.45;
      const reed = new THREE.Mesh(
        sculptedTube([[rx, -0.68, rz], [rx * 0.96, 0.1, rz * 0.96], [rx * 0.93, 0.78, rz * 0.93]], 0.028, 12, 8, (t) => 1 - t * 0.68),
        reedMat
      );
      diorama.add(reed);
    }

    const waterVolMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0x0ea5e9,
      opacity: 0.18,
      transparent: true,
      roughness: 0.1,
      side: THREE.DoubleSide
    });
    const waterVol = new THREE.Mesh(new THREE.CylinderGeometry(3.14, 3.14, 1.18, 48), waterVolMat);
    waterVol.position.y = -0.11;
    diorama.add(waterVol);

    const waterSurfMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0x38bdf8,
      opacity: 0.3,
      transparent: true,
      roughness: 0.06,
      side: THREE.DoubleSide
    });
    const waterSurf = new THREE.Mesh(new THREE.CircleGeometry(3.14, 48), waterSurfMat);
    waterSurf.rotation.x = -Math.PI / 2;
    waterSurf.position.y = waterLineY;
    diorama.add(waterSurf);

    if (speciesId === 'frog') {
      const rockMat = vault.createUniqueMaterial('soil_terrain', { color: 0x3f6212, roughness: 0.85 });
      const bank = new THREE.Mesh(sculptedSphere(1.18, 0.64, 0.94, 22, 14), rockMat);
      bank.position.set(-1.65, 0.18, -1.15);
      bank.receiveShadow = true;
      diorama.add(bank);

      const lilyMat = vault.getMaterial('chloroplast_membrane', { color: 0x16a34a });
      const lilyShape = new THREE.Shape();
      lilyShape.absarc(0, 0, 0.46, 0.25, Math.PI * 2 - 0.25, false);
      lilyShape.lineTo(0, 0);
      lilyShape.closePath();
      const lily = new THREE.Mesh(
        new THREE.ExtrudeGeometry(lilyShape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008 }),
        lilyMat
      );
      lily.rotation.x = -Math.PI / 2;
      lily.position.set(1.38, waterLineY + 0.015, 0.72);
      diorama.add(lily);
    }
  } else {
    const soilColor = isDesert ? 0xc27834 : isArctic ? 0xdbeafe : isTidal ? 0x2b2420 : 0x452b17;
    const soilMat = vault.createUniqueMaterial('soil_terrain', {
      color: soilColor,
      roughness: isArctic ? 0.32 : 0.88,
      opacity: 0.94,
      transparent: true
    });
    registerClippable(soilMat);
    const soilCyl = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.25, 1.12, 48), soilMat);
    soilCyl.position.y = -0.62;
    soilCyl.receiveShadow = true;
    diorama.add(soilCyl);
    habitatFloor = soilCyl;
    outerShellMeshes.push(soilCyl);

    if (isTidal) {
      const tideMat = vault.createUniqueMaterial('lipid_membrane', {
        color: 0x0284c7,
        opacity: 0.34,
        transparent: true,
        roughness: 0.12
      });
      const tideRing = new THREE.Mesh(new THREE.CylinderGeometry(3.18, 3.18, 0.22, 48), tideMat);
      tideRing.position.y = 0.03;
      diorama.add(tideRing);
    }

    if (isArctic) {
      const iceFlMat = new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        roughness: 0.2,
        clearcoat: 0.55,
        clipShadows: true
      });
      registerClippable(iceFlMat);
      for (let i = 0; i < 5; i++) {
        const floe = new THREE.Mesh(
          extrudeShapeGeo(
            [
              [-0.68, -0.35],
              [-0.25, -0.58],
              [0.52, -0.45],
              [0.72, 0.18],
              [0.18, 0.56],
              [-0.55, 0.36]
            ],
            0.14
          ),
          iceFlMat
        );
        floe.rotation.x = Math.PI / 2;
        floe.rotation.z = i * 0.9;
        floe.position.set((i - 2) * 1.05, -0.02, (i % 2 === 0 ? 1 : -1) * 1.32);
        floe.receiveShadow = true;
        diorama.add(floe);
      }
    }

    if (speciesId === 'butterfly') {
      const stemMat = vault.getMaterial('plant_epidermis', { color: 0x15803d });
      const petalColors = [0xf43f5e, 0xfacc15, 0xc084fc, 0xfb923c, 0xec4899];
      for (let f = 0; f < 5; f++) {
        const fx = -1.75 + f * 0.88;
        const fz = Math.sin(f * 1.9) * 1.32;
        const flStem = new THREE.Mesh(
          sculptedTube([[fx, -0.06, fz], [fx + 0.04, 0.24, fz], [fx, 0.48, fz]], 0.025, 10, 8),
          stemMat
        );
        const blossomGrp = new THREE.Group();
        blossomGrp.position.set(fx, 0.48, fz);
        const pMat = new THREE.MeshPhysicalMaterial({
          color: petalColors[f % petalColors.length],
          roughness: 0.36,
          sheen: 0.4,
          side: THREE.DoubleSide
        });
        for (let p = 0; p < 5; p++) {
          const ang = (p / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(sculptedSphere(0.11, 0.025, 0.075, 12, 8), pMat);
          petal.position.set(Math.cos(ang) * 0.11, 0, Math.sin(ang) * 0.11);
          petal.rotation.y = -ang;
          blossomGrp.add(petal);
        }
        const centerDisk = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 })
        );
        blossomGrp.add(centerDisk);
        diorama.add(flStem, blossomGrp);
      }
    }
  }

  // Translucent Cross-Section Slicing Guide Ring
  const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10);
  const clipGuideMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.02, 2.35, 48),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  clipGuideMesh.visible = false;
  root.add(clipGuideMesh);

  // -----------------------------------------------------------------------
  // 2. ORGANISM ROOT + HIGH-PRECISION ANATOMICAL & BOTANICAL SCULPTING
  // -----------------------------------------------------------------------
  const organismRoot = new THREE.Group();
  root.add(organismRoot);

  let stemPivot: THREE.Group | null = null;
  let guardCellL: THREE.Object3D | null = null;
  let guardCellR: THREE.Object3D | null = null;
  let stomataCutawayGroup: THREE.Group | null = null;
  let animalHeart: THREE.Object3D | null = null;
  let animalLungs: THREE.Group | null = null;
  let animalTail: THREE.Object3D | null = null;
  let wingL: THREE.Object3D | null = null;
  let wingR: THREE.Object3D | null = null;
  const flowerNodes: THREE.Object3D[] = [];
  const adaptNodes: THREE.Object3D[] = [];
  let rootDepthScaleGroup: THREE.Group | null = null;

  // ========================== PLANT SPECIES ==========================
  if (speciesId === 'bean' || speciesId === 'cactus' || speciesId === 'mangrove') {
    const plantBaseY = -0.06;
    organismRoot.position.set(0, plantBaseY, 0);

    // A) Sculpted Taproot + Lateral Fibrous Roots + Nodules + Glowing Xylem/Phloem
    rootDepthScaleGroup = new THREE.Group();
    organismRoot.add(rootDepthScaleGroup);

    const rootBarkMat = vault.getMaterial('soil_terrain', { color: 0xd6c7b2 });
    const noduleMat = vault.getMaterial('endocrine_gland', { color: 0xf4a261 });
    const xylemMat = vault.getMaterial('plant_xylem');
    const phloemMat = vault.getMaterial('plant_phloem');

    // Primary Taproot
    if (speciesId !== 'cactus') {
      const tapPts: Array<[number, number, number]> = [
        [0, 0.04, 0],
        [0.02, -0.38, 0.01],
        [-0.02, -0.78, -0.01],
        [0.01, -1.04, 0]
      ];
      const tapMesh = new THREE.Mesh(
        sculptedTube(tapPts, 0.078 + stageIdx * 0.014, 20, 12, (t) => 1 - t * 0.85),
        rootBarkMat
      );
      rootDepthScaleGroup.add(tapMesh);
    }

    const rootCount = speciesId === 'cactus' ? 7 : 5;
    for (let r = 0; r < rootCount; r++) {
      const ang = (r / rootCount) * Math.PI * 2 + 0.35;
      const spread = speciesId === 'cactus' ? 1.45 : 0.82;
      const depth = speciesId === 'cactus' ? -0.44 : -0.92;
      const pts: Array<[number, number, number]> = [
        [0, 0.02, 0],
        [Math.cos(ang) * spread * 0.42, depth * 0.38, Math.sin(ang) * spread * 0.42],
        [Math.cos(ang + 0.14) * spread * 0.75, depth * 0.66, Math.sin(ang + 0.14) * spread * 0.75],
        [Math.cos(ang) * spread, depth * (0.76 + (r % 2) * 0.22), Math.sin(ang) * spread]
      ];
      const rootMesh = new THREE.Mesh(
        sculptedTube(pts, 0.048 + stageIdx * 0.01, 20, 10, (t) => 1 - t * 0.78),
        rootBarkMat
      );
      rootDepthScaleGroup.add(rootMesh);

      // Fine lateral rootlets + root hairs
      const branchStart = pts[1];
      const subPts: Array<[number, number, number]> = [
        branchStart,
        [
          branchStart[0] + Math.cos(ang + 0.6) * 0.32,
          branchStart[1] - 0.18,
          branchStart[2] + Math.sin(ang + 0.6) * 0.32
        ],
        [
          branchStart[0] + Math.cos(ang + 0.8) * 0.52,
          branchStart[1] - 0.34,
          branchStart[2] + Math.sin(ang + 0.8) * 0.52
        ]
      ];
      rootDepthScaleGroup.add(
        new THREE.Mesh(sculptedTube(subPts, 0.022, 12, 8, (t) => 1 - t * 0.82), rootBarkMat)
      );

      // Rhizobium nitrogen-fixing nodules on Bean roots
      if (speciesId === 'bean' && stageIdx >= 1) {
        const nod = new THREE.Mesh(sculptedSphere(0.048, 0.04, 0.04, 10, 8), noduleMat);
        nod.position.set(branchStart[0] * 1.15, branchStart[1] - 0.06, branchStart[2] * 1.15);
        rootDepthScaleGroup.add(nod);
      }

      const xylemRoot = new THREE.Mesh(
        sculptedTube(pts, 0.024, 18, 8, (t) => 1 - t * 0.65),
        xylemMat
      );
      const xrGroup = new THREE.Group();
      xrGroup.add(xylemRoot);
      regPart(
        xrGroup,
        {
          id: 'plant_xylem_roots',
          nameVi: 'Hệ Rễ & Mạch Gỗ (Xylem)',
          systemVi: 'Hấp thụ nước & Ion khoáng',
          detailVi:
            speciesId === 'cactus'
              ? 'Rễ xương rồng ăn nông & lan rộng hứng nhanh nước mưa bề mặt.'
              : speciesId === 'mangrove'
              ? 'Rễ ngập mặn có mô khí aerenchyma lấy O₂ và màng nội bì lọc muối Na⁺/Cl⁻.'
              : 'Lông hút & nốt sần cố định đạm kết hợp mạch gỗ (xylem) đẩy nước liên tục lên thân lá.'
        },
        false,
        true
      );
      rootDepthScaleGroup.add(xrGroup);
    }

    regPart(rootDepthScaleGroup, {
      id: 'plant_roots',
      nameVi: speciesId === 'cactus' ? 'Rễ nông lan rộng' : 'Hệ Rễ cọc & Lông hút',
      systemVi: 'Cơ quan sinh dưỡng dưới đất',
      detailVi: 'Phân bổ ATP xuống rễ giúp tăng bề mặt hút nước, cố định đạm và bám giữ cơ thể.'
    });

    // B) Above-ground Shoot / Stem / Leaves / Flowers
    stemPivot = new THREE.Group();
    organismRoot.add(stemPivot);

    const stemMat = vault.createUniqueMaterial('plant_epidermis', {
      color: speciesId === 'bean' ? 0x22c55e : speciesId === 'cactus' ? 0x15803d : 0x166534,
      roughness: 0.42,
      opacity: 1,
      transparent: true
    });
    const leafMat = vault.createUniqueMaterial('chloroplast_membrane', {
      color: 0x16a34a,
      roughness: 0.34,
      opacity: 1,
      transparent: true,
      side: THREE.DoubleSide
    });
    const veinMat = vault.getMaterial('plant_epidermis', { color: 0x86efac });

    if (stageIdx === 0) {
      if (speciesId === 'mangrove') {
        const propagule = new THREE.Mesh(
          sculptedTube([[0, -0.08, 0], [0.02, 0.35, 0], [0, 0.72, 0]], 0.065, 22, 14, (t) =>
            t < 0.25 ? 0.55 + t * 1.8 : 1 - (t - 0.25) * 0.72
          ),
          vault.createUniqueMaterial('plant_epidermis', { color: 0x65a30d, opacity: 1, transparent: true })
        );
        stemPivot.add(propagule);
        regPart(
          propagule,
          {
            id: 'plant_seed',
            nameVi: 'Trụ mầm Thai sinh (Cây Đước)',
            systemVi: 'Giai đoạn 1 · Nảy mầm trên cây mẹ',
            detailVi: 'Hạt nảy mầm thành trụ mầm dài ngay trên cây mẹ, cắm xuống bùn ngập mặn khi thủy triều rút.'
          },
          true
        );
      } else {
        // Two split cotyledons + seed coat + emerging plumule hook
        const cotMat = vault.createUniqueMaterial('soil_terrain', {
          color: speciesId === 'bean' ? 0xeab308 : 0x92400e,
          opacity: 1,
          transparent: true
        });
        const seedGroup = new THREE.Group();
        for (const side of [-1, 1]) {
          const cot = new THREE.Mesh(
            sculptedSphere(0.16, 0.12, 0.075, segMed, 14, (v) => {
              if (v.x < 0) v.y += Math.sin(v.x * 8) * 0.02;
            }),
            cotMat
          );
          cot.position.set(0, 0.16, side * 0.065);
          cot.rotation.x = side * 0.22;
          seedGroup.add(cot);
        }
        const plumule = new THREE.Mesh(
          sculptedTube([[0, 0.14, 0], [0.04, 0.28, 0], [0.1, 0.24, 0]], 0.025, 14, 8, (t) => 1 - t * 0.45),
          stemMat
        );
        seedGroup.add(plumule);
        stemPivot.add(seedGroup);
        regPart(
          seedGroup,
          {
            id: 'plant_seed',
            nameVi: 'Hạt giống 2 lá mầm & Chồi mầm',
            systemVi: 'Giai đoạn 1 · Nảy mầm',
            detailVi: 'Hai lá mầm dự trữ tinh bột/protein; enzyme amylase phân giải tạo ATP đẩy chồi mầm vươn lên.'
          },
          true
        );
      }
    } else if (speciesId === 'bean') {
      const h = 0.62 + stageIdx * 0.46;
      const stemCurvePts: Array<[number, number, number]> = [
        [0, 0, 0],
        [0.03, h * 0.35, 0.015],
        [0.07, h * 0.72, -0.01],
        [0.11, h, 0]
      ];
      const stemMesh = new THREE.Mesh(
        sculptedTube(stemCurvePts, 0.062 + stageIdx * 0.012, 24, 14, (t) => 1 - t * 0.46),
        stemMat
      );
      stemPivot.add(stemMesh);
      regPart(
        stemMesh,
        {
          id: 'bean_stem',
          nameVi: 'Thân non & Lớp biểu bì cutin',
          systemVi: 'Tính hướng sáng dương',
          detailVi: 'Hormone Auxin tập trung ở phía khuất sáng kích thích tế bào giãn dài, uốn thân về phía ánh sáng.'
        },
        true
      );

      // Internal Vascular Bundle (Xylem + Phloem strands)
      const vascGrp = new THREE.Group();
      for (let v = 0; v < 3; v++) {
        const ang = (v / 3) * Math.PI * 2;
        const ox = Math.cos(ang) * 0.018;
        const oz = Math.sin(ang) * 0.018;
        const xStr = new THREE.Mesh(
          sculptedTube(
            stemCurvePts.map(([x, y, z]) => [x + ox, y, z + oz]),
            0.016,
            18,
            8
          ),
          xylemMat
        );
        const pStr = new THREE.Mesh(
          sculptedTube(
            stemCurvePts.map(([x, y, z]) => [x - ox * 0.9, y, z - oz * 0.9]),
            0.013,
            18,
            8
          ),
          phloemMat
        );
        vascGrp.add(xStr, pStr);
      }
      regPart(
        vascGrp,
        {
          id: 'stem_vascular',
          nameVi: 'Bó mạch Gỗ (Xylem) & Mạch Rây (Phloem)',
          systemVi: 'Vận chuyển hai chiều',
          detailVi: 'Mạch gỗ (xanh) dẫn H₂O và khoáng đi lên; mạch rây (cam) vận chuyển đường saccarozơ từ lá đi nuôi cây.'
        },
        false,
        true
      );
      stemPivot.add(vascGrp);

      // Articulated Trifoliate Compound Leaves with Petiole + Midrib + Lateral Veins
      const leafPairs = stageIdx === 1 ? 1 : stageIdx === 2 ? 3 : 4;
      for (let i = 0; i < leafPairs; i++) {
        const ly = h * (0.38 + (i / leafPairs) * 0.54);
        for (const side of [-1, 1]) {
          const leafGrp = new THREE.Group();
          leafGrp.position.set(0.05, ly, 0);
          leafGrp.rotation.y = side * 0.45 + i * 1.05;

          const petiole = new THREE.Mesh(
            sculptedTube([[0, 0, 0], [side * 0.16, 0.05, 0], [side * 0.3, 0.03, 0]], 0.016, 10, 8),
            stemMat
          );
          leafGrp.add(petiole);

          // Leaf blade sculpted with central midrib curve
          const bladeGeo = sculptedSphere(0.24, 0.018, 0.145, segMed, 12, (v) => {
            if (v.x > 0) v.z *= 1 - (v.x / 0.24) * 0.65;
            v.y += Math.abs(v.z) * 0.14; // natural V-fold along midrib
          });
          const blade = new THREE.Mesh(bladeGeo, leafMat);
          blade.position.set(side * 0.48, 0.04, 0);
          leafGrp.add(blade);

          // Midrib & lateral veins
          const midrib = new THREE.Mesh(
            sculptedTube([[side * 0.28, 0.035, 0], [side * 0.68, 0.045, 0]], 0.008, 8, 6, (t) => 1 - t * 0.7),
            veinMat
          );
          leafGrp.add(midrib);
          for (const latSide of [-1, 1]) {
            for (let lv = 0; lv < 3; lv++) {
              const bx = side * (0.36 + lv * 0.09);
              const latVein = new THREE.Mesh(
                sculptedTube([[bx, 0.04, 0], [bx + side * 0.07, 0.052, latSide * 0.09]], 0.0045, 6, 5),
                veinMat
              );
              leafGrp.add(latVein);
            }
          }

          stemPivot.add(leafGrp);
          regPart(
            leafGrp,
            {
              id: `bean_leaf_${i}_${side}`,
              nameVi: 'Lá kép có gân & Lục lạp',
              systemVi: 'Quang hợp & Thoát hơi nước',
              detailVi: 'Hệ gân lá phân phối nước từ mạch gỗ tới mô giậu giàu lục lạp thực hiện quang hợp.'
            },
            true
          );
        }
      }

      // Multi-petal Flower Cluster in Stage 3
      if (stageIdx === 3) {
        const petalMat = new THREE.MeshPhysicalMaterial({
          color: 0xfef08a,
          roughness: 0.28,
          sheen: 0.5,
          side: THREE.DoubleSide
        });
        const antherMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 });
        for (let f = 0; f < 3; f++) {
          const flGrp = new THREE.Group();
          flGrp.position.set(0.09 + (f - 1) * 0.19, h + 0.07, f === 1 ? 0.14 : -0.09);
          for (let p = 0; p < 5; p++) {
            const ang = (p / 5) * Math.PI * 2;
            const pet = new THREE.Mesh(sculptedSphere(0.085, 0.022, 0.055, 12, 8), petalMat);
            pet.position.set(Math.cos(ang) * 0.075, Math.sin(ang) * 0.02, Math.sin(ang) * 0.075);
            pet.rotation.y = -ang;
            pet.rotation.z = 0.28;
            flGrp.add(pet);
          }
          const pistil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), antherMat);
          flGrp.add(pistil);
          stemPivot.add(flGrp);
          flowerNodes.push(flGrp);
        }
      }
    } else if (speciesId === 'cactus') {
      const cHeight = 0.56 + stageIdx * 0.42;
      const bodyGeo = sculptedSphere(0.35, cHeight, 0.35, seg, 22, (v) => {
        const ang = Math.atan2(v.z, v.x);
        const rib = 1 + 0.16 * Math.cos(ang * 10);
        v.x *= rib;
        v.z *= rib;
        v.y += cHeight;
      });
      const cactusBody = new THREE.Mesh(bodyGeo, stemMat);
      stemPivot.add(cactusBody);
      regPart(
        cactusBody,
        {
          id: 'cactus_body',
          nameVi: 'Thân mọng nước 10 khía & Sáp Cutin',
          systemVi: 'Dự trữ H₂O & Quang hợp CAM',
          detailVi: 'Cấu trúc khía đàn hồi giúp thân giãn nở trữ nước khi mưa và phủ lớp sáp cutin hạn chế bốc hơi.'
        },
        true
      );

      // Internal Water Storage Vacuole Core
      const vacMat = vault.createUniqueMaterial('lipid_membrane', {
        color: 0x38bdf8,
        opacity: 0.72,
        transparent: true
      });
      const vacCore = new THREE.Mesh(sculptedSphere(0.21, cHeight * 0.78, 0.21, 20, 14), vacMat);
      vacCore.position.y = cHeight * 0.96;
      regPart(
        vacCore,
        {
          id: 'cactus_water_core',
          nameVi: 'Nhu mô trữ nước & Axit Malic (CAM)',
          systemVi: 'Cân bằng nước sa mạc',
          detailVi: 'Dự trữ nước và axit malic tổng hợp ban đêm để cấp CO₂ cho quang hợp ban ngày khi khí khổng đóng.'
        },
        false,
        true
      );
      stemPivot.add(vacCore);

      if (stageIdx >= 2) {
        const armGeo = sculptedSphere(0.18, 0.44, 0.18, segMed, 16, (v) => {
          const ang = Math.atan2(v.z, v.x);
          const rib = 1 + 0.14 * Math.cos(ang * 8);
          v.x *= rib;
          v.z *= rib;
        });
        const arm = new THREE.Mesh(armGeo, stemMat);
        arm.position.set(0.39, cHeight * 0.92, 0);
        arm.rotation.z = -0.36;
        stemPivot.add(arm);
        adaptNodes.push(arm);
      }

      // Areoles & Triplet Radiating Golden Spines along ribs
      const areoleMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
      const spineMat = vault.getMaterial('compact_bone', { color: 0xfde68a });
      const spineGroup = new THREE.Group();
      for (let sp = 0; sp < 24; sp++) {
        const ribIdx = sp % 10;
        const ang = (ribIdx / 10) * Math.PI * 2;
        const sy = 0.24 + (sp / 24) * cHeight * 1.5;
        const profileR = 0.39 * Math.sin(Math.min(Math.PI - 0.2, Math.max(0.2, (sy / (cHeight * 2)) * Math.PI)));
        const ax = Math.cos(ang) * profileR;
        const az = Math.sin(ang) * profileR;

        const areole = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), areoleMat);
        areole.position.set(ax, sy, az);
        spineGroup.add(areole);

        for (let k = -1; k <= 1; k++) {
          const spine = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.13, 6), spineMat);
          spine.position.set(ax * 1.08, sy, az * 1.08);
          spine.lookAt(Math.cos(ang + k * 0.28) * 2.2, sy + k * 0.25 + 0.12, Math.sin(ang + k * 0.28) * 2.2);
          spine.rotateX(Math.PI / 2);
          spineGroup.add(spine);
        }
      }
      stemPivot.add(spineGroup);
      adaptNodes.push(spineGroup);

      if (stageIdx === 3) {
        const flGrp = new THREE.Group();
        flGrp.position.set(0, cHeight * 2 + 0.05, 0);
        const petMat = new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.25, sheen: 0.45, side: THREE.DoubleSide });
        for (let p = 0; p < 8; p++) {
          const ang = (p / 8) * Math.PI * 2;
          const pet = new THREE.Mesh(sculptedSphere(0.11, 0.02, 0.06, 12, 8), petMat);
          pet.position.set(Math.cos(ang) * 0.1, 0.02, Math.sin(ang) * 0.1);
          pet.rotation.y = -ang;
          pet.rotation.z = 0.45;
          flGrp.add(pet);
        }
        flGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfde047 })));
        stemPivot.add(flGrp);
        flowerNodes.push(flGrp);
      }
    } else if (speciesId === 'mangrove') {
      const trunkH = 0.68 + stageIdx * 0.38;
      const trunkMat = vault.getMaterial('soil_terrain', { color: 0x78350f });
      const trunk = new THREE.Mesh(
        sculptedTube([[0, 0.22, 0], [0.05, trunkH * 0.55, 0.02], [0, trunkH, 0]], 0.088, 22, 12, (t) => 1 - t * 0.38),
        trunkMat
      );
      stemPivot.add(trunk);

      const propCount = stageIdx >= 1 ? 7 : 3;
      for (let p = 0; p < propCount; p++) {
        const ang = (p / propCount) * Math.PI * 2;
        const propPts: Array<[number, number, number]> = [
          [0, 0.45 + (p % 2) * 0.12, 0],
          [Math.cos(ang) * 0.46, 0.34, Math.sin(ang) * 0.46],
          [Math.cos(ang) * 0.84, -0.06, Math.sin(ang) * 0.84]
        ];
        const propRoot = new THREE.Mesh(sculptedTube(propPts, 0.04, 18, 10, (t) => 1 - t * 0.25), trunkMat);
        stemPivot.add(propRoot);

        const aeroTube = new THREE.Mesh(sculptedTube(propPts, 0.019, 14, 8), xylemMat);
        const aeroGrp = new THREE.Group();
        aeroGrp.add(aeroTube);
        regPart(
          aeroGrp,
          {
            id: `mangrove_aero_${p}`,
            nameVi: 'Mô khí Rễ chống & Rễ thở',
            systemVi: 'Trao đổi O₂ vùng ngập mặn',
            detailVi: 'Bì khổng trên rễ thở hút O₂ dẫn qua mô khí xốp xuống rễ chìm trong lớp bùn lầy kỵ khí.'
          },
          false,
          true
        );
        stemPivot.add(aeroGrp);
      }

      if (stageIdx >= 2) {
        const pneuGrp = new THREE.Group();
        for (let k = 0; k < 8; k++) {
          const ang = k * 0.82 + 0.35;
          const rad = 1.05 + (k % 2) * 0.25;
          const pk = new THREE.Mesh(
            sculptedTube([[Math.cos(ang) * rad, -0.04, Math.sin(ang) * rad], [Math.cos(ang) * rad, 0.36, Math.sin(ang) * rad]], 0.032, 10, 8, (t) => 1 - t * 0.4),
            trunkMat
          );
          pneuGrp.add(pk);
        }
        stemPivot.add(pneuGrp);
        adaptNodes.push(pneuGrp);
      }

      // Layered multi-leaf Mangrove canopy
      const crownGrp = new THREE.Group();
      crownGrp.position.y = trunkH + 0.14;
      const leafClusters = 10 + stageIdx * 4;
      for (let c = 0; c < leafClusters; c++) {
        const a = c * 2.39996;
        const r = 0.22 + (c / leafClusters) * 0.42;
        const leaf = new THREE.Mesh(sculptedSphere(0.24, 0.035, 0.13, 14, 10), leafMat);
        leaf.position.set(Math.cos(a) * r, (c % 3) * 0.11 - 0.08, Math.sin(a) * r);
        leaf.rotation.y = -a;
        leaf.rotation.z = 0.18;
        crownGrp.add(leaf);
      }
      stemPivot.add(crownGrp);
      regPart(
        crownGrp,
        {
          id: 'mangrove_crown',
          nameVi: 'Tán lá dày & Tuyến tiết muối',
          systemVi: 'Tiết muối & Quang hợp C3',
          detailVi: 'Lá dày mọng giữ nước ngọt và có tuyến tiết ion Na⁺/Cl⁻ thừa ra mặt dưới lá.'
        },
        true
      );
    }

    // C) HIGH-DETAIL 3D STOMATA GUARD-CELLS MODULE (Floating cutaway in X-ray)
    stomataCutawayGroup = new THREE.Group();
    stomataCutawayGroup.position.set(1.68, 1.32, 0.25);
    const guardMat = vault.getMaterial('chloroplast_membrane', { color: 0x22c55e });
    const innerWallMat = vault.getMaterial('plant_epidermis', { color: 0x86efac });
    const chloroMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.3 });

    const makeGuardCell = (sign: -1 | 1) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        sculptedTube(
          [
            [0, -0.3, 0],
            [sign * 0.12, -0.14, 0],
            [sign * 0.14, 0, 0],
            [sign * 0.12, 0.14, 0],
            [0, 0.3, 0]
          ],
          0.095,
          18,
          12,
          (t) => 0.45 + 0.55 * Math.sin(t * Math.PI)
        ),
        guardMat
      );
      g.add(body);
      // Thickened ventral pore-facing wall + chloroplasts
      const wall = new THREE.Mesh(
        sculptedTube([[0, -0.24, 0], [sign * 0.03, 0, 0], [0, 0.24, 0]], 0.03, 12, 8),
        innerWallMat
      );
      g.add(wall);
      for (let cp = 0; cp < 4; cp++) {
        const chl = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), chloroMat);
        chl.position.set(sign * 0.1, -0.15 + cp * 0.1, 0.06);
        g.add(chl);
      }
      return g;
    };

    guardCellL = makeGuardCell(-1);
    guardCellR = makeGuardCell(1);
    guardCellL.position.x = -0.09;
    guardCellR.position.x = 0.09;

    const stRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.022, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.28, metalness: 0.2 })
    );
    stomataCutawayGroup.add(guardCellL, guardCellR, stRing);
    regPart(
      stomataCutawayGroup,
      {
        id: 'plant_stomata_3d',
        nameVi: 'Lỗ Khí Khổng 3D (2 Tế bào Hạt đậu)',
        systemVi: 'Điều tiết CO₂ & Thoát hơi H₂O',
        detailVi: 'Khi tế bào hạt đậu trương nước (ion K⁺ vào), thành ngoài mỏng giãn cong làm mở khe khí khổng cho CO₂ đi vào.'
      },
      false,
      true,
      [0.45, 0.15, 0]
    );
    organismRoot.add(stomataCutawayGroup);
  }

  // ========================== ANIMAL SPECIES ==========================
  else {
    const bodyMat = vault.createUniqueMaterial(
      speciesId === 'polar_bear' ? 'skin_shell' : speciesId === 'butterfly' ? 'chitin_fungi' : 'bacterial_capsule',
      {
        color:
          speciesId === 'frog'
            ? stageIdx <= 2
              ? 0x4d7c0f
              : 0x16a34a
            : speciesId === 'butterfly'
            ? stageIdx === 2
              ? 0x65a30d
              : 0xf97316
            : speciesId === 'salmon'
            ? 0x64748b
            : 0xf8fafc,
        opacity: 1,
        transparent: true,
        roughness: speciesId === 'frog' ? 0.22 : 0.44
      }
    );
    registerClippable(bodyMat);

    const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.06, clearcoat: 1, clipShadows: true });
    const irisGoldMat = new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, roughness: 0.15, clearcoat: 0.9, clipShadows: true });
    const heartMat = vault.getMaterial('cardiac_muscle');
    const artMat = vault.getMaterial('arterial_vessel');
    const veinMat = vault.getMaterial('venous_vessel');
    const lungMat = vault.getMaterial('lung_parenchyma');
    const boneMat = vault.getMaterial('compact_bone', { color: 0xeae2d2 });
    const brainMat = vault.getMaterial('brain_cortex');
    const nerveMat = vault.getMaterial('nerve_myelin');
    const gillMat = vault.getMaterial('arterial_vessel', { color: 0xef4444 });
    const gutMat = vault.getMaterial('gastric_mucosa');
    registerClippable([eyeMat, irisGoldMat]);

    if (speciesId === 'frog') {
      if (stageIdx === 0) {
        const jellyMat = vault.createUniqueMaterial('lipid_membrane', {
          color: 0xbae6fd,
          opacity: 0.46,
          transparent: true,
          roughness: 0.08
        });
        const eggCluster = new THREE.Group();
        for (let e = 0; e < 7; e++) {
          const ang = (e / 6) * Math.PI * 2;
          const r = e === 0 ? 0 : 0.24;
          const jell = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), jellyMat);
          jell.position.set(Math.cos(ang) * r, e === 0 ? 0.08 : 0.02 * Math.sin(e * 2), Math.sin(ang) * r);
          const emb = new THREE.Mesh(sculptedSphere(0.068, 0.055, 0.06, 14, 12), eyeMat);
          emb.position.copy(jell.position);
          eggCluster.add(jell, emb);
        }
        organismRoot.add(eggCluster);
        regPart(eggCluster, {
          id: 'frog_eggs',
          nameVi: 'Ổ Trứng Bọc Nhầy (Lưỡng cư)',
          systemVi: 'Giai đoạn 1 · Phôi phát triển dưới nước',
          detailVi: 'Lớp màng gelatin bảo vệ phôi khỏi va đập cơ học, nấm thủy sinh và giữ ấm nhờ hấp thụ ánh sáng.'
        });
      } else if (stageIdx === 1 || stageIdx === 2) {
        const headBody = new THREE.Mesh(
          sculptedSphere(0.34, 0.24, 0.26, seg, 18, (v) => {
            if (v.x > 0.1) {
              v.y *= 0.85;
            }
          }),
          bodyMat
        );
        organismRoot.add(headBody);
        regPart(
          headBody,
          {
            id: 'tadpole_body',
            nameVi: stageIdx === 2 ? 'Nòng nọc mọc chân (Biến thái)' : 'Nòng nọc hô hấp mang',
            systemVi: stageIdx === 2 ? 'Chuyển từ Mang sang Phổi' : 'Đời sống hoàn toàn dưới nước',
            detailVi:
              stageIdx === 2
                ? 'Mang tiêu biến dần trong khi đôi phổi túi mở rộng — nòng nọc buộc phải ngoi lên mặt nước thở O₂!'
                : 'Hô hấp bằng mang ngoài/trong, tuần hoàn 1 vòng tim 2 ngăn giống cá và ăn tảo thủy sinh.'
          },
          true
        );

        const tailGrp = new THREE.Group();
        tailGrp.position.set(-0.24, 0, 0);
        const tailCore = new THREE.Mesh(
          sculptedTube([[0, 0, 0], [-0.45, 0.02, 0], [-0.95, 0, 0]], 0.068, 16, 10, (t) => 1 - t * 0.85),
          bodyMat
        );
        const finMembrane = new THREE.Mesh(
          extrudeShapeGeo([[0, -0.09], [-0.72, -0.22], [-0.96, 0], [-0.72, 0.22], [0, 0.09]], 0.014),
          vault.createUniqueMaterial('lipid_membrane', { color: 0x84cc16, opacity: 0.55, transparent: true })
        );
        finMembrane.position.set(-0.46, 0, 0);
        tailGrp.add(tailCore, finMembrane);
        organismRoot.add(tailGrp);
        animalTail = tailGrp;

        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), irisGoldMat);
          eye.position.set(0.22, 0.1, side * 0.15);
          const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), eyeMat);
          pupil.position.set(0.245, 0.105, side * 0.165);
          organismRoot.add(eye, pupil);

          if (stageIdx === 1) {
            // Feather external gills
            const gillFrond = new THREE.Mesh(
              sculptedTube([[0.05, 0.02, side * 0.2], [-0.08, 0.06, side * 0.32]], 0.024, 10, 8, (t) => 1 - t * 0.55),
              gillMat
            );
            organismRoot.add(gillFrond);
          } else {
            // Articulated budding hind legs
            const femur = new THREE.Mesh(
              sculptedTube([[-0.18, -0.1, side * 0.18], [-0.32, -0.16, side * 0.3], [-0.26, -0.22, side * 0.36]], 0.042, 12, 8),
              bodyMat
            );
            organismRoot.add(femur);
          }
        }

        // X-Ray Cranium, Spine, Beating Heart & Gills/Budding Lungs
        const xrGrp = new THREE.Group();
        addArticulatedVertebrae(xrGrp, [[0.14, 0.06, 0], [-0.25, 0.04, 0], [-0.9, 0.01, 0]], 12, 0.028, boneMat);
        const skullX = new THREE.Mesh(sculptedSphere(0.16, 0.11, 0.14, 14, 10), boneMat);
        skullX.position.set(0.18, 0.06, 0);
        const brainX = new THREE.Mesh(sculptedSphere(0.11, 0.075, 0.09, 12, 10), brainMat);
        brainX.position.set(0.18, 0.08, 0);
        animalHeart = new THREE.Mesh(sculptedSphere(0.085, 0.095, 0.085, 16, 12), heartMat);
        animalHeart.position.set(0.08, -0.07, 0);
        xrGrp.add(skullX, brainX, animalHeart);

        animalLungs = new THREE.Group();
        for (const side of [-1, 1]) {
          const org = new THREE.Mesh(
            sculptedSphere(0.115, 0.075, 0.075, 14, 12),
            stageIdx === 2 ? lungMat : gillMat
          );
          org.position.set(0.04, 0.04, side * 0.14);
          animalLungs.add(org);
        }
        xrGrp.add(animalLungs);
        regPart(
          xrGrp,
          {
            id: 'tadpole_xray',
            nameVi: stageIdx === 2 ? 'X-Ray: Cột sống · Phổi mới · Tim' : 'X-Ray: Sọ · Mang · Tim 2 ngăn',
            systemVi: 'Giải phẫu biến thái',
            detailVi: 'Quan sát trực tiếp sự phát triển cột sống và chuyển đổi hô hấp từ mang sang phổi.'
          },
          false,
          true
        );
        organismRoot.add(xrGrp);
      } else {
        // Adult Frog: high-precision torso, dorsal dermal folds, tympanum, golden eyes, jointed hind/fore limbs + webbed toes
        const torso = new THREE.Mesh(
          sculptedSphere(0.48, 0.25, 0.36, seg, 20, (v) => {
            if (v.y < 0) v.y *= 0.62;
            if (v.x > 0.18) {
              const t = (v.x - 0.18) / 0.3;
              v.y *= 1 - t * 0.28;
              v.z *= 1 - t * 0.35;
            }
          }),
          bodyMat
        );
        organismRoot.add(torso);
        regPart(
          torso,
          {
            id: 'frog_adult_skin',
            nameVi: 'Da Ếch ẩm & Hô hấp qua da',
            systemVi: 'Lưỡng cư trưởng thành',
            detailVi: 'Da mỏng giàu tuyến nhầy & mạng lưới mao mạch dày đặc giúp trao đổi ~50% lượng O₂ qua da.'
          },
          true
        );

        const bellyMat = vault.createUniqueMaterial('skin_shell', { color: 0xd9f99d, opacity: 1, transparent: true });
        outerShellMeshes.push(
          (() => {
            const b = new THREE.Mesh(sculptedSphere(0.38, 0.11, 0.28, 18, 12), bellyMat);
            b.position.set(0, -0.1, 0);
            organismRoot.add(b);
            return b;
          })()
        );

        for (const side of [-1, 1]) {
          // Protruding Eye + Golden Iris + Horizontal Pupil + Tympanum
          const eyeBulge = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), bodyMat);
          eyeBulge.position.set(0.32, 0.2, side * 0.18);
          const iris = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), irisGoldMat);
          iris.position.set(0.355, 0.215, side * 0.2);
          const pupil = new THREE.Mesh(sculptedSphere(0.036, 0.022, 0.042, 12, 10), eyeMat);
          pupil.position.set(0.385, 0.22, side * 0.215);
          const tympanum = new THREE.Mesh(
            new THREE.CylinderGeometry(0.055, 0.055, 0.015, 16),
            vault.getMaterial('cartilage', { color: 0x3f6212 })
          );
          tympanum.rotation.x = Math.PI / 2;
          tympanum.position.set(0.2, 0.11, side * 0.27);
          organismRoot.add(eyeBulge, iris, pupil, tympanum);

          // Jointed Hind Leg (Femur -> Tibiofibula -> Tarsus -> 3 Webbed Toes)
          const hindLeg = new THREE.Mesh(
            sculptedTube(
              [
                [-0.22, -0.02, side * 0.22],
                [-0.08, 0.05, side * 0.42],
                [-0.36, -0.08, side * 0.44],
                [-0.14, -0.16, side * 0.46]
              ],
              0.082,
              18,
              12,
              (t) => (t < 0.45 ? 1.1 : 0.72)
            ),
            bodyMat
          );
          organismRoot.add(hindLeg);
          for (let toe = -1; toe <= 1; toe++) {
            const tMesh = new THREE.Mesh(
              sculptedTube(
                [
                  [-0.14, -0.16, side * 0.46],
                  [0.02, -0.17, side * (0.48 + toe * 0.05)]
                ],
                0.018,
                8,
                6,
                (t) => 1 - t * 0.4
              ),
              bodyMat
            );
            organismRoot.add(tMesh);
          }

          // Jointed Forelimb
          const foreLeg = new THREE.Mesh(
            sculptedTube(
              [
                [0.18, -0.05, side * 0.24],
                [0.26, -0.14, side * 0.3],
                [0.34, -0.17, side * 0.25]
              ],
              0.052,
              12,
              10
            ),
            bodyMat
          );
          organismRoot.add(foreLeg);
        }

        // Full X-Ray Internal Vertebrate Skeleton + 3-Chamber Heart + Aorta + Paired Lungs + Liver
        const xrGrp = new THREE.Group();
        const skullX = new THREE.Mesh(sculptedSphere(0.18, 0.1, 0.17, 16, 12), boneMat);
        skullX.position.set(0.28, 0.08, 0);
        const brainX = new THREE.Mesh(sculptedSphere(0.12, 0.07, 0.11, 14, 10), brainMat);
        brainX.position.set(0.24, 0.09, 0);
        addArticulatedVertebrae(xrGrp, [[0.18, 0.07, 0], [-0.08, 0.06, 0], [-0.36, 0.02, 0]], 10, 0.032, boneMat);

        animalHeart = new THREE.Group();
        const vent = new THREE.Mesh(sculptedSphere(0.095, 0.11, 0.09, 18, 14), heartMat);
        const atrL = new THREE.Mesh(sculptedSphere(0.055, 0.05, 0.05, 12, 10), artMat);
        atrL.position.set(0.05, 0.08, 0.05);
        const atrR = new THREE.Mesh(sculptedSphere(0.055, 0.05, 0.05, 12, 10), veinMat);
        atrR.position.set(0.05, 0.08, -0.05);
        animalHeart.add(vent, atrL, atrR);
        animalHeart.position.set(0.12, -0.02, 0);

        animalLungs = new THREE.Group();
        for (const side of [-1, 1]) {
          const lSac = new THREE.Mesh(sculptedSphere(0.17, 0.095, 0.095, 16, 12), lungMat);
          lSac.position.set(-0.04, 0.06, side * 0.16);
          animalLungs.add(lSac);
        }
        const frogGut = new THREE.Mesh(
          sculptedTube([[-0.06, -0.06, 0.05], [-0.18, -0.08, -0.06], [-0.28, -0.04, 0]], 0.045, 14, 8),
          gutMat
        );
        xrGrp.add(skullX, brainX, animalHeart, animalLungs, frogGut);
        regPart(
          xrGrp,
          {
            id: 'frog_xray_organs',
            nameVi: 'X-Ray: Xương sọ–cột sống · Tim 3 ngăn · Phổi túi',
            systemVi: 'Giải phẫu Lưỡng cư',
            detailVi: 'Tim 3 ngăn (2 tâm nhĩ + 1 tâm thất) bơm máu pha; phổi túi vách đơn giản phối hợp hô hấp qua da.'
          },
          false,
          true,
          [0, 0.25, 0]
        );
        organismRoot.add(xrGrp);
      }
    } else if (speciesId === 'butterfly') {
      if (stageIdx === 0) {
        const eggGrp = new THREE.Group();
        const leafBase = new THREE.Mesh(sculptedSphere(0.45, 0.02, 0.28, 18, 10), vault.getMaterial('chloroplast_membrane'));
        leafBase.position.y = -0.08;
        const egg = new THREE.Mesh(
          sculptedSphere(0.14, 0.2, 0.14, 22, 16, (v) => {
            const ang = Math.atan2(v.z, v.x);
            v.x *= 1 + 0.08 * Math.cos(ang * 12);
            v.z *= 1 + 0.08 * Math.cos(ang * 12);
          }),
          new THREE.MeshPhysicalMaterial({ color: 0xfde047, roughness: 0.26, clearcoat: 0.4 })
        );
        egg.position.y = 0.09;
        eggGrp.add(leafBase, egg);
        organismRoot.add(eggGrp);
        regPart(eggGrp, {
          id: 'butterfly_egg',
          nameVi: 'Trứng Bướm có rãnh vỏ (trên lá)',
          systemVi: 'Giai đoạn 1 · Phôi côn trùng',
          detailVi: 'Vỏ chorion có gân nổi chống mất nước và lỗ vi tâm (micropyle) trao đổi khí cho phôi.'
        });
      } else if (stageIdx === 1) {
        const larvaGrp = new THREE.Group();
        const catMat = vault.createUniqueMaterial('plant_epidermis', { color: 0x65a30d, opacity: 1, transparent: true });
        const bandMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
        const headCap = new THREE.Mesh(sculptedSphere(0.13, 0.13, 0.12, 16, 12), eyeMat);
        headCap.position.set(0.38, 0.03, 0);
        larvaGrp.add(headCap);

        for (let i = 0; i < 8; i++) {
          const r = 0.135 - Math.abs(i - 3) * 0.008;
          const sx = 0.23 - i * 0.14;
          const sy = 0.04 * Math.sin(i * 0.8);
          const segMesh = new THREE.Mesh(sculptedSphere(0.11, r, r, 16, 12), catMat);
          segMesh.position.set(sx, sy, 0);
          const stripe = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, 0.015, 8, 18), bandMat);
          stripe.rotation.y = Math.PI / 2;
          stripe.position.set(sx, sy, 0);
          larvaGrp.add(segMesh, stripe);
          if (i % 2 === 1) {
            for (const side of [-1, 1]) {
              const proleg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.09, 8), catMat);
              proleg.position.set(sx, sy - r * 0.88, side * 0.06);
              larvaGrp.add(proleg);
            }
          }
        }
        regPart(
          larvaGrp,
          {
            id: 'butterfly_larva',
            nameVi: 'Sâu bướm 8 đốt & Chân giả',
            systemVi: 'Tích lũy năng lượng biến thái',
            detailVi: 'Hàm nghiền ăn lá liên tục tích trữ protein & thể mỡ để chuẩn bị hóa nhộng.'
          },
          true
        );

        const xrLarva = new THREE.Group();
        const gutTube = new THREE.Mesh(sculptedTube([[0.32, 0.02, 0], [-0.72, 0, 0]], 0.045, 16, 8), gutMat);
        const dorsalVessel = new THREE.Mesh(sculptedTube([[0.3, 0.1, 0], [-0.68, 0.08, 0]], 0.018, 14, 8), heartMat);
        xrLarva.add(gutTube, dorsalVessel);
        regPart(
          xrLarva,
          {
            id: 'larva_xray',
            nameVi: 'X-Ray: Ống tiêu hóa & Mạch lưng côn trùng',
            systemVi: 'Giải phẫu ấu trùng',
            detailVi: 'Máu bạch huyết tuần hoàn hở qua tim hình ống dọc lưng; ống tiêu hóa chiếm phần lớn khoang thân.'
          },
          false,
          true
        );
        organismRoot.add(larvaGrp, xrLarva);
      } else if (stageIdx === 2) {
        const coc = new THREE.Mesh(
          sculptedSphere(0.19, 0.4, 0.19, seg, 18, (v) => {
            if (v.y < -0.1) v.x *= 0.65;
            if (v.y < -0.1) v.z *= 0.65;
          }),
          bodyMat
        );
        const goldRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.185, 0.012, 8, 24),
          new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.65, roughness: 0.25 })
        );
        goldRing.rotation.x = Math.PI / 2;
        goldRing.position.y = 0.08;
        organismRoot.add(coc, goldRing);
        regPart(
          coc,
          {
            id: 'butterfly_pupa',
            nameVi: 'Nhộng trong kén (Biến thái hoàn toàn)',
            systemVi: 'Tái cấu trúc mô bằng đĩa phôi mầm',
            detailVi: 'Các đĩa phôi mầm tái tổ chức tế bào thành cánh có gân, mắt kép và vòi hút mật.'
          },
          true
        );
      } else {
        // Adult Butterfly: Head (compound eyes, antennae, proboscis), 3-part thorax, segmented abdomen, sculpted veined wings!
        const thorax = new THREE.Mesh(sculptedSphere(0.15, 0.09, 0.095, 18, 14), eyeMat);
        const head = new THREE.Mesh(sculptedSphere(0.085, 0.08, 0.085, 16, 12), eyeMat);
        head.position.set(0.19, 0.03, 0);
        const abdomen = new THREE.Mesh(
          sculptedTube([[0, 0, 0], [-0.22, -0.02, 0], [-0.46, -0.01, 0]], 0.068, 16, 12, (t) => 0.8 + 0.35 * Math.sin(t * Math.PI)),
          eyeMat
        );
        organismRoot.add(thorax, head, abdomen);

        for (const side of [-1, 1]) {
          const compEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.2 }));
          compEye.position.set(0.21, 0.04, side * 0.062);
          const ant = new THREE.Mesh(
            sculptedTube([[0.23, 0.07, side * 0.03], [0.36, 0.2, side * 0.14], [0.44, 0.26, side * 0.2]], 0.008, 12, 6),
            eyeMat
          );
          const antClub = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), eyeMat);
          antClub.position.set(0.44, 0.26, side * 0.2);
          organismRoot.add(compEye, ant, antClub);
        }
        // Coiled proboscis
        const proboscis = new THREE.Mesh(
          new THREE.TorusGeometry(0.035, 0.007, 8, 16, Math.PI * 1.45),
          eyeMat
        );
        proboscis.position.set(0.26, -0.02, 0);
        organismRoot.add(proboscis);

        // Sculpted Forewing + Hindwing with raised black venation & iridescent ocelli
        const wMat = new THREE.MeshPhysicalMaterial({
          color: 0xf97316,
          roughness: 0.24,
          metalness: 0.18,
          clearcoat: 0.65,
          sheen: 0.55,
          sheenColor: new THREE.Color(0xfef08a),
          side: THREE.DoubleSide,
          clipShadows: true
        });
        const veinWingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, side: THREE.DoubleSide });
        const spotMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.25 });
        registerClippable([wMat, veinWingMat, spotMat]);

        const buildWingHalf = (sign: -1 | 1) => {
          const wGrp = new THREE.Group();
          const foreShape = extrudeShapeGeo(
            [
              [0, 0],
              [0.34, 0.56],
              [0.64, 0.42],
              [0.52, 0.06],
              [0.06, -0.06]
            ],
            0.012
          );
          const hindShape = extrudeShapeGeo(
            [
              [0, -0.04],
              [0.44, 0.02],
              [0.4, -0.34],
              [0.14, -0.48],
              [-0.08, -0.26]
            ],
            0.012
          );
          const fore = new THREE.Mesh(foreShape, wMat);
          fore.position.set(0.04, 0.24, 0);
          const hind = new THREE.Mesh(hindShape, wMat);
          hind.position.set(-0.14, -0.18, 0);
          wGrp.add(fore, hind);

          // Wing veins + glowing blue ocellus spot
          for (let v = 0; v < 4; v++) {
            const vy = 0.1 + v * 0.12;
            const vein = new THREE.Mesh(
              sculptedTube([[0, 0.02, 0.012], [0.22 + v * 0.06, vy, 0.012]], 0.008, 8, 6),
              veinWingMat
            );
            wGrp.add(vein);
          }
          const spot = new THREE.Mesh(new THREE.CircleGeometry(0.065, 16), spotMat);
          spot.position.set(0.24, 0.34, 0.015);
          wGrp.add(spot);

          wGrp.rotation.x = Math.PI / 2;
          wGrp.position.set(0.02, 0.04, sign * 0.08);
          if (sign === -1) wGrp.scale.y = -1;
          return wGrp;
        };

        wingL = buildWingHalf(1);
        wingR = buildWingHalf(-1);
        organismRoot.add(wingL, wingR);

        regPart(
          organismRoot,
          {
            id: 'butterfly_adult',
            nameVi: 'Bướm trưởng thành (Cánh có gân & Vòi hút mật)',
            systemVi: 'Hô hấp ống khí & Thụ phấn',
            detailVi: 'Cánh mang vảy kitin óng ánh và hệ ống khí (trachea) cấp O₂ trực tiếp tới cơ ngực đập cánh.'
          },
          true
        );

        // X-Ray Tracheal Respiratory Tree + Dorsal Heart
        const xrBGrp = new THREE.Group();
        const tracheaMat = vault.getMaterial('cartilage', { color: 0x38bdf8 });
        const dorsalH = new THREE.Mesh(sculptedTube([[0.12, 0.04, 0], [-0.42, 0.02, 0]], 0.02, 14, 8), heartMat);
        xrBGrp.add(dorsalH);
        for (const side of [-1, 1]) {
          const trach = new THREE.Mesh(
            sculptedTube([[0.05, 0, side * 0.05], [-0.15, 0, side * 0.06], [-0.36, 0, side * 0.04]], 0.012, 12, 6),
            tracheaMat
          );
          xrBGrp.add(trach);
        }
        regPart(
          xrBGrp,
          {
            id: 'butterfly_xray',
            nameVi: 'X-Ray: Hệ Ống khí (Trachea) & Tim hình ống',
            systemVi: 'Hô hấp côn trùng',
            detailVi: 'Lỗ thở hai bên thân dẫn khí qua mạng ống khí phân nhánh siêu nhỏ tới từng sợi cơ bay.'
          },
          false,
          true
        );
        organismRoot.add(xrBGrp);
      }
    } else if (speciesId === 'salmon') {
      const sScale = 0.45 + stageIdx * 0.21;
      const bodyGeo = sculptedSphere(1.08 * sScale, 0.33 * sScale, 0.22 * sScale, seg, 20, (v) => {
        if (v.x < -0.2 * sScale) {
          const t = (-v.x - 0.2 * sScale) / (0.88 * sScale);
          v.y *= 1 - t * 0.72;
          v.z *= 1 - t * 0.7;
        }
        if (v.x > 0.55 * sScale) {
          const t = (v.x - 0.55 * sScale) / (0.53 * sScale);
          v.y *= 1 - t * 0.45;
          v.z *= 1 - t * 0.52;
        }
      });
      const salmonMesh = new THREE.Mesh(bodyGeo, bodyMat);
      organismRoot.add(salmonMesh);
      regPart(
        salmonMesh,
        {
          id: 'salmon_body',
          nameVi: 'Cá Hồi (Thân thuôn & Vảy láng thủy động)',
          systemVi: 'Điều hòa áp suất thẩm thấu',
          detailVi: 'Chủ động chuyển đổi bơm ion qua mang từ thải muối ở đại dương sang giữ muối ở suối ngọt.'
        },
        true
      );

      // Fins: Forked Caudal + Dorsal + Adipose + Pectoral
      const finMat = vault.createUniqueMaterial('skin_shell', { color: 0x94a3b8, opacity: 0.9, transparent: true });
      const tailGeo = extrudeShapeGeo([[0, 0], [-0.36 * sScale, 0.36 * sScale], [-0.22 * sScale, 0], [-0.36 * sScale, -0.36 * sScale]], 0.018);
      animalTail = new THREE.Mesh(tailGeo, finMat);
      animalTail.position.set(-1.12 * sScale, 0, 0);
      const dorsalFin = new THREE.Mesh(extrudeShapeGeo([[-0.18 * sScale, 0], [0.05 * sScale, 0.28 * sScale], [0.24 * sScale, 0]], 0.018), finMat);
      dorsalFin.position.set(0.02 * sScale, 0.36 * sScale, 0);
      const adiposeFin = new THREE.Mesh(extrudeShapeGeo([[-0.08 * sScale, 0], [0.02 * sScale, 0.12 * sScale], [0.1 * sScale, 0]], 0.014), finMat);
      adiposeFin.position.set(-0.56 * sScale, 0.22 * sScale, 0);
      organismRoot.add(animalTail, dorsalFin, adiposeFin);

      for (const side of [-1, 1]) {
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.058 * sScale, 14, 12), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.2 }));
        iris.position.set(0.76 * sScale, 0.08 * sScale, side * 0.13 * sScale);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036 * sScale, 10, 8), eyeMat);
        pupil.position.set(0.77 * sScale, 0.08 * sScale, side * 0.155 * sScale);
        const pectFin = new THREE.Mesh(extrudeShapeGeo([[0, 0], [-0.22 * sScale, -0.1 * sScale], [-0.14 * sScale, 0.06 * sScale]], 0.012), finMat);
        pectFin.position.set(0.32 * sScale, -0.12 * sScale, side * 0.18 * sScale);
        pectFin.rotation.y = side * 0.45;
        organismRoot.add(iris, pupil, pectFin);
      }

      // Full X-Ray Skeleton + 2-Chamber Heart + 4 Gill Arches + 2-Chamber Swim Bladder
      const xrGrp = new THREE.Group();
      const fishSkull = new THREE.Mesh(sculptedSphere(0.24 * sScale, 0.16 * sScale, 0.13 * sScale, 16, 12), boneMat);
      fishSkull.position.set(0.74 * sScale, 0.04 * sScale, 0);
      addArticulatedVertebrae(
        xrGrp,
        [
          [0.54 * sScale, 0.06 * sScale, 0],
          [0, 0.08 * sScale, 0],
          [-0.95 * sScale, 0.01 * sScale, 0]
        ],
        18,
        0.024 * sScale,
        boneMat
      );
      for (let r = 0; r < 8; r++) {
        const rx = (0.35 - r * 0.09) * sScale;
        for (const side of [-1, 1]) {
          const rib = new THREE.Mesh(
            sculptedTube([[rx, 0.07 * sScale, side * 0.02 * sScale], [rx - 0.04 * sScale, -0.16 * sScale, side * 0.11 * sScale]], 0.008 * sScale, 8, 6),
            boneMat
          );
          xrGrp.add(rib);
        }
      }

      animalHeart = new THREE.Mesh(sculptedSphere(0.11 * sScale, 0.1 * sScale, 0.1 * sScale, 16, 12), heartMat);
      animalHeart.position.set(0.45 * sScale, -0.12 * sScale, 0);
      const sb = new THREE.Mesh(
        sculptedSphere(0.36 * sScale, 0.1 * sScale, 0.1 * sScale, 18, 12),
        vault.createUniqueMaterial('lipid_membrane', { color: 0xe0f2fe, opacity: 0.8, transparent: true })
      );
      sb.position.set(-0.04 * sScale, 0.09 * sScale, 0);

      animalLungs = new THREE.Group();
      for (let g = 0; g < 4; g++) {
        for (const side of [-1, 1]) {
          const gArc = new THREE.Mesh(
            new THREE.TorusGeometry(0.12 * sScale, 0.014 * sScale, 8, 16, Math.PI * 0.85),
            gillMat
          );
          gArc.position.set((0.46 + g * 0.045) * sScale, 0.01, side * 0.11 * sScale);
          gArc.rotation.z = -Math.PI * 0.42;
          animalLungs.add(gArc);
        }
      }
      xrGrp.add(fishSkull, animalHeart, sb, animalLungs);
      regPart(
        xrGrp,
        {
          id: 'salmon_xray',
          nameVi: 'X-Ray: Xương sống · 4 Đôi Cung Mang · Tim 2 ngăn · Bong bóng hơi',
          systemVi: 'Hô hấp ngược dòng & Thủy tĩnh',
          detailVi: 'Máu chảy ngược chiều dòng nước qua 4 đôi cung mang thu >80% O₂ hòa tan; bong bóng hơi giữ độ sâu.'
        },
        false,
        true,
        [0, 0.25, 0]
      );
      organismRoot.add(xrGrp);
    } else if (speciesId === 'polar_bear') {
      const pScale = 0.5 + stageIdx * 0.18;
      const furBody = new THREE.Mesh(
        sculptedSphere(0.72 * pScale, 0.44 * pScale, 0.37 * pScale, seg, 20, (v) => {
          if (v.x > 0.1) v.y += 0.06 * pScale; // Ursus shoulder hump
        }),
        bodyMat
      );
      const neck = new THREE.Mesh(
        sculptedTube([[0.48 * pScale, 0.14 * pScale, 0], [0.74 * pScale, 0.24 * pScale, 0]], 0.22 * pScale, 12, 12),
        bodyMat
      );
      const head = new THREE.Mesh(
        sculptedSphere(0.28 * pScale, 0.21 * pScale, 0.21 * pScale, 20, 14, (v) => {
          if (v.x > 0.08) {
            const t = (v.x - 0.08) / (0.2 * pScale);
            v.y *= 1 - t * 0.28;
            v.z *= 1 - t * 0.34;
          }
        }),
        bodyMat
      );
      head.position.set(0.8 * pScale, 0.26 * pScale, 0);
      const nosePad = new THREE.Mesh(new THREE.SphereGeometry(0.055 * pScale, 12, 10), eyeMat);
      nosePad.position.set(1.06 * pScale, 0.24 * pScale, 0);
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.09 * pScale, 10, 8), bodyMat);
      tail.position.set(-0.72 * pScale, 0.12 * pScale, 0);
      organismRoot.add(furBody, neck, head, nosePad, tail);

      const clawMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068 * pScale, 12, 10), bodyMat);
        ear.position.set(0.68 * pScale, 0.44 * pScale, side * 0.15 * pScale);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032 * pScale, 10, 8), eyeMat);
        eye.position.set(0.92 * pScale, 0.32 * pScale, side * 0.12 * pScale);
        const legF = new THREE.Mesh(
          sculptedTube([[0.34 * pScale, -0.08 * pScale, side * 0.22 * pScale], [0.36 * pScale, -0.52 * pScale, side * 0.22 * pScale]], 0.13 * pScale, 12, 12, (t) => 1.05 - t * 0.18),
          bodyMat
        );
        const pawF = new THREE.Mesh(sculptedSphere(0.16 * pScale, 0.065 * pScale, 0.14 * pScale, 14, 10), bodyMat);
        pawF.position.set(0.41 * pScale, -0.52 * pScale, side * 0.22 * pScale);
        const legB = new THREE.Mesh(
          sculptedTube([[-0.38 * pScale, -0.06 * pScale, side * 0.23 * pScale], [-0.42 * pScale, -0.52 * pScale, side * 0.23 * pScale]], 0.14 * pScale, 12, 12, (t) => 1.1 - t * 0.2),
          bodyMat
        );
        const pawB = new THREE.Mesh(sculptedSphere(0.17 * pScale, 0.065 * pScale, 0.14 * pScale, 14, 10), bodyMat);
        pawB.position.set(-0.37 * pScale, -0.52 * pScale, side * 0.23 * pScale);
        organismRoot.add(ear, eye, legF, pawF, legB, pawB);

        for (let cl = -1; cl <= 1; cl++) {
          const cf = new THREE.Mesh(new THREE.ConeGeometry(0.015 * pScale, 0.055 * pScale, 6), clawMat);
          cf.rotation.z = -Math.PI / 2;
          cf.position.set(0.55 * pScale, -0.54 * pScale, side * 0.22 * pScale + cl * 0.045 * pScale);
          organismRoot.add(cf);
        }
      }

      regPart(
        furBody,
        {
          id: 'polar_bear_fur',
          nameVi: 'Bộ lông trắng rỗng & Lớp mỡ cách nhiệt dày',
          systemVi: 'Thích nghi hàn đới đẳng nhiệt',
          detailVi: 'Sợi lông rỗng tán xạ ánh sáng tạo màu ngụy trang tuyết trắng, kết hợp lớp mỡ ~10 cm giữ thân nhiệt 37°C.'
        },
        true
      );

      const xrGrp = new THREE.Group();
      const skullX = new THREE.Mesh(sculptedSphere(0.22 * pScale, 0.14 * pScale, 0.15 * pScale, 16, 12), boneMat);
      skullX.position.set(0.76 * pScale, 0.25 * pScale, 0);
      addArticulatedVertebrae(
        xrGrp,
        [
          [0.58 * pScale, 0.24 * pScale, 0],
          [0.15 * pScale, 0.26 * pScale, 0],
          [-0.56 * pScale, 0.15 * pScale, 0]
        ],
        14,
        0.045 * pScale,
        boneMat
      );
      for (let r = 0; r < 6; r++) {
        const rx = (0.34 - r * 0.085) * pScale;
        for (const side of [-1, 1]) {
          const rib = new THREE.Mesh(
            sculptedTube([[rx, 0.22 * pScale, side * 0.04 * pScale], [rx, 0.04 * pScale, side * 0.24 * pScale], [rx, -0.14 * pScale, side * 0.08 * pScale]], 0.015 * pScale, 10, 6),
            boneMat
          );
          xrGrp.add(rib);
        }
      }
      animalHeart = new THREE.Mesh(sculptedSphere(0.14 * pScale, 0.17 * pScale, 0.13 * pScale, 16, 12), heartMat);
      animalHeart.position.set(0.28 * pScale, -0.02 * pScale, 0);
      animalLungs = new THREE.Group();
      for (const side of [-1, 1]) {
        const pl = new THREE.Mesh(sculptedSphere(0.22 * pScale, 0.14 * pScale, 0.11 * pScale, 16, 12), lungMat);
        pl.position.set(0.14 * pScale, 0.1 * pScale, side * 0.16 * pScale);
        animalLungs.add(pl);
      }
      xrGrp.add(skullX, animalHeart, animalLungs);
      regPart(
        xrGrp,
        {
          id: 'polar_bear_xray',
          nameVi: 'X-Ray: Bộ xương Thú · Tim 4 ngăn · Phổi phế nang',
          systemVi: 'Điều hòa nhịp tim khi ngủ đông',
          detailVi: 'Tim 4 ngăn tách máu hoàn toàn giúp duy trì đẳng nhiệt 37°C và hạ nhịp khi ngủ đông tiết kiệm ATP.'
        },
        false,
        true,
        [0, 0.3, 0]
      );
      organismRoot.add(xrGrp);
    }
  }

  // -----------------------------------------------------------------------
  // 3. INTERACTIVE SCULPTED FOOD / PREDATOR 3D TARGETS GROUP
  // -----------------------------------------------------------------------
  const targetsGroup = new THREE.Group();
  root.add(targetsGroup);

  const foodMat = new THREE.MeshPhysicalMaterial({
    color: 0x4ade80,
    emissive: 0x16a34a,
    emissiveIntensity: 0.4,
    roughness: 0.2,
    clearcoat: 0.75
  });
  const predMat = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e,
    emissive: 0xbe123c,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    clearcoat: 0.5
  });
  const targetPoolGroups = new Map<number, THREE.Group>();

  const buildTargetMesh = (kind: 'food' | 'predator' | 'pollinator'): THREE.Group => {
    const g = new THREE.Group();
    if (kind === 'food') {
      const body = new THREE.Mesh(sculptedSphere(0.13, 0.08, 0.09, 14, 10), foodMat);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 8), foodMat);
      tail.rotation.z = Math.PI / 2;
      tail.position.x = -0.14;
      g.add(body, tail);
    } else {
      const body = new THREE.Mesh(sculptedSphere(0.24, 0.13, 0.12, 16, 12), predMat);
      const fin = new THREE.Mesh(extrudeShapeGeo([[0, 0], [-0.14, 0.2], [0.1, 0]], 0.02), predMat);
      fin.position.set(0, 0.16, 0);
      g.add(body, fin);
    }
    return g;
  };

  // Helper queries matching HumanAnatomyAtlasStudio ergonomics
  const getWorldBoxForPart = (partId: string): THREE.Box3 => {
    const out = new THREE.Box3();
    const objs = partObjectsMap.get(partId);
    if (!objs) return out;
    root.updateWorldMatrix(true, true);
    for (const o of objs) {
      if (!o.visible) continue;
      out.expandByObject(o);
    }
    return out;
  };

  const getFullSpecimenBox = (): THREE.Box3 => {
    root.updateWorldMatrix(true, true);
    const b = new THREE.Box3();
    b.expandByObject(organismRoot);
    if (b.isEmpty()) b.set(new THREE.Vector3(-1.5, -0.5, -1.5), new THREE.Vector3(1.5, 1.8, 1.5));
    return b;
  };

  const pickPartAtRay = (
    raycaster: THREE.Raycaster
  ): { partId: string; point: THREE.Vector3; distance: number } | null => {
    const visibleInteractables = interactables.filter((o) => {
      let cur: THREE.Object3D | null = o;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    });
    const hits = raycaster.intersectObjects(visibleInteractables, true);
    for (const h of hits) {
      let cur: THREE.Object3D | null = h.object;
      let partId: string | undefined;
      while (cur && !partId) {
        if (cur.userData?.roleplayPartId) partId = String(cur.userData.roleplayPartId);
        cur = cur.parent;
      }
      if (partId) {
        return { partId, point: h.point.clone(), distance: h.distance };
      }
    }
    return null;
  };

  // -----------------------------------------------------------------------
  // 4. REAL-TIME ANIMATION & STATE APPLICATOR
  // -----------------------------------------------------------------------
  const update = (
    st: Roleplay3DState,
    targets: Array<{
      id: number;
      kind: 'food' | 'predator' | 'pollinator';
      x: number;
      y: number;
      z: number;
      vx: number;
      vz: number;
    }>,
    elapsed: number
  ) => {
    // 1. Cross-section WebGL Clipping Plane update
    const axis = st.clipAxis ?? 'none';
    if (axis !== 'none') {
      const params = computeAnatomyClipPlaneParams(
        axis,
        st.clipOffset ?? 0,
        [-2.2, -1.0, -2.2],
        [2.2, 2.2, 2.2],
        Boolean(st.clipFlip)
      );
      if (params) {
        clipPlane.normal.set(params.normal[0], params.normal[1], params.normal[2]);
        clipPlane.constant = params.constant;
        clipGuideMesh.visible = true;
        if (axis === 'sagittal') {
          clipGuideMesh.rotation.set(0, Math.PI / 2, 0);
          clipGuideMesh.position.set(params.normal[0] < 0 ? params.constant : -params.constant, 0.55, 0);
        } else if (axis === 'coronal') {
          clipGuideMesh.rotation.set(0, 0, 0);
          clipGuideMesh.position.set(0, 0.55, params.normal[2] < 0 ? params.constant : -params.constant);
        } else {
          clipGuideMesh.rotation.set(Math.PI / 2, 0, 0);
          clipGuideMesh.position.set(0, params.normal[1] < 0 ? params.constant : -params.constant, 0);
        }
      }
    } else {
      clipGuideMesh.visible = false;
    }

    for (const mat of clippableMaterials) {
      const m = mat as THREE.Material & { clippingPlanes: THREE.Plane[] | null };
      if (axis !== 'none') {
        m.clippingPlanes = [clipPlane];
      } else if (m.clippingPlanes && m.clippingPlanes.length > 0) {
        m.clippingPlanes = null;
      }
    }

    // 2. X-Ray translucency & internal organ reveal
    for (const m of outerShellMeshes) {
      const mat = m.material as THREE.MeshPhysicalMaterial;
      if (!mat) continue;
      if (st.xrayMode) {
        mat.transparent = true;
        mat.opacity = m === habitatFloor ? 0.2 : st.hidingCamo ? 0.14 : 0.22;
        mat.depthWrite = false;
      } else {
        const origOp = Number(mat.userData.__origOpacity ?? 1);
        mat.opacity = st.hidingCamo && m !== habitatFloor ? 0.42 : origOp;
        mat.transparent = Boolean(mat.userData.__origTransparent) || mat.opacity < 0.99;
        mat.depthWrite = mat.opacity > 0.72;
      }
    }

    for (const xg of xrayInternalGroups) {
      xg.visible = st.xrayMode;
    }

    // 3. Explode offset
    const exp = st.explode ?? 0;
    for (const item of explodeTargets) {
      item.obj.position.copy(item.basePos).addScaledVector(item.dir, exp);
    }

    // 4. Hover / Selection Highlight Feedback
    for (const { mesh, partId } of trackedHighlightMeshes) {
      const m = mesh.material as THREE.MeshPhysicalMaterial;
      if (!m || !m.emissive) continue;
      const isSelected = Boolean(st.selectedPartId && st.selectedPartId === partId);
      const isHovered = Boolean(st.hoveredPartId && st.hoveredPartId === partId);
      if (isSelected) {
        m.emissive.setHex(0x14b8a6);
        m.emissiveIntensity = 0.28 + Math.sin(elapsed * 4.5) * 0.08;
      } else if (isHovered) {
        m.emissive.setHex(0x38bdf8);
        m.emissiveIntensity = 0.2;
      } else {
        m.emissive.setHex(Number(m.userData.__origEmissiveHex ?? 0x000000));
        m.emissiveIntensity = Number(m.userData.__origEmissiveInt ?? 0);
      }
    }

    if (st.domain === 'plant') {
      const growth = 0.74 + st.stageIdx * 0.18 + (st.stageProgress / 100) * 0.14;
      if (rootDepthScaleGroup) {
        const rScale = 0.65 + (st.rootAlloc / 100) * 0.75;
        rootDepthScaleGroup.scale.set(rScale, rScale, rScale);
      }
      if (stemPivot) {
        const sScale = growth * (0.78 + ((100 - st.rootAlloc) / 100) * 0.45);
        stemPivot.scale.setScalar(sScale);
        const targetLean = st.speciesId === 'bean' && st.isDaytime ? -0.14 : Math.sin(elapsed * 1.4) * 0.03;
        stemPivot.rotation.z = THREE.MathUtils.lerp(stemPivot.rotation.z, targetLean, 0.08);
      }
      if (stomataCutawayGroup && guardCellL && guardCellR) {
        stomataCutawayGroup.visible = st.xrayMode;
        const gap = st.stomataOpen ? 0.14 : 0.065;
        guardCellL.position.x = THREE.MathUtils.lerp(guardCellL.position.x, -gap, 0.15);
        guardCellR.position.x = THREE.MathUtils.lerp(guardCellR.position.x, gap, 0.15);
      }
      for (const fl of flowerNodes) {
        fl.scale.setScalar(st.pollinated ? 1.28 : 1 + 0.06 * Math.sin(elapsed * 3));
      }
      for (const ad of adaptNodes) {
        ad.scale.setScalar(st.morphAdapted ? 1.18 : 1);
      }
    } else {
      organismRoot.position.set(st.playerWorldPos.x, st.playerWorldPos.y, st.playerWorldPos.z);
      organismRoot.rotation.y = st.facingYaw;

      if (animalHeart) {
        const b = Math.pow(Math.max(0, Math.sin(elapsed * 4.5)), 5);
        animalHeart.scale.setScalar(1 + b * 0.15);
      }
      if (animalLungs) {
        animalLungs.scale.setScalar(1 + 0.085 * Math.sin(elapsed * 2.6));
      }
      if (animalTail) {
        animalTail.rotation.y = Math.sin(elapsed * 9) * 0.34;
      }
      if (wingL && wingR) {
        const flap = Math.sin(elapsed * 14) * 0.56;
        wingL.rotation.x = Math.PI / 2 - flap;
        wingR.rotation.x = Math.PI / 2 + flap;
      }

      const activeIds = new Set<number>();
      for (const tg of targets) {
        activeIds.add(tg.id);
        let g = targetPoolGroups.get(tg.id);
        if (!g) {
          g = buildTargetMesh(tg.kind);
          targetsGroup.add(g);
          targetPoolGroups.set(tg.id, g);
        }
        g.position.set(tg.x, tg.y, tg.z);
        g.rotation.y = elapsed * (tg.kind === 'food' ? 1.8 : 0.9);
      }
      for (const [id, g] of targetPoolGroups.entries()) {
        if (!activeIds.has(id)) {
          targetsGroup.remove(g);
          g.traverse((ch) => {
            if (ch instanceof THREE.Mesh) ch.geometry.dispose();
          });
          targetPoolGroups.delete(id);
        }
      }
    }
  };

  return {
    root,
    habitatFloor,
    organismRoot,
    targetsGroup,
    interactables,
    partMetaMap,
    waterLineY,
    clipPlane,
    getWorldBoxForPart,
    getFullSpecimenBox,
    pickPartAtRay,
    update
  };
}
