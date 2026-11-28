import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANATOMY_ATLAS_CATALOG,
  ANATOMY_GUIDED_TOURS,
  ANATOMY_QUIZ_DECK,
  ASTRA_QUICK_SYSTEMS,
  getQuickSystemSpec,
  getStructureSpec,
  matchAnatomyQuizAnswer,
  normalizeAnatomyText,
  searchAnatomyStructures
} from './humanAnatomyAtlasData';

test('ASTRA_QUICK_SYSTEMS exposes all 6 anatomical quick-toggle filters', () => {
  const ids = ASTRA_QUICK_SYSTEMS.map((s) => s.id);
  assert.deepEqual(ids, ['skeleton', 'viscera', 'muscular', 'nervous', 'vascular', 'all']);
  const skel = getQuickSystemSpec('skeleton');
  assert.equal(skel.enabledSystems.skeletal, true);
  assert.equal(skel.enabledSystems.digestive, false);
  const all = getQuickSystemSpec('all');
  assert.equal(Object.values(all.enabledSystems).every(Boolean), true);
});

test('ANATOMY_ATLAS_CATALOG includes composite organs and individual clickable sub-structures', () => {
  const searchEmpty = searchAnatomyStructures('');
  assert.ok(searchEmpty.composites.length >= 6);
  assert.ok(searchEmpty.individuals.length >= 16);

  const searchGaster = searchAnatomyStructures('gaster');
  assert.ok(searchGaster.individuals.some((s) => s.id === 'stomach'));

  const searchTiengVietKhongDau = searchAnatomyStructures('la lach');
  assert.ok(searchTiengVietKhongDau.individuals.some((s) => s.id === 'spleen'));
});

test('All guided tour steps and quiz items resolve cleanly to catalog structures', () => {
  assert.ok(ANATOMY_GUIDED_TOURS.length >= 4);
  for (const tour of ANATOMY_GUIDED_TOURS) {
    assert.ok(tour.steps.length >= 4, `Tour ${tour.id} should have >=4 steps`);
    for (const step of tour.steps) {
      assert.ok(
        getStructureSpec(step.targetStructureId),
        `Missing catalog spec for tour target ${step.targetStructureId}`
      );
    }
  }
  for (const q of ANATOMY_QUIZ_DECK) {
    assert.ok(getStructureSpec(q.structureId), `Missing catalog spec for quiz ${q.structureId}`);
  }
});

test('matchAnatomyQuizAnswer supports Vietnamese with/without diacritics and Latin nomenclature', () => {
  const stomachQ = ANATOMY_QUIZ_DECK.find((q) => q.id === 'q_stomach')!;
  assert.equal(normalizeAnatomyText('Dạ dày'), 'da day');
  assert.equal(matchAnatomyQuizAnswer(stomachQ, 'Dạ dày'), true);
  assert.equal(matchAnatomyQuizAnswer(stomachQ, 'da day'), true);
  assert.equal(matchAnatomyQuizAnswer(stomachQ, 'Gaster'), true);
  assert.equal(matchAnatomyQuizAnswer(stomachQ, 'Tim'), false);

  const heartQ = ANATOMY_QUIZ_DECK.find((q) => q.id === 'q_heart')!;
  assert.equal(matchAnatomyQuizAnswer(heartQ, 'Cor'), true);
  assert.equal(matchAnatomyQuizAnswer(heartQ, 'tim'), true);
});
