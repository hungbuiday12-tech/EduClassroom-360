import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  ATLAS_LAYER_DEFINITIONS,
  AtlasManifestJson,
  buildAtlasIndex,
  computeAnatomyClipPlaneParams,
  describeAnatomicalRegionFromBounds,
  translateAnatomyNameToVi
} from './anatomyAtlasTypes';
import { computeAtlasPresetCameraPose, computeFocusPoseFromBox3 } from './bioCameraFocus';
import { indexGltfSubMeshes } from './bioAnatomyAssetSystem';

function loadJsonManifest(filename: string): AtlasManifestJson {
  const fullPath = path.resolve(process.cwd(), 'public/assets/anatomy/atlas', filename);
  const raw = fs.readFileSync(fullPath, 'utf8');
  return JSON.parse(raw) as AtlasManifestJson;
}

test('Male BodyParts3D 4.0 dataset indexes exact real mesh & FMA concept counts without inflation', () => {
  const manifest = loadJsonManifest('atlas-male.json');
  const indexed = buildAtlasIndex(manifest);

  assert.equal(indexed.realMeshCount, 2234);
  assert.equal(indexed.namedConceptCount, 3432);
  assert.equal(manifest.chunks.length, 15);
  assert.ok(indexed.structures.length >= 2234);

  // Ensure every single chunk path is local and exists on disk
  for (const ch of manifest.chunks) {
    assert.ok(ch.url.startsWith('./assets/anatomy/atlas/'), `Expected local chunk path: ${ch.url}`);
    const chunkDisk = path.resolve(process.cwd(), 'public', ch.url.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(chunkDisk), `Missing chunk on disk: ${chunkDisk}`);
  }

  // Verify real core organs exist in indexed records
  const heart = indexed.structures.find(
    (s) => s.nameEn.toLowerCase() === 'heart' || s.fmaId === 'FMA7088'
  );
  assert.ok(heart, 'Heart (FMA7088) must exist');
  assert.equal(heart.layerKey, 'circulatory');
  assert.ok(heart.meshIds.length >= 1);

  const femur = indexed.structures.find((s) => /left femur/i.test(s.nameEn));
  assert.ok(femur, 'Left femur must exist');
  assert.equal(femur.layerKey, 'skeletal');

  const stomach = indexed.structures.find((s) => /^stomach$/i.test(s.nameEn));
  assert.ok(stomach, 'Stomach must exist');
  assert.equal(stomach.layerKey, 'digestive');

  // Layer stats sum must match exact realMeshCount (zero fake or double-counted meshes)
  const layerMeshSum = ATLAS_LAYER_DEFINITIONS.reduce(
    (sum, def) => sum + indexed.layerStats[def.key].meshCount,
    0
  );
  assert.equal(layerMeshSum, indexed.realMeshCount);
});

test('Female HuBMAP HRA dataset indexes 1220 real meshes including brain regions and female reproductive organs', () => {
  const manifest = loadJsonManifest('atlas-female.json');
  const indexed = buildAtlasIndex(manifest);

  assert.equal(indexed.realMeshCount, 1220);
  assert.equal(indexed.namedConceptCount, 1439);
  assert.ok(indexed.layerStats.reproductive.meshCount >= 38);
  assert.ok(indexed.layerStats.nervous.meshCount >= 283);

  const uterus = indexed.structures.find((s) => /uterus/i.test(s.nameEn));
  assert.ok(uterus, 'Female dataset should include Uterus');
  assert.equal(uterus.layerKey, 'reproductive');
});

test('Anatomical name translation & spatial region description produce Vietnamese + Latin + bounding region', () => {
  const tHeart = translateAnatomyNameToVi('Left ventricle of heart', 'circulatory');
  assert.match(tHeart.nameVi, /Tâm thất/i);
  assert.match(tHeart.nameVi, /Trái/i);

  const tTooth = translateAnatomyNameToVi('Left maxillary first premolar', 'skeletal');
  assert.match(tTooth.nameVi, /Trái/i);

  const headLoc = describeAnatomicalRegionFromBounds([
    [-0.08, 1.56, -0.09],
    [0.08, 1.7, 0.09]
  ]);
  assert.match(headLoc, /Đầu|Mặt/i);

  const legLoc = describeAnatomicalRegionFromBounds([
    [-0.14, 0.4, -0.06],
    [-0.02, 0.78, 0.06]
  ]);
  assert.match(legLoc, /Chi dưới|Đùi/i);
});

