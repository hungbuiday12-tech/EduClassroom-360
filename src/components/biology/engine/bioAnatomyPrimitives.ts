import * as THREE from 'three';
import type { AnatomySystemKey } from './bioAnatomyBuilder';

export function tagOrgan(
  obj: THREE.Object3D,
  organId: string,
  partLabel: string,
  system: AnatomySystemKey | 'skin'
): void {
  obj.userData.organId = organId;
  obj.userData.partId = organId;
  obj.userData.partLabel = partLabel;
  obj.userData.systemKey = system;
  obj.traverse((child) => {
    if (!child.userData.organId) {
      child.userData.organId = organId;
      child.userData.partId = organId;
      child.userData.partLabel = partLabel;
    }
    child.userData.parentOrganId = organId;
    child.userData.systemKey = system;
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

/**
 * Tags an individual anatomical sub-structure (e.g., 'stomach', 'spleen', 'right_lung')
 * inside a parent organGroup so clicking in 3D or focusing from Search/Tours zooms tightly
 * onto that exact sub-structure while preserving parentOrganId for system-level GLB/hide actions.
 */
export function tagSubOrgan(
  obj: THREE.Object3D,
  subOrganId: string,
  parentOrganId: string,
  partLabel: string,
  system: AnatomySystemKey,
  subGroupMap?: Map<string, THREE.Object3D>
): void {
  obj.userData.organId = subOrganId;
  obj.userData.partId = subOrganId;
  obj.userData.parentOrganId = parentOrganId;
  obj.userData.partLabel = partLabel;
  obj.userData.systemKey = system;
  obj.userData.focusAnchorFor = subOrganId;
  if (subGroupMap) {
    subGroupMap.set(subOrganId, obj);
  }
  obj.traverse((child) => {
    child.userData.organId = subOrganId;
    child.userData.partId = subOrganId;
    child.userData.parentOrganId = parentOrganId;
    child.userData.partLabel = partLabel;
    child.userData.systemKey = system;
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

export function buildSculptedLobeGeometry(
  rx: number,
  ry: number,
  rz: number,
  segmentsW: number,
  segmentsH: number,
  deformFn: (v: THREE.Vector3, n: THREE.Vector3) => void
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, segmentsW, segmentsH);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.copy(v).normalize();
    v.set(v.x * rx, v.y * ry, v.z * rz);
    deformFn(v, n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildLatheLimb(
  profile: Array<[number, number]>,
  radialSegs = 20,
  scaleX = 1,
  scaleZ = 1
): THREE.BufferGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  if (scaleX !== 1 || scaleZ !== 1) {
    geo.scale(scaleX, 1, scaleZ);
    geo.computeVertexNormals();
  }
  return geo;
}

export function buildTube(
  points: Array<[number, number, number]>,
  radius: number,
  tubularSegs = 24,
  radialSegs = 12,
  taper?: (t: number) => number
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
  if (taper) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const ringIdx = Math.floor(i / (radialSegs + 1));
      const t = Math.min(1, ringIdx / tubularSegs);
      const center = curve.getPointAt(t);
      const scale = taper(t);
      v.fromBufferAttribute(pos, i).sub(center).multiplyScalar(scale).add(center);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
  }
  return geo;
}

/**
 * Builds an anatomically contoured translucent outer human silhouette (head with brow/nose/jaw/ears,
 * neck & trapezius slope, thoracic chest & waist/pelvis contour, arms with hands, legs with feet).
 */
export function buildAnatomicalSkinShell(
  skinGroup: THREE.Group,
  skinMat: THREE.MeshPhysicalMaterial,
  segHi: number,
  segMed: number
): void {
  // Sculpted torso + neck + pelvis
  const torsoSkinGeo = buildLatheLimb(
    [
      [0.01, -0.34],
      [0.25, -0.26],
      [0.375, -0.08], // hip/pelvis
      [0.305, 0.16], // natural waist
      [0.38, 0.5], // lower ribcage
      [0.445, 0.72], // chest/pectoral
      [0.46, 0.84], // broad shoulders
      [0.145, 0.96], // neck base
      [0.12, 1.15], // upper neck
      [0.02, 1.24]
    ],
    segHi,
    1.18,
    0.76
  );
  const torsoSkin = new THREE.Mesh(torsoSkinGeo, skinMat);
  skinGroup.add(torsoSkin);

  // Sculpted anatomical head (cranial dome + facial plane + brow/nose bridge + chin + ears)
  const headGeo = buildSculptedLobeGeometry(0.195, 0.255, 0.225, segHi, segMed, (v, n) => {
    // Taper jaw/chin anteriorly & inferiorly
    if (v.y < -0.04) {
      const t = Math.min(1, Math.abs(v.y + 0.04) / 0.21);
      v.x *= 1 - t * 0.42;
      if (v.z > 0) v.z *= 1 - t * 0.12;
    }
    // Slight occiput rounding posteriorly
    if (v.y > 0.02 && v.z < 0) v.z *= 1.07;
    // Cheekbone / brow contour + gentle nose ridge
    if (n.z > 0.72 && Math.abs(n.x) < 0.24 && n.y > -0.35 && n.y < 0.25) {
      v.z += 0.026 * (1 - Math.abs(n.x) / 0.24);
    }
    // Subtle orbital recesses
    if (n.z > 0.68 && Math.abs(n.x) > 0.18 && Math.abs(n.x) < 0.48 && n.y > 0.0 && n.y < 0.3) {
      v.z -= 0.016;
    }
  });
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.position.set(0, 1.445, 0.01);
  skinGroup.add(headMesh);

  for (const side of [-1, 1]) {
    // Ears
    const ear = new THREE.Mesh(
      buildSculptedLobeGeometry(0.022, 0.056, 0.036, 10, 8, (v) => {
        if (v.z < 0) v.x += side * 0.008;
      }),
      skinMat
    );
    ear.position.set(side * 0.195, 1.425, -0.012);
    ear.rotation.y = side * 0.22;
    skinGroup.add(ear);

    // Sculpted Arm + Forearm + Hand
    const armGeo = buildLatheLimb(
      [
        [0.036, -0.72], // wrist
        [0.058, -0.46], // mid forearm
        [0.078, -0.22], // upper forearm
        [0.08, -0.08], // elbow
        [0.095, 0.1], // bicep mid
        [0.115, 0.24], // deltoid cap
        [0.055, 0.3]
      ],
      16,
      0.94,
      0.94
    );
    const arm = new THREE.Mesh(armGeo, skinMat);
    arm.position.set(side * 0.56, 0.54, 0.0);
    arm.rotation.z = side * 0.17;
    skinGroup.add(arm);

    const hand = new THREE.Mesh(
      buildSculptedLobeGeometry(0.034, 0.082, 0.052, 12, 10, (v) => {
        if (v.y < -0.03) v.x *= 0.85;
      }),
      skinMat
    );
    hand.position.set(side * 0.705, -0.23, 0.035);
    hand.rotation.z = side * 0.16;
    skinGroup.add(hand);

    // Sculpted Thigh + Knee + Calf + Ankle + Foot
    const legGeo = buildLatheLimb(
      [
        [0.055, -1.48], // ankle
        [0.082, -1.24], // lower calf
        [0.106, -0.98], // gastrocnemius swell
        [0.088, -0.68], // knee
        [0.135, -0.36], // mid thigh
        [0.168, -0.04], // upper thigh
        [0.11, 0.09]
      ],
      18,
      0.96,
      1.02
    );
    const leg = new THREE.Mesh(legGeo, skinMat);
    leg.position.set(side * 0.225, -0.22, 0.01);
    leg.rotation.z = side * -0.03;
    skinGroup.add(leg);

    const foot = new THREE.Mesh(
      buildSculptedLobeGeometry(0.068, 0.044, 0.145, 14, 10, (v) => {
        if (v.y < 0) v.y *= 0.35;
        if (v.z > 0.05) v.x *= 0.86;
      }),
      skinMat
    );
    foot.position.set(side * 0.215, -1.705, 0.068);
    skinGroup.add(foot);
  }
}
