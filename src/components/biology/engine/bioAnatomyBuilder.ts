import * as THREE from 'three';
import { BioMaterialVault } from './bioMaterials';
import { resolvePartVisibilityState } from './bioCameraFocus';
import { buildAnatomicalSkinShell, tagOrgan } from './bioAnatomyPrimitives';
import { buildSkeletalAndMuscularSystems } from './bioAnatomySkeletalMuscular';
import { buildHumanVisceraAndNeuroVascular } from './bioAnatomyViscera';

export type AnatomySystemKey =
  | 'skeletal'
  | 'muscular'
  | 'circulatory'
  | 'respiratory'
  | 'digestive'
  | 'nervous'
  | 'urinary'
  | 'endocrine'
  | 'lymphatic'
  | 'reproductive'
  | 'sensory';

export const ANATOMY_SYSTEM_KEYS: AnatomySystemKey[] = [
  'skeletal',
  'muscular',
  'circulatory',
  'respiratory',
  'digestive',
  'nervous',
  'urinary',
  'endocrine',
  'lymphatic',
  'reproductive',
  'sensory'
];

export interface AnatomyVisibilityConfig {
  enabledSystems: Record<AnatomySystemKey, boolean>;
  skinOpacity: number; // 0..1
  muscleOpacity: number; // 0..1
  boneOpacity: number; // 0..1
  explode: number; // 0..1
  xray: boolean;
  hiddenPartIds: ReadonlySet<string>;
  isolatedPartId: string | null;
  highlightedPartId?: string | null;
}

export interface AnatomyLabelAnchor {
  organId: string;
  systemKey: AnatomySystemKey;
  text: string;
  color: number;
  anchorPos: [number, number, number];
  labelPos: [number, number, number];
}

export const HUMAN_ANATOMY_LABEL_ANCHORS: AnatomyLabelAnchor[] = [
  { organId: 'brain_nervous', systemKey: 'nervous', text: 'Não bộ & Tủy sống', color: 0xfacc15, anchorPos: [0, 1.48, 0.05], labelPos: [-1.18, 1.66, 0.1] },
  { organId: 'sensory_organs', systemKey: 'sensory', text: 'Mắt & Tai trong', color: 0x38bdf8, anchorPos: [0.06, 1.44, 0.17], labelPos: [1.18, 1.56, 0.14] },
  { organId: 'endocrine_glands', systemKey: 'endocrine', text: 'Tuyến Giáp & Nội tiết', color: 0xf59e0b, anchorPos: [0.02, 0.99, 0.07], labelPos: [1.18, 1.14, 0.1] },
  { organId: 'lymphatic_immune', systemKey: 'lymphatic', text: 'Miễn dịch (Tuyến ức · Lách)', color: 0x34d399, anchorPos: [0.18, 0.3, 0.03], labelPos: [1.22, 0.42, 0.12] },
  { organId: 'lungs_respiratory', systemKey: 'respiratory', text: 'Phổi & Khí quản', color: 0x38bdf8, anchorPos: [0.22, 0.68, 0.08], labelPos: [1.22, 0.78, 0.1] },
  { organId: 'heart_circulatory', systemKey: 'circulatory', text: 'Tim 4 ngăn & Hệ mạch', color: 0xfb7185, anchorPos: [0.06, 0.58, 0.16], labelPos: [-1.22, 0.74, 0.18] },
  { organId: 'liver_gallbladder', systemKey: 'digestive', text: 'Gan & Túi mật', color: 0xf87171, anchorPos: [-0.14, 0.25, 0.14], labelPos: [-1.22, 0.28, 0.15] },
  { organId: 'stomach_intestines', systemKey: 'digestive', text: 'Dạ dày & Hệ Ruột', color: 0xfb923c, anchorPos: [0.08, 0.02, 0.12], labelPos: [1.22, -0.02, 0.15] },
  { organId: 'kidneys_urinary', systemKey: 'urinary', text: 'Thận & Tiết niệu', color: 0xf472b6, anchorPos: [0.14, 0.14, -0.04], labelPos: [-1.2, -0.22, -0.06] },
  { organId: 'reproductive_pelvic', systemKey: 'reproductive', text: 'Hệ Sinh sản', color: 0xe879f9, anchorPos: [0.0, -0.16, 0.02], labelPos: [1.18, -0.36, 0.08] },
  { organId: 'skeletal_frame', systemKey: 'skeletal', text: 'Hệ Xương & Lồng ngực', color: 0xe2e8f0, anchorPos: [-0.34, 0.54, 0.12], labelPos: [1.2, -0.72, 0.08] },
  { organId: 'muscular_system', systemKey: 'muscular', text: 'Hệ Cơ Vân', color: 0xfda4af, anchorPos: [-0.24, -0.52, 0.12], labelPos: [-1.18, -0.78, 0.12] }
];