test('Cross-section clipping planes compute exact normals and midpoint constants across bounds', () => {
  const minB: [number, number, number] = [-0.3, 0.0, -0.15];
  const maxB: [number, number, number] = [0.3, 1.7, 0.15];

  assert.equal(computeAnatomyClipPlaneParams('none', 0, minB, maxB), null);

  const sag = computeAnatomyClipPlaneParams('sagittal', 0, minB, maxB, false)!;
  assert.deepEqual(sag.normal, [-1, 0, 0]);
  assert.ok(Math.abs(sag.constant - 0) < 1e-6);

  const sagFlip = computeAnatomyClipPlaneParams('sagittal', 0.5, minB, maxB, true)!;
  assert.deepEqual(sagFlip.normal, [1, 0, 0]);
  assert.ok(Math.abs(sagFlip.constant - -0.15) < 1e-6);

  const trans = computeAnatomyClipPlaneParams('transverse', 0, minB, maxB, false)!;
  assert.deepEqual(trans.normal, [0, -1, 0]);
  assert.ok(Math.abs(trans.constant - 0.85) < 1e-6);

  const cor = computeAnatomyClipPlaneParams('coronal', 0, minB, maxB, false)!;
  assert.deepEqual(cor.normal, [0, 0, -1]);
  assert.ok(Math.abs(cor.constant - 0) < 1e-6);
});

test('Camera focus frames millimeter-scale structures (tooth) closely and computes all 8 standard views', () => {
  const toothBox = new THREE.Box3(
    new THREE.Vector3(0.012, 1.54, 0.062),
    new THREE.Vector3(0.024, 1.555, 0.072)
  );
  const cam = new THREE.Vector3(0.8, 1.0, 2.2);
  const tgt = new THREE.Vector3(0, 0.85, 0);

  const pose = computeFocusPoseFromBox3(toothBox, {
    fovDeg: 38,
    aspect: 1.4,
    padding: 1.55,
    minRadius: 0.015,
    minDistance: 0.06,
    maxDistance: 6.5,
    currentCameraPos: cam,
    currentTarget: tgt
  });

  const toothCenter = new THREE.Vector3();
  toothBox.getCenter(toothCenter);
  assert.ok(pose.target.distanceTo(toothCenter) < 1e-6);
  const dist = pose.position.distanceTo(toothCenter);
  assert.ok(dist >= 0.06 && dist < 0.25, `Expected tight tooth framing, got distance=${dist}`);

  const fullBox = new THREE.Box3(new THREE.Vector3(-0.3, 0, -0.15), new THREE.Vector3(0.3, 1.7, 0.15));
  for (const view of ['front', 'back', 'left', 'right', 'top', 'bottom', 'iso', 'reset'] as const) {
    const p = computeAtlasPresetCameraPose(view, fullBox, 38, 1.5);
    assert.ok(Number.isFinite(p.position.x) && Number.isFinite(p.position.y) && Number.isFinite(p.position.z));
    assert.ok(p.position.distanceTo(p.target) > 0.5);
  }
});

test('indexGltfSubMeshes indexes nested GLTF scene meshes independently without merging geometry', () => {
  const root = new THREE.Group();
  const heartGroup = new THREE.Group();
  heartGroup.name = 'Heart_Root';
  const lv = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
  lv.name = 'Left_Ventricle';
  const rv = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
  rv.name = 'Right_Ventricle';
  heartGroup.add(lv, rv);

  const kidney = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.06));
  kidney.name = 'Left_Kidney';
  root.add(heartGroup, kidney);

  const indexed = indexGltfSubMeshes(root);
  assert.equal(indexed.length, 3);
  assert.equal(indexed[0].systemKey, 'circulatory');
  assert.equal(indexed[1].systemKey, 'circulatory');
  assert.equal(indexed[2].systemKey, 'urinary');
  assert.equal(indexed[0].parentNodeName, 'Heart_Root');
});
