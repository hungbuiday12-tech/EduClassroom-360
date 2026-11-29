import * as THREE from 'three';
import { BioMaterialVault } from './bioMaterials';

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
}

export interface Roleplay3DBundle {
  root: THREE.Group;
  habitatFloor: THREE.Object3D;
  organismRoot: THREE.Group;
  targetsGroup: THREE.Group;
  interactables: THREE.Object3D[];
  partMetaMap: Map<string, RoleplayPartMetadata>;
  waterLineY: number;
  update: (
    state: Roleplay3DState,
    targets: Array<{ id: number; kind: 'food' | 'predator' | 'pollinator'; x: number; y: number; z: number; vx: number; vz: number }>,
    elapsed: number
  ) => void;
}

function sculptedSphere(
  rx: number,
  ry: number,
  rz: number,
  segW = 20,
  segH = 14,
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
  tubSeg = 22,
  radSeg = 10,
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

function extrudeShapeGeo(points: Array<[number, number]>, depth = 0.03): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.3,
    bevelSize: depth * 0.25,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function buildRoleplay3DScene(
  speciesId: RoleplaySpeciesId,
  stageIdx: number,
  vault: BioMaterialVault,
  isLowEnd: boolean
): Roleplay3DBundle {
  const root = new THREE.Group();
  root.name = `roleplay_3d_${speciesId}_s${stageIdx}`;

  const seg = isLowEnd ? 14 : 22;
  const partMetaMap = new Map<string, RoleplayPartMetadata>();
  const interactables: THREE.Object3D[] = [];
  const outerShellMeshes: THREE.Mesh[] = [];
  const xrayInternalGroups: THREE.Object3D[] = [];

  const regPart = (
    obj: THREE.Object3D,
    meta: RoleplayPartMetadata,
    isOuter = false,
    isXrayOnly = false
  ) => {
    partMetaMap.set(meta.id, meta);
    obj.userData.roleplayPartId = meta.id;
    obj.traverse((ch) => {
      ch.userData.roleplayPartId = meta.id;
      if (ch instanceof THREE.Mesh) {
        ch.castShadow = !isLowEnd;
        ch.receiveShadow = true;
        if (isOuter) {
          const m = ch.material as THREE.MeshPhysicalMaterial;
          if (m && m.userData.__origOpacity === undefined) {
            m.userData.__origOpacity = m.opacity;
            m.userData.__origTransparent = m.transparent;
          }
          outerShellMeshes.push(ch);
        }
      }
    });
    if (isXrayOnly) xrayInternalGroups.push(obj);
    interactables.push(obj);
  };

  // -----------------------------------------------------------------------
  // 1. BIOME HABITAT DIORAMA BASE (Soil / Desert / Tidal Mud / Lake / Ice)
  // -----------------------------------------------------------------------
  const diorama = new THREE.Group();
  root.add(diorama);

  let waterLineY = -0.05;
  let habitatFloor: THREE.Object3D;

  const isAquatic = speciesId === 'frog' || speciesId === 'salmon';
  const isTidal = speciesId === 'mangrove';
  const isArctic = speciesId === 'polar_bear';
  const isDesert = speciesId === 'cactus';

  // Pedestal platter ring
  const platterMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.35,
  });
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.55, 0.16, 48), platterMat);
  platter.position.y = -1.25;
  platter.receiveShadow = true;
  diorama.add(platter);

  const rimGlow = new THREE.Mesh(
    new THREE.TorusGeometry(3.36, 0.025, 10, 64),
    new THREE.MeshStandardMaterial({
      color: isAquatic ? 0x38bdf8 : isDesert ? 0xf59e0b : isArctic ? 0xbae6fd : 0x10b981,
      roughness: 0.25,
      metalness: 0.4,
    })
  );
  rimGlow.rotation.x = Math.PI / 2;
  rimGlow.position.y = -1.17;
  diorama.add(rimGlow);

  if (isAquatic) {
    waterLineY = 0.48;
    // Rocky benthic floor
    const bedMat = vault.createUniqueMaterial('soil_terrain', {
      color: speciesId === 'salmon' ? 0x475569 : 0x3f2e21,
      roughness: 0.92,
    });
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.25, 0.48, 36), bedMat);
    bed.position.y = -0.94;
    bed.receiveShadow = true;
    diorama.add(bed);
    habitatFloor = bed;

    // River pebbles & aquatic plants
    const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
    for (let i = 0; i < 14; i++) {
      const ang = i * 1.37;
      const rad = 0.7 + (i % 4) * 0.55;
      const peb = new THREE.Mesh(sculptedSphere(0.16, 0.09, 0.13, 10, 8), pebbleMat);
      peb.position.set(Math.cos(ang) * rad, -0.68, Math.sin(ang) * rad);
      peb.rotation.y = ang;
      diorama.add(peb);
    }

    // Translucent water volume
    const waterVolMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0x0ea5e9,
      opacity: 0.22,
      transparent: true,
      roughness: 0.12,
      side: THREE.DoubleSide,
    });
    const waterVol = new THREE.Mesh(new THREE.CylinderGeometry(3.14, 3.14, 1.18, 40), waterVolMat);
    waterVol.position.y = -0.11;
    diorama.add(waterVol);

    // Specular water surface disc
    const waterSurfMat = vault.createUniqueMaterial('lipid_membrane', {
      color: 0x38bdf8,
      opacity: 0.34,
      transparent: true,
      roughness: 0.08,
      side: THREE.DoubleSide,
    });
    const waterSurf = new THREE.Mesh(new THREE.CircleGeometry(3.14, 40), waterSurfMat);
    waterSurf.rotation.x = -Math.PI / 2;
    waterSurf.position.y = waterLineY;
    diorama.add(waterSurf);

    // For frog: dry mossy shore rock on left-back so frog stage 4 can climb onto land
    if (speciesId === 'frog') {
      const rockMat = vault.createUniqueMaterial('soil_terrain', { color: 0x365314, roughness: 0.85 });
      const bank = new THREE.Mesh(sculptedSphere(1.15, 0.62, 0.92, 16, 12), rockMat);
      bank.position.set(-1.65, 0.18, -1.15);
      diorama.add(bank);
      const lilyMat = vault.getMaterial('chloroplast_membrane', { color: 0x16a34a });
      const lily = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.44, 0.03, 24), lilyMat);
      lily.position.set(1.35, waterLineY + 0.02, 0.72);
      diorama.add(lily);
    }
  } else {
    // Terrestrial soil / desert / mud / Arctic sea-ice strata (translucent cutaway in X-ray for roots!)
    const soilColor = isDesert ? 0xc27834 : isArctic ? 0xe0f2fe : isTidal ? 0x292524 : 0x452b17;
    const soilMat = vault.createUniqueMaterial('soil_terrain', {
      color: soilColor,
      roughness: isArctic ? 0.35 : 0.9,
      opacity: 0.92,
      transparent: true,
    });
    const soilCyl = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.25, 1.12, 40), soilMat);
    soilCyl.position.y = -0.62;
    soilCyl.receiveShadow = true;
    diorama.add(soilCyl);
    habitatFloor = soilCyl;
    outerShellMeshes.push(soilCyl);

    if (isTidal) {
      const tideMat = vault.createUniqueMaterial('lipid_membrane', {
        color: 0x0284c7,
        opacity: 0.36,
        transparent: true,
        roughness: 0.14,
      });
      const tideRing = new THREE.Mesh(new THREE.CylinderGeometry(3.18, 3.18, 0.24, 40), tideMat);
      tideRing.position.y = 0.04;
      diorama.add(tideRing);
    }

    if (isArctic) {
      const iceFlMat = new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        roughness: 0.22,
        clearcoat: 0.5,
      });
      for (let i = 0; i < 4; i++) {
        const floe = new THREE.Mesh(sculptedSphere(0.75, 0.16, 0.6, 12, 10), iceFlMat);
        floe.position.set((i - 1.5) * 1.4, -0.02, (i % 2 === 0 ? 1 : -1) * 1.25);
        diorama.add(floe);
      }
    }

    if (speciesId === 'butterfly') {
      // Nectar flowers scattered across meadow
      const stemMat = vault.getMaterial('plant_epidermis', { color: 0x15803d });
      const petalColors = [0xf43f5e, 0xfacc15, 0xc084fc, 0xfb923c];
      for (let f = 0; f < 5; f++) {
        const fx = -1.7 + f * 0.85;
        const fz = Math.sin(f * 1.9) * 1.3;
        const flStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.52, 8), stemMat);
        flStem.position.set(fx, 0.18, fz);
        const blossom = new THREE.Mesh(
          sculptedSphere(0.18, 0.08, 0.18, 12, 8),
          new THREE.MeshStandardMaterial({ color: petalColors[f % petalColors.length], roughness: 0.4 })
        );
        blossom.position.set(fx, 0.45, fz);
        diorama.add(flStem, blossom);
      }
    }
  }

  // -----------------------------------------------------------------------
  // 2. ORGANISM ROOT + SPECIES & STAGE SCULPTING
  // -----------------------------------------------------------------------
  const organismRoot = new THREE.Group();
  root.add(organismRoot);

  // Dynamic visual references mutated per animation frame
  let stemPivot: THREE.Group | null = null;
  let guardCellL: THREE.Mesh | null = null;
  let guardCellR: THREE.Mesh | null = null;
  let stomataCutawayGroup: THREE.Group | null = null;
  let animalHeart: THREE.Mesh | null = null;
  let animalLungs: THREE.Group | null = null;
  let animalTail: THREE.Object3D | null = null;
  let wingL: THREE.Object3D | null = null;
  let wingR: THREE.Object3D | null = null;
  const flowerNodes: THREE.Mesh[] = [];
  const adaptNodes: THREE.Object3D[] = [];
  let rootDepthScaleGroup: THREE.Group | null = null;

  // ========================== PLANT SPECIES ==========================
  if (speciesId === 'bean' || speciesId === 'cactus' || speciesId === 'mangrove') {
    const plantBaseY = -0.06;
    organismRoot.position.set(0, plantBaseY, 0);

    // A) Sculpted Underground Root System + Glowing Blue Xylem Channels
    rootDepthScaleGroup = new THREE.Group();
    organismRoot.add(rootDepthScaleGroup);

    const rootBarkMat = vault.getMaterial('soil_terrain', { color: 0xd6d3d1 });
    const xylemMat = vault.getMaterial('plant_xylem');
    const phloemMat = vault.getMaterial('plant_phloem');

    const rootCount = speciesId === 'cactus' ? 5 : 4;
    for (let r = 0; r < rootCount; r++) {
      const ang = (r / rootCount) * Math.PI * 2 + 0.35;
      const spread = speciesId === 'cactus' ? 1.25 : 0.72;
      const depth = speciesId === 'cactus' ? -0.45 : -0.92;
      const pts: Array<[number, number, number]> = [
        [0, 0.02, 0],
        [Math.cos(ang) * spread * 0.45, depth * 0.42, Math.sin(ang) * spread * 0.45],
        [Math.cos(ang) * spread, depth * (0.78 + (r % 2) * 0.22), Math.sin(ang) * spread],
      ];
      const rootMesh = new THREE.Mesh(
        sculptedTube(pts, 0.055 + stageIdx * 0.012, 16, 8, (t) => 1 - t * 0.72),
        rootBarkMat
      );
      const xylemRoot = new THREE.Mesh(
        sculptedTube(pts, 0.026, 14, 6, (t) => 1 - t * 0.6),
        xylemMat
      );
      rootDepthScaleGroup.add(rootMesh);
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
              ? 'Rễ ngập mặn có mô khí aerenchyma lấy O₂ và cơ chế lọc bớt ion Na⁺/Cl⁻.'
              : 'Lông hút hút nước theo cơ chế thẩm thấu, đẩy qua mạch gỗ hướng lên thân lá.',
        },
        false,
        true
      );
      rootDepthScaleGroup.add(xrGroup);
    }
    regPart(rootDepthScaleGroup, {
      id: 'plant_roots',
      nameVi: speciesId === 'cactus' ? 'Rễ nông lan rộng' : 'Hệ Rễ hấp thụ',
      systemVi: 'Cơ quan sinh dưỡng dưới đất',
      detailVi: 'Phân bổ ATP xuống rễ giúp tăng bề mặt hút nước và bám giữ cơ thể.',
    });

    // B) Above-ground Shoot / Stem / Specialized Organs per Stage & Species
    stemPivot = new THREE.Group();
    organismRoot.add(stemPivot);

    const stemMat = vault.createUniqueMaterial('plant_epidermis', {
      color: speciesId === 'bean' ? 0x22c55e : speciesId === 'cactus' ? 0x15803d : 0x166534,
      roughness: 0.45,
      opacity: 1,
      transparent: true,
    });
    const leafMat = vault.createUniqueMaterial('chloroplast_membrane', {
      color: 0x16a34a,
      roughness: 0.35,
      opacity: 1,
      transparent: true,
    });

    if (stageIdx === 0) {
      // Seed / Propagule resting or germinating
      const seedGeo =
        speciesId === 'mangrove'
          ? sculptedTube([[0, -0.1, 0], [0, 0.55, 0]], 0.06, 16, 10, (t) => 1 - t * 0.6)
          : sculptedSphere(0.26, 0.19, 0.17, seg, 14);
      const seedMat = vault.createUniqueMaterial('soil_terrain', {
        color: speciesId === 'bean' ? 0xd97706 : speciesId === 'cactus' ? 0x92400e : 0x65a30d,
        opacity: 1,
        transparent: true,
      });
      const seedMesh = new THREE.Mesh(seedGeo, seedMat);
      seedMesh.position.y = speciesId === 'mangrove' ? 0.1 : 0.14;
      stemPivot.add(seedMesh);
      regPart(
        seedMesh,
        {
          id: 'plant_seed',
          nameVi: speciesId === 'mangrove' ? 'Trụ mầm Thai sinh' : 'Hạt giống đang nảy mầm',
          systemVi: 'Giai đoạn 1 · Nảy mầm',
          detailVi: 'Hạt hút nước trương nở, enzyme amylase thủy phân tinh bột tạo ATP cho rễ mầm.',
        },
        true
      );
    } else if (speciesId === 'bean') {
      const h = 0.55 + stageIdx * 0.45;
      const stemMesh = new THREE.Mesh(
        sculptedTube(
          [
            [0, 0, 0],
            [0.04, h * 0.45, 0.02],
            [0.09, h, 0],
          ],
          0.065 + stageIdx * 0.015,
          18,
          10,
          (t) => 1 - t * 0.42
        ),
        stemMat
      );
      stemPivot.add(stemMesh);
      regPart(
        stemMesh,
        {
          id: 'bean_stem',
          nameVi: 'Thân non & Vỏ biểu bì',
          systemVi: 'Tính hướng sáng dương',
          detailVi: 'Auxin phân bố nhiều ở phía khuất sáng giúp tế bào giãn dài, uốn thân hướng về nguồn sáng.',
        },
        true
      );

      // Internal Vascular Xylem & Phloem core inside stem
      const stemXylem = new THREE.Mesh(
        sculptedTube([[0, 0, 0], [0.04, h * 0.45, 0.02], [0.09, h * 0.96, 0]], 0.024, 14, 8),
        xylemMat
      );
      const stemPhloem = new THREE.Mesh(
        sculptedTube([[-0.02, 0, 0.02], [0.02, h * 0.45, 0.04], [0.07, h * 0.96, 0.02]], 0.018, 14, 8),
        phloemMat
      );
      const vascGrp = new THREE.Group();
      vascGrp.add(stemXylem, stemPhloem);
      regPart(
        vascGrp,
        {
          id: 'stem_vascular',
          nameVi: 'Bó mạch Gỗ (Xylem) & Mạch Rây (Phloem)',
          systemVi: 'Vận chuyển hai chiều',
          detailVi: 'Mạch gỗ đưa nước từ rễ lên lá; mạch rây dẫn đường saccarozơ từ lá quang hợp về nuôi rễ và hạt.',
        },
        false,
        true
      );
      stemPivot.add(vascGrp);

      // Sculpted trifoliate / paired leaves
      const leafPairs = stageIdx === 1 ? 1 : stageIdx === 2 ? 3 : 4;
      for (let i = 0; i < leafPairs; i++) {
        const ly = h * (0.42 + (i / leafPairs) * 0.52);
        for (const side of [-1, 1]) {
          const leafGeo = sculptedSphere(0.32, 0.035, 0.16, 14, 10, (v) => {
            if (v.x > 0.15) v.z *= 0.45;
          });
          const leafMesh = new THREE.Mesh(leafGeo, leafMat);
          leafMesh.position.set(side * 0.28 + 0.05, ly, (i % 2 === 0 ? 1 : -1) * 0.08);
          leafMesh.rotation.z = side * 0.22;
          leafMesh.rotation.y = side * 0.25 + i * 0.7;
          stemPivot.add(leafMesh);
          regPart(
            leafMesh,
            {
              id: `bean_leaf_${i}_${side}`,
              nameVi: 'Lá kép giàu Lục lạp',
              systemVi: 'Quang hợp & Thoát hơi nước',
              detailVi: 'Lục lạp ở mô giậu thực hiện chu trình Calvin cố định CO₂ thành glucozơ và giải phóng O₂.',
            },
            true
          );
        }
      }

      if (stageIdx === 3) {
        const flowerMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 });
        for (let f = 0; f < 3; f++) {
          const fl = new THREE.Mesh(sculptedSphere(0.13, 0.11, 0.13, 12, 10), flowerMat);
          fl.position.set(0.08 + (f - 1) * 0.18, h + 0.06, (f === 1 ? 0.15 : -0.1));
          stemPivot.add(fl);
          flowerNodes.push(fl);
        }
      }
    } else if (speciesId === 'cactus') {
      // Sculpted ribbed succulent cactus body + water parenchyma core + golden spines
      const cHeight = 0.55 + stageIdx * 0.42;
      const bodyGeo = sculptedSphere(0.34, cHeight, 0.34, seg, 16, (v) => {
        const ang = Math.atan2(v.z, v.x);
        const rib = 1 + 0.14 * Math.cos(ang * 8);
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
          nameVi: 'Thân mọng nước & Lớp sáp Cutin',
          systemVi: 'Dự trữ H₂O & Quang hợp CAM',
          detailVi: 'Nhu mô trữ nước phồng lớn, bên ngoài phủ cutin dày giảm tối đa mất nước ban ngày.',
        },
        true
      );

      // Internal water vacuole core (visible in X-ray)
      const vacMat = vault.createUniqueMaterial('lipid_membrane', {
        color: 0x38bdf8,
        opacity: 0.72,
        transparent: true,
      });
      const vacCore = new THREE.Mesh(sculptedSphere(0.2, cHeight * 0.78, 0.2, 16, 12), vacMat);
      vacCore.position.y = cHeight * 0.95;
      regPart(
        vacCore,
        {
          id: 'cactus_water_core',
          nameVi: 'Mô dự trữ nước trung tâm (CAM)',
          systemVi: 'Cân bằng nước sa mạc',
          detailVi: 'Giữ axit malic ban đêm sau khi đóng/mở khí khổng CAM để cung cấp CO₂ cho chu trình Calvin ban ngày.',
        },
        false,
        true
      );
      stemPivot.add(vacCore);

      // Side arm & spines
      if (stageIdx >= 2) {
        const arm = new THREE.Mesh(sculptedSphere(0.18, 0.42, 0.18, 14, 12), stemMat);
        arm.position.set(0.36, cHeight * 0.9, 0);
        arm.rotation.z = -0.38;
        stemPivot.add(arm);
        adaptNodes.push(arm);
      }
      const spineMat = vault.getMaterial('compact_bone', { color: 0xfef3c7 });
      const spineGroup = new THREE.Group();
      for (let sp = 0; sp < 16; sp++) {
        const ang = sp * 1.1;
        const sy = 0.25 + (sp / 16) * cHeight * 1.4;
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.14, 6), spineMat);
        spine.position.set(Math.cos(ang) * 0.36, sy, Math.sin(ang) * 0.36);
        spine.lookAt(Math.cos(ang) * 2, sy + 0.15, Math.sin(ang) * 2);
        spine.rotateX(Math.PI / 2);
        spineGroup.add(spine);
      }
      stemPivot.add(spineGroup);
      adaptNodes.push(spineGroup);

      if (stageIdx === 3) {
        const cFlower = new THREE.Mesh(
          sculptedSphere(0.16, 0.12, 0.16, 14, 10),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3 })
        );
        cFlower.position.set(0, cHeight * 2 + 0.06, 0);
        stemPivot.add(cFlower);
        flowerNodes.push(cFlower);
      }
    } else if (speciesId === 'mangrove') {
      // Sculpted mangrove trunk + arching prop roots + aerial pneumatophores + glossy crown
      const trunkH = 0.65 + stageIdx * 0.38;
      const trunkMat = vault.getMaterial('soil_terrain', { color: 0x78350f });
      const trunk = new THREE.Mesh(
        sculptedTube([[0, 0.25, 0], [0.06, trunkH * 0.65, 0], [0, trunkH, 0]], 0.09, 16, 10, (t) => 1 - t * 0.35),
        trunkMat
      );
      stemPivot.add(trunk);

      // Arching stilt/prop roots
      const propCount = stageIdx >= 1 ? 6 : 2;
      for (let p = 0; p < propCount; p++) {
        const ang = (p / propCount) * Math.PI * 2;
        const propPts: Array<[number, number, number]> = [
          [0, 0.42, 0],
          [Math.cos(ang) * 0.45, 0.32, Math.sin(ang) * 0.45],
          [Math.cos(ang) * 0.78, -0.05, Math.sin(ang) * 0.78],
        ];
        const propRoot = new THREE.Mesh(sculptedTube(propPts, 0.042, 14, 8), trunkMat);
        stemPivot.add(propRoot);

        // Internal aerenchyma oxygen tube inside prop root
        const aeroTube = new THREE.Mesh(sculptedTube(propPts, 0.02, 12, 6), xylemMat);
        const aeroGrp = new THREE.Group();
        aeroGrp.add(aeroTube);
        regPart(
          aeroGrp,
          {
            id: `mangrove_aero_${p}`,
            nameVi: 'Mô khí Rễ chống & Rễ thở',
            systemVi: 'Trao đổi O₂ vùng ngập mặn',
            detailVi: 'Bì khổng trên rễ thở hút O₂ từ không khí dẫn qua mô khí xuống rễ chìm trong bùn thiếu khí.',
          },
          false,
          true
        );
        stemPivot.add(aeroGrp);
      }

      // Pneumatophores sticking up around tide
      if (stageIdx >= 2) {
        const pneuGrp = new THREE.Group();
        for (let k = 0; k < 6; k++) {
          const ang = k * 1.05 + 0.4;
          const pk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.38, 8), trunkMat);
          pk.position.set(Math.cos(ang) * 1.15, 0.14, Math.sin(ang) * 1.15);
          pneuGrp.add(pk);
        }
        stemPivot.add(pneuGrp);
        adaptNodes.push(pneuGrp);
      }

      // Canopy foliage cluster
      const crown = new THREE.Mesh(sculptedSphere(0.55 + stageIdx * 0.1, 0.36, 0.55 + stageIdx * 0.1, seg, 12), leafMat);
      crown.position.y = trunkH + 0.18;
      stemPivot.add(crown);
      regPart(
        crown,
        {
          id: 'mangrove_crown',
          nameVi: 'Tán lá Rừng ngập mặn',
          systemVi: 'Tiết muối & Quang hợp C3',
          detailVi: 'Lá dày bóng tích nước ngọt và có tuyến tiết muối thừa ra mặt dưới lá.',
        },
        true
      );
    }

    // C) 3D STOMATA GUARD-CELLS CUTAWAY MODULE (Floats cleanly right of plant in X-ray mode!)
    stomataCutawayGroup = new THREE.Group();
    stomataCutawayGroup.position.set(1.65, 1.32, 0.25);
    const guardMat = vault.getMaterial('chloroplast_membrane', { color: 0x22c55e });
    guardCellL = new THREE.Mesh(sculptedSphere(0.14, 0.32, 0.12, 14, 10), guardMat);
    guardCellR = new THREE.Mesh(sculptedSphere(0.14, 0.32, 0.12, 14, 10), guardMat);
    guardCellL.position.x = -0.18;
    guardCellR.position.x = 0.18;
    const stRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.02, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
    );
    stomataCutawayGroup.add(guardCellL, guardCellR, stRing);
    regPart(
      stomataCutawayGroup,
      {
        id: 'plant_stomata_3d',
        nameVi: 'Lỗ Khí Khổng 3D (Tế bào Hạt đậu)',
        systemVi: 'Điều tiết CO₂ & Thoát hơi H₂O',
        detailVi: 'Khi tế bào khí khổng trương nước, thành mỏng phía ngoài cong ra mở khe cho CO₂ đi vào và hơi nước thoát ra.',
      },
      false,
      true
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
        roughness: speciesId === 'frog' ? 0.22 : 0.48,
      }
    );
    const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, clearcoat: 1 });
    const heartMat = vault.getMaterial('cardiac_muscle');
    const lungMat = vault.getMaterial('lung_parenchyma');
    const boneMat = vault.getMaterial('compact_bone', { color: 0xe2e8f0 });
    const gillMat = vault.getMaterial('arterial_vessel', { color: 0xef4444 });

    if (speciesId === 'frog') {
      if (stageIdx === 0) {
        // Cluster of translucent gelatinous amphibian eggs + dark embryos
        const jellyMat = vault.createUniqueMaterial('lipid_membrane', {
          color: 0xbae6fd,
          opacity: 0.45,
          transparent: true,
          roughness: 0.1,
        });
        for (let e = 0; e < 5; e++) {
          const ang = (e / 5) * Math.PI * 2;
          const jell = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), jellyMat);
          jell.position.set(Math.cos(ang) * 0.2, Math.sin(ang) * 0.08, Math.sin(ang) * 0.2);
          const emb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), eyeMat);
          emb.position.copy(jell.position);
          organismRoot.add(jell, emb);
        }
        regPart(organismRoot, {
          id: 'frog_eggs',
          nameVi: 'Ổ Trứng Bọc Nhầy (Lưỡng cư)',
          systemVi: 'Giai đoạn 1 · Phôi phát triển dưới nước',
          detailVi: 'Lớp màng nhầy bảo vệ phôi khỏi va đập cơ học và nấm thủy sinh, phụ thuộc nhiệt độ nước.',
        });
      } else if (stageIdx === 1 || stageIdx === 2) {
        // Tadpole (stage 2 grows hind/fore legs & budding internal lungs!)
        const headBody = new THREE.Mesh(sculptedSphere(0.32, 0.24, 0.25, seg, 14), bodyMat);
        organismRoot.add(headBody);
        regPart(
          headBody,
          {
            id: 'tadpole_body',
            nameVi: stageIdx === 2 ? 'Nòng nọc mọc chân (Biến thái)' : 'Nòng nọc hô hấp mang',
            systemVi: stageIdx === 2 ? 'Chuyển từ Mang sang Phổi' : 'Đời sống hoàn toàn dưới nước',
            detailVi:
              stageIdx === 2
                ? 'Mang tiêu biến dần trong khi đôi phổi phình mở — nòng nọc buộc phải ngoi lên mặt nước thở O₂!'
                : 'Hô hấp bằng mang, tuần hoàn 1 vòng 2 ngăn giống cá và ăn tảo thủy sinh.',
          },
          true
        );

        const tail = new THREE.Mesh(
          extrudeShapeGeo([[0, -0.08], [0.75, -0.2], [0.85, 0], [0.75, 0.2], [0, 0.08]], 0.03),
          bodyMat
        );
        tail.position.set(-0.62, 0, 0);
        organismRoot.add(tail);
        animalTail = tail;

        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), eyeMat);
          eye.position.set(0.22, 0.1, side * 0.15);
          organismRoot.add(eye);
          if (stageIdx === 2) {
            const leg = new THREE.Mesh(sculptedSphere(0.16, 0.08, 0.08, 10, 8), bodyMat);
            leg.position.set(-0.22, -0.14, side * 0.22);
            organismRoot.add(leg);
          }
        }

        // X-Ray Internal Heart + Gills/Lungs
        const xrGrp = new THREE.Group();
        animalHeart = new THREE.Mesh(sculptedSphere(0.085, 0.095, 0.085, 12, 10), heartMat);
        animalHeart.position.set(0.08, -0.06, 0);
        xrGrp.add(animalHeart);

        animalLungs = new THREE.Group();
        for (const side of [-1, 1]) {
          const org = new THREE.Mesh(
            sculptedSphere(0.11, 0.07, 0.07, 12, 10),
            stageIdx === 2 ? lungMat : gillMat
          );
          org.position.set(0.05, 0.05, side * 0.13);
          animalLungs.add(org);
        }
        xrGrp.add(animalLungs);
        regPart(
          xrGrp,
          {
            id: 'tadpole_xray',
            nameVi: stageIdx === 2 ? 'X-Ray: Phổi mới hình thành' : 'X-Ray: Mang & Tim 2 ngăn',
            systemVi: 'Giải phẫu biến thái',
            detailVi: 'Quan sát trực tiếp sự thay thế mang sang phổi và biến đổi hệ tuần hoàn.',
          },
          false,
          true
        );
        organismRoot.add(xrGrp);
      } else {
        // Adult Frog: sculpted body, crouched hind legs, forelegs, prominent dorsal eyes, X-ray 3-chamber heart + lungs + skeleton
        const torso = new THREE.Mesh(
          sculptedSphere(0.45, 0.24, 0.34, seg, 14, (v) => {
            if (v.y < 0) v.y *= 0.6;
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
            detailVi: 'Mạng lưới mao mạch dày đặc ngay dưới lớp da mỏng ẩm giúp trao đổi ~50% lượng O₂.',
          },
          true
        );

        for (const side of [-1, 1]) {
          const eyeBulge = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), bodyMat);
          eyeBulge.position.set(0.32, 0.2, side * 0.18);
          const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), eyeMat);
          pupil.position.set(0.36, 0.22, side * 0.2);
          const hindLeg = new THREE.Mesh(sculptedSphere(0.28, 0.11, 0.12, 12, 10), bodyMat);
          hindLeg.position.set(-0.24, -0.06, side * 0.34);
          hindLeg.rotation.y = side * 0.35;
          const foreLeg = new THREE.Mesh(sculptedSphere(0.14, 0.08, 0.08, 10, 8), bodyMat);
          foreLeg.position.set(0.24, -0.14, side * 0.26);
          organismRoot.add(eyeBulge, pupil, hindLeg, foreLeg);
        }

        const xrGrp = new THREE.Group();
        const spine = new THREE.Mesh(sculptedTube([[-0.35, 0.04, 0], [0.35, 0.08, 0]], 0.045, 12, 8), boneMat);
        animalHeart = new THREE.Mesh(sculptedSphere(0.11, 0.12, 0.1, 14, 10), heartMat);
        animalHeart.position.set(0.12, -0.02, 0);
        animalLungs = new THREE.Group();
        for (const side of [-1, 1]) {
          const lSac = new THREE.Mesh(sculptedSphere(0.18, 0.1, 0.1, 14, 10), lungMat);
          lSac.position.set(-0.04, 0.06, side * 0.16);
          animalLungs.add(lSac);
        }
        xrGrp.add(spine, animalHeart, animalLungs);
        regPart(
          xrGrp,
          {
            id: 'frog_xray_organs',
            nameVi: 'X-Ray: Tim 3 ngăn & Hai Phổi túi',
            systemVi: 'Tuần hoàn kép máu pha',
            detailVi: '2 tâm nhĩ nhận máu riêng nhưng đổ chung xuống 1 tâm thất nên máu đi nuôi cơ thể là máu pha.',
          },
          false,
          true
        );
        organismRoot.add(xrGrp);
      }
    } else if (speciesId === 'butterfly') {
      if (stageIdx === 0) {
        const egg = new THREE.Mesh(sculptedSphere(0.14, 0.19, 0.14, 14, 12), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.3 }));
        organismRoot.add(egg);
      } else if (stageIdx === 1) {
        // Segmented caterpillar
        const catMat = vault.createUniqueMaterial('plant_epidermis', { color: 0x65a30d, opacity: 1, transparent: true });
        for (let i = 0; i < 6; i++) {
          const segMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14 - i * 0.008, 12, 10), catMat);
          segMesh.position.set(0.28 - i * 0.16, 0.06 * Math.sin(i), 0);
          organismRoot.add(segMesh);
        }
        regPart(organismRoot, {
          id: 'butterfly_larva',
          nameVi: 'Sâu bướm (Ấu trùng ăn lá)',
          systemVi: 'Tích lũy năng lượng biến thái',
          detailVi: 'Bộ hàm nghiền ăn lá non liên tục tích trữ protein và lipid chuẩn bị hóa nhộng.',
        }, true);
      } else if (stageIdx === 2) {
        // Chrysalis cocoon suspended
        const coc = new THREE.Mesh(sculptedSphere(0.18, 0.38, 0.18, 16, 12), bodyMat);
        organismRoot.add(coc);
        regPart(coc, {
          id: 'butterfly_pupa',
          nameVi: 'Nhộng trong kén (Tái cấu trúc mô)',
          systemVi: 'Biến thái hoàn toàn',
          detailVi: 'Các đĩa phôi mầm tái tổ chức tế bào thành cánh có gân, vòi hút mật và mắt kép.',
        }, true);
      } else {
        // Adult butterfly with flapping sculpted iridescent wings
        const thorax = new THREE.Mesh(sculptedSphere(0.28, 0.08, 0.09, 14, 10), eyeMat);
        organismRoot.add(thorax);
        const wMat = new THREE.MeshPhysicalMaterial({
          color: 0xf97316,
          roughness: 0.28,
          metalness: 0.15,
          clearcoat: 0.6,
          side: THREE.DoubleSide,
        });
        const wingGeo = extrudeShapeGeo(
          [
            [0, 0],
            [0.32, 0.52],
            [0.62, 0.35],
            [0.54, -0.18],
            [0.24, -0.45],
          ],
          0.015
        );
        wingL = new THREE.Mesh(wingGeo, wMat);
        wingR = new THREE.Mesh(wingGeo, wMat);
        wingL.rotation.x = Math.PI / 2;
        wingR.rotation.x = Math.PI / 2;
        wingL.position.set(0, 0.03, 0.34);
        wingR.position.set(0, 0.03, -0.34);
        wingR.scale.y = -1;
        organismRoot.add(wingL, wingR);
        regPart(organismRoot, {
          id: 'butterfly_adult',
          nameVi: 'Bướm trưởng thành & Cơ bay',
          systemVi: 'Hô hấp ống khí & Thụ phấn',
          detailVi: 'Hệ ống khí phân nhánh trực tiếp tới cơ ngực giúp cung cấp O₂ tốc độ cao khi đập cánh.',
        }, true);
      }
    } else if (speciesId === 'salmon') {
      // Streamlined Salmon (size scales with stageIdx) + X-ray 2-chamber heart + 4 pairs of red gills + swim bladder
      const sScale = 0.42 + stageIdx * 0.22;
      const bodyGeo = sculptedSphere(1.05 * sScale, 0.32 * sScale, 0.21 * sScale, seg, 14, (v) => {
        if (v.x < -0.2 * sScale) {
          const t = (-v.x - 0.2 * sScale) / (0.85 * sScale);
          v.y *= 1 - t * 0.72;
          v.z *= 1 - t * 0.68;
        }
      });
      const salmonMesh = new THREE.Mesh(bodyGeo, bodyMat);
      organismRoot.add(salmonMesh);
      regPart(
        salmonMesh,
        {
          id: 'salmon_body',
          nameVi: 'Cá Hồi (Thân thuôn thủy động)',
          systemVi: 'Điều hòa áp suất thẩm thấu',
          detailVi: 'Chủ động chuyển đổi thải muối qua mang ở biển mặn sang giữ ion khi bơi ngược suối ngọt.',
        },
        true
      );

      const tailGeo = extrudeShapeGeo([[0, 0], [-0.34 * sScale, 0.34 * sScale], [-0.22 * sScale, 0], [-0.34 * sScale, -0.34 * sScale]], 0.02);
      animalTail = new THREE.Mesh(tailGeo, bodyMat);
      animalTail.position.set(-1.12 * sScale, 0, 0);
      organismRoot.add(animalTail);

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05 * sScale, 10, 8), eyeMat);
        eye.position.set(0.75 * sScale, 0.08 * sScale, side * 0.14 * sScale);
        organismRoot.add(eye);
      }

      const xrGrp = new THREE.Group();
      animalHeart = new THREE.Mesh(sculptedSphere(0.11 * sScale, 0.1 * sScale, 0.1 * sScale, 12, 10), heartMat);
      animalHeart.position.set(0.42 * sScale, -0.1 * sScale, 0);
      const sb = new THREE.Mesh(
        sculptedSphere(0.32 * sScale, 0.11 * sScale, 0.11 * sScale, 12, 10),
        vault.createUniqueMaterial('lipid_membrane', { color: 0xe0f2fe, opacity: 0.78, transparent: true })
      );
      sb.position.set(0, 0.1 * sScale, 0);
      animalLungs = new THREE.Group();
      for (const side of [-1, 1]) {
        const gArc = new THREE.Mesh(sculptedSphere(0.12 * sScale, 0.14 * sScale, 0.06 * sScale, 10, 8), gillMat);
        gArc.position.set(0.45 * sScale, 0.02, side * 0.14 * sScale);
        animalLungs.add(gArc);
      }
      xrGrp.add(animalHeart, sb, animalLungs);
      regPart(
        xrGrp,
        {
          id: 'salmon_xray',
          nameVi: 'X-Ray: Mang đối dòng · Tim 2 ngăn · Bong bóng hơi',
          systemVi: 'Hô hấp nước & Cân bằng độ sâu',
          detailVi: 'Dòng máu chảy ngược chiều dòng nước qua lá mang giúp thu tới >80% O₂ hòa tan.',
        },
        false,
        true
      );
      organismRoot.add(xrGrp);
    } else if (speciesId === 'polar_bear') {
      const pScale = 0.48 + stageIdx * 0.18;
      const furBody = new THREE.Mesh(sculptedSphere(0.68 * pScale, 0.42 * pScale, 0.36 * pScale, seg, 14), bodyMat);
      const head = new THREE.Mesh(sculptedSphere(0.28 * pScale, 0.22 * pScale, 0.22 * pScale, 14, 12), bodyMat);
      head.position.set(0.68 * pScale, 0.24 * pScale, 0);
      organismRoot.add(furBody, head);

      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065 * pScale, 10, 8), bodyMat);
        ear.position.set(0.58 * pScale, 0.44 * pScale, side * 0.14 * pScale);
        const legF = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * pScale, 0.12 * pScale, 0.46 * pScale, 10), bodyMat);
        legF.position.set(0.32 * pScale, -0.34 * pScale, side * 0.22 * pScale);
        const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * pScale, 0.13 * pScale, 0.46 * pScale, 10), bodyMat);
        legB.position.set(-0.36 * pScale, -0.34 * pScale, side * 0.22 * pScale);
        organismRoot.add(ear, legF, legB);
      }
      regPart(
        furBody,
        {
          id: 'polar_bear_fur',
          nameVi: 'Bộ lông trắng & Lớp mỡ cách nhiệt dày',
          systemVi: 'Thích nghi hàn đới đẳng nhiệt',
          detailVi: 'Sợi lông rỗng phản xạ ánh sáng tạo màu ngụy trang trên tuyết, kết hợp lớp mỡ giữ thân nhiệt 37°C.',
        },
        true
      );

      const xrGrp = new THREE.Group();
      animalHeart = new THREE.Mesh(sculptedSphere(0.14 * pScale, 0.17 * pScale, 0.13 * pScale, 12, 10), heartMat);
      animalHeart.position.set(0.28 * pScale, -0.02 * pScale, 0);
      animalLungs = new THREE.Group();
      for (const side of [-1, 1]) {
        const pl = new THREE.Mesh(sculptedSphere(0.22 * pScale, 0.14 * pScale, 0.11 * pScale, 12, 10), lungMat);
        pl.position.set(0.14 * pScale, 0.1 * pScale, side * 0.15 * pScale);
        animalLungs.add(pl);
      }
      xrGrp.add(animalHeart, animalLungs);
      regPart(
        xrGrp,
        {
          id: 'polar_bear_xray',
          nameVi: 'X-Ray: Tim 4 ngăn đẳng nhiệt & Phổi thú',
          systemVi: 'Điều hòa nhịp tim khi ngủ đông',
          detailVi: 'Giảm nhịp tim khi ngủ đông giúp tiết kiệm ATP từ oxi hóa axit béo.',
        },
        false,
        true
      );
      organismRoot.add(xrGrp);
    }
  }

  // -----------------------------------------------------------------------
  // 3. INTERACTIVE FOOD / PREDATOR 3D TARGETS GROUP
  // -----------------------------------------------------------------------
  const targetsGroup = new THREE.Group();
  root.add(targetsGroup);

  const foodMat = new THREE.MeshPhysicalMaterial({
    color: 0x4ade80,
    emissive: 0x16a34a,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    clearcoat: 0.8,
  });
  const predMat = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e,
    emissive: 0xbe123c,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const targetPoolMeshes = new Map<number, THREE.Mesh>();

  // -----------------------------------------------------------------------
  // 4. REAL-TIME ANIMATION & STATE APPLICATOR
  // -----------------------------------------------------------------------
  const update = (
    st: Roleplay3DState,
    targets: Array<{ id: number; kind: 'food' | 'predator' | 'pollinator'; x: number; y: number; z: number; vx: number; vz: number }>,
    elapsed: number
  ) => {
    // 1. Toggle X-Ray translucency & internal organ visibility
    for (const m of outerShellMeshes) {
      const mat = m.material as THREE.MeshPhysicalMaterial;
      if (!mat) continue;
      if (st.xrayMode) {
        mat.transparent = true;
        mat.opacity = m === habitatFloor ? 0.22 : st.hidingCamo ? 0.14 : 0.24;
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

    if (st.domain === 'plant') {
      // Scale roots by rootAlloc slider + growth
      const growth = 0.72 + st.stageIdx * 0.18 + (st.stageProgress / 100) * 0.15;
      if (rootDepthScaleGroup) {
        const rScale = 0.65 + (st.rootAlloc / 100) * 0.75;
        rootDepthScaleGroup.scale.set(rScale, rScale, rScale);
      }
      if (stemPivot) {
        const sScale = growth * (0.78 + ((100 - st.rootAlloc) / 100) * 0.45);
        stemPivot.scale.setScalar(sScale);
        // Phototropism lean toward sunlight on right (+x) during daytime
        const targetLean = st.speciesId === 'bean' && st.isDaytime ? -0.14 : Math.sin(elapsed * 1.4) * 0.03;
        stemPivot.rotation.z = THREE.MathUtils.lerp(stemPivot.rotation.z, targetLean, 0.08);
      }
      if (stomataCutawayGroup && guardCellL && guardCellR) {
        stomataCutawayGroup.visible = st.xrayMode;
        const gap = st.stomataOpen ? 0.21 : 0.11;
        guardCellL.position.x = THREE.MathUtils.lerp(guardCellL.position.x, -gap, 0.15);
        guardCellR.position.x = THREE.MathUtils.lerp(guardCellR.position.x, gap, 0.15);
      }
      for (const fl of flowerNodes) {
        fl.scale.setScalar(st.pollinated ? 1.25 : 1 + 0.06 * Math.sin(elapsed * 3));
      }
      for (const ad of adaptNodes) {
        ad.scale.setScalar(st.morphAdapted ? 1.18 : 1);
      }
    } else {
      // Animal smooth world movement + heartbeat + swimming/wing animations
      organismRoot.position.set(st.playerWorldPos.x, st.playerWorldPos.y, st.playerWorldPos.z);
      organismRoot.rotation.y = st.facingYaw;

      if (animalHeart) {
        const b = Math.pow(Math.max(0, Math.sin(elapsed * 4.5)), 5);
        animalHeart.scale.setScalar(1 + b * 0.16);
      }
      if (animalLungs) {
        animalLungs.scale.setScalar(1 + 0.09 * Math.sin(elapsed * 2.6));
      }
      if (animalTail) {
        animalTail.rotation.y = Math.sin(elapsed * 9) * 0.34;
      }
      if (wingL && wingR) {
        const flap = Math.sin(elapsed * 14) * 0.58;
        wingL.rotation.x = Math.PI / 2 - flap;
        wingR.rotation.x = Math.PI / 2 + flap;
      }

      // Sync 3D foraging & predator meshes
      const activeIds = new Set<number>();
      for (const tg of targets) {
        activeIds.add(tg.id);
        let m = targetPoolMeshes.get(tg.id);
        if (!m) {
          m = new THREE.Mesh(
            tg.kind === 'food'
              ? new THREE.OctahedronGeometry(0.14, 1)
              : sculptedSphere(0.24, 0.14, 0.12, 12, 10),
            tg.kind === 'food' ? foodMat : predMat
          );
          targetsGroup.add(m);
          targetPoolMeshes.set(tg.id, m);
        }
        m.position.set(tg.x, tg.y, tg.z);
        m.rotation.y = elapsed * (tg.kind === 'food' ? 2.2 : 0.8);
      }
      for (const [id, mesh] of targetPoolMeshes.entries()) {
        if (!activeIds.has(id)) {
          targetsGroup.remove(mesh);
          mesh.geometry.dispose();
          targetPoolMeshes.delete(id);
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
    update,
  };
}