export interface AnatomyBuildResult {
  root: THREE.Group;
  interactables: THREE.Object3D[];
  systemGroups: Record<AnatomySystemKey, THREE.Group>;
  skinGroup: THREE.Group;
  organGroups: Map<string, THREE.Group>;
  subOrganGroups: Map<string, THREE.Object3D>;
  replaceOrganWithGltf: (organId: string, gltfGroup: THREE.Group) => boolean;
  restoreProceduralOrgan: (organId: string) => boolean;
  hasGltfOverride: (organId: string) => boolean;
  applyState: (cfg: AnatomyVisibilityConfig, simTime: number, bpm?: number) => void;
}

/**
 * Constructs a high-detail anatomically proportioned Human Anatomy Explorer 3D assembly
 * with 11 independent organ systems, clickable individual organs/sub-structures,
 * sculpted skeletal ribs/spine/pelvis/limbs, striated muscle groups, and adjustable skin/muscle/bone translucency.
 */
export function buildHumanAnatomyExplorer(
  vault: BioMaterialVault,
  isLowEnd = false
): AnatomyBuildResult {
  const root = new THREE.Group();
  root.name = 'human_anatomy_explorer_root';

  const segHi = isLowEnd ? 18 : 28;
  const segMed = isLowEnd ? 12 : 18;

  const skinGroup = new THREE.Group();
  skinGroup.name = 'layer_skin';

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
    sensory: new THREE.Group()
  };

  Object.entries(systemGroups).forEach(([k, g]) => {
    g.name = `layer_${k}`;
    root.add(g);
  });
  root.add(skinGroup);

  const organGroups = new Map<string, THREE.Group>();
  const subOrganGroups = new Map<string, THREE.Object3D>();
  const interactables: THREE.Object3D[] = [];

  // Materials (unique per translucency-controlled layer so opacity sliders work independently)
  const skinMat = vault.createUniqueMaterial('skin_shell', {
    opacity: 0.2,
    transparent: true,
    side: THREE.FrontSide,
    roughness: 0.56
  });
  const boneMat = vault.createUniqueMaterial('compact_bone', {
    opacity: 0.92,
    transparent: true
  });
  const cartilageMat = vault.createUniqueMaterial('cartilage', {
    opacity: 0.88,
    transparent: true
  });
  const muscleMat = vault.createUniqueMaterial('skeletal_muscle', {
    opacity: 0.54,
    transparent: true
  });
  const cardiacMat = vault.createUniqueMaterial('cardiac_muscle');
  const arteryMat = vault.createUniqueMaterial('arterial_vessel');
  const veinMat = vault.createUniqueMaterial('venous_vessel');
  const lungMat = vault.createUniqueMaterial('lung_parenchyma', {
    opacity: 0.92,
    transparent: true
  });
  const liverMat = vault.createUniqueMaterial('liver_parenchyma');
  const stomachMat = vault.createUniqueMaterial('gastric_mucosa');
  const intestineMat = vault.createUniqueMaterial('gastric_mucosa', {
    color: 0xd99b84
  });
  const colonMat = vault.createUniqueMaterial('gastric_mucosa', {
    color: 0xb87663
  });
  const gallMat = vault.createUniqueMaterial('chloroplast_membrane', {
    color: 0x16a34a
  });
  const brainMat = vault.createUniqueMaterial('brain_cortex');
  const nerveMat = vault.createUniqueMaterial('nerve_myelin');
  const kidneyMat = vault.createUniqueMaterial('renal_cortex');
  const bladderMat = vault.createUniqueMaterial('gastric_mucosa', {
    color: 0xd98e73
  });
  const endocrineMat = vault.createUniqueMaterial('endocrine_gland');

  // 0. Scientific Pedestal Base (keeps whole figure grounded cleanly)
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.18, 0.09, 36),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.25 })
  );
  pedestal.position.y = -1.78;
  pedestal.receiveShadow = true;
  root.add(pedestal);

  const ringAccent = new THREE.Mesh(
    new THREE.TorusGeometry(1.04, 0.016, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.35, metalness: 0.4 })
  );
  ringAccent.rotation.x = Math.PI / 2;
  ringAccent.position.y = -1.735;
  root.add(ringAccent);

  // 1. Sculpted Outer Body Shell
  buildAnatomicalSkinShell(skinGroup, skinMat, segHi, segMed);

  // 2–3. Skeletal & Muscular Systems
  buildSkeletalAndMuscularSystems({
    vault,
    boneMat,
    cartilageMat,
    muscleMat,
    systemGroups,
    organGroups,
    subOrganGroups,
    interactables,
    segMed
  });

  // 4–12. Neuro, Sensory, Circulatory, Respiratory, Digestive, Urinary, Endocrine, Lymphatic, Reproductive
  const { heartCluster, respGroup, liverGroup, giGroup } = buildHumanVisceraAndNeuroVascular({
    vault,
    boneMat,
    cartilageMat,
    muscleMat,
    cardiacMat,
    arteryMat,
    veinMat,
    lungMat,
    liverMat,
    stomachMat,
    intestineMat,
    colonMat,
    gallMat,
    brainMat,
    nerveMat,
    kidneyMat,
    bladderMat,
    endocrineMat,
    systemGroups,
    organGroups,
    subOrganGroups,
    interactables,
    segHi,
    segMed
  });

  // =========================================================
  // DYNAMIC VISIBILITY, EXPLODE, SUB-ORGAN HIGHLIGHT & PHYSIOLOGY
  // =========================================================
  const allOrganIds = Array.from(organGroups.keys());
  const allSelectableIds = Array.from(new Set([...allOrganIds, ...subOrganGroups.keys()]));

  const applyState = (cfg: AnatomyVisibilityConfig, simTime: number, bpm = 72) => {
    const exp = cfg.explode;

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

    // Lung gentle breathing cycle
    const breathPhase = Math.sin(simTime * 1.45);
    respGroup.scale.set(1 + breathPhase * 0.022, 1 + breathPhase * 0.015, 1 + breathPhase * 0.022);
    lungMat.opacity = cfg.xray ? 0.32 : 0.88;

    // Heart systolic-diastolic beat synced to BPM
    const beatCycle = (simTime * (bpm / 60)) % 1;
    const systole = Math.exp(-Math.pow((beatCycle - 0.22) * 11, 2)) * 0.078;
    heartCluster.scale.setScalar(1 + systole);

    // Smooth layer explosion offsets along anatomical axes for inspection
    systemGroups.muscular.position.set(0, 0, exp * 0.42);
    systemGroups.skeletal.position.set(0, 0, -exp * 0.26);
    systemGroups.respiratory.position.set(0, exp * 0.16, exp * 0.22);
    systemGroups.circulatory.position.set(exp * 0.28, exp * 0.06, exp * 0.24);
    liverGroup.position.set(-exp * 0.34, 0, exp * 0.22);
    giGroup.position.set(exp * 0.16, -exp * 0.14, exp * 0.28);
    systemGroups.urinary.position.set(0, -exp * 0.18, -exp * 0.28);
    systemGroups.nervous.position.set(0, exp * 0.32, -exp * 0.18);
    systemGroups.endocrine.position.set(-exp * 0.22, 0.02 * exp, exp * 0.12);
    systemGroups.lymphatic.position.set(exp * 0.24, 0.04 * exp, exp * 0.18);
    systemGroups.reproductive.position.set(0, -exp * 0.26, exp * 0.22);
    systemGroups.sensory.position.set(0, exp * 0.24, exp * 0.26);

    // Check if isolatedPartId targets a sub-organ inside a parent group
    const isolatedSubObj = cfg.isolatedPartId ? subOrganGroups.get(cfg.isolatedPartId) : undefined;
    const isolatedParentId = isolatedSubObj
      ? String(isolatedSubObj.userData.parentOrganId || cfg.isolatedPartId)
      : cfg.isolatedPartId;

    const visInput = {
      allPartIds: allSelectableIds,
      hiddenPartIds: cfg.hiddenPartIds,
      isolatedPartId: isolatedParentId
    };

    const highlightTarget = cfg.highlightedPartId || null;

    for (const [orgId, grp] of organGroups.entries()) {
      const sysKey = grp.userData.systemKey as AnatomySystemKey;
      const sysOn = cfg.enabledSystems[sysKey];
      const decision = resolvePartVisibilityState(orgId, visInput);

      const isolatedMatchesGroup = cfg.isolatedPartId === orgId || isolatedParentId === orgId;
      grp.visible = Boolean(sysOn && decision.visible);
      if (sysKey === 'muscular' && mOpacity <= 0.02 && !isolatedMatchesGroup) {
        grp.visible = false;
      }
      if (sysKey === 'skeletal' && bOpacity <= 0.02 && !isolatedMatchesGroup) {
        grp.visible = false;
      }

      grp.traverse((child) => {
        const childOrgId = String(child.userData.organId || orgId);
        // Respect sub-organ explicit hide toggles
        if (child !== grp && child.userData.focusAnchorFor === childOrgId) {
          child.visible = !cfg.hiddenPartIds.has(childOrgId);
        }

        const m = (child as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
        if (!m || !('opacity' in m)) return;
        if (m.userData.__origOpacity === undefined) {
          m.userData.__origOpacity = m.opacity;
          m.userData.__origTransparent = m.transparent;
          m.userData.__origEmissiveHex = m.emissive ? m.emissive.getHex() : 0x000000;
          m.userData.__origEmissiveInt = m.emissiveIntensity ?? 0;
        }
        const isManagedLayerMat = m === muscleMat || m === boneMat || m === lungMat;
        const isSubDimmed =
          Boolean(isolatedSubObj) &&
          isolatedParentId === orgId &&
          childOrgId !== cfg.isolatedPartId;

        if (decision.dimmed || isSubDimmed) {
          m.transparent = true;
          m.opacity = Math.min(m.opacity, 0.14);
          m.depthWrite = false;
        } else if (!isManagedLayerMat) {
          m.transparent = Boolean(m.userData.__origTransparent);
          m.opacity = Number(m.userData.__origOpacity ?? 1);
          m.depthWrite = !m.transparent || m.opacity > 0.72;
        }

        // Subtle anatomical selection / tour highlight glow without washing out shading
        const isHighlighted =
          Boolean(highlightTarget) &&
          (childOrgId === highlightTarget || orgId === highlightTarget);
        if (m.emissive && !isManagedLayerMat) {
          if (isHighlighted) {
            m.emissive.setHex(0x14b8a6);
            m.emissiveIntensity = 0.22 + Math.sin(simTime * 4) * 0.08;
          } else {
            m.emissive.setHex(Number(m.userData.__origEmissiveHex ?? 0x000000));
            m.emissiveIntensity = Number(m.userData.__origEmissiveInt ?? 0);
          }
        }
      });
    }
  };

  const proceduralChildrenBackup = new Map<string, THREE.Object3D[]>();
  const gltfOverrides = new Map<string, THREE.Group>();

  const replaceOrganWithGltf = (organId: string, gltfGroup: THREE.Group): boolean => {
    const targetGrp = organGroups.get(organId);
    if (!targetGrp) return false;

    if (!proceduralChildrenBackup.has(organId)) {
      proceduralChildrenBackup.set(organId, [...targetGrp.children]);
    }
    const existingGltf = gltfOverrides.get(organId);
    if (existingGltf) {
      targetGrp.remove(existingGltf);
    }
    for (const ch of proceduralChildrenBackup.get(organId) || []) {
      ch.visible = false;
    }

    const sysKey = (targetGrp.userData.systemKey as AnatomySystemKey) || 'circulatory';
    const label = String(targetGrp.userData.partLabel || organId);
    tagOrgan(gltfGroup, organId, label, sysKey);
    gltfGroup.userData.focusAnchorFor = organId;
    gltfGroup.userData.isGltfOverride = true;
    targetGrp.add(gltfGroup);
    gltfOverrides.set(organId, gltfGroup);
    return true;
  };

  const restoreProceduralOrgan = (organId: string): boolean => {
    const targetGrp = organGroups.get(organId);
    const existingGltf = gltfOverrides.get(organId);
    if (!targetGrp || !existingGltf) return false;
    targetGrp.remove(existingGltf);
    gltfOverrides.delete(organId);
    for (const ch of proceduralChildrenBackup.get(organId) || []) {
      ch.visible = true;
    }
    return true;
  };

  const hasGltfOverride = (organId: string): boolean => gltfOverrides.has(organId);

  return {
    root,
    interactables,
    systemGroups,
    skinGroup,
    organGroups,
    subOrganGroups,
    replaceOrganWithGltf,
    restoreProceduralOrgan,
    hasGltfOverride,
    applyState
  };
}
