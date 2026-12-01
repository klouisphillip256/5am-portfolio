import test from 'node:test';
import assert from 'node:assert/strict';
import { readSite, validateSite } from '../lib/content.mjs';

test('vision scenes keep unique IDs and valid media relationships', async () => {
  const original = await readSite();
  assert.ok(original.vision.scenes.length >= 1);
  const duplicate = structuredClone(original);
  duplicate.vision.scenes.push({ ...structuredClone(duplicate.vision.scenes[0]) });
  assert.throws(() => validateSite(duplicate), /vision|scene|unique/i);
  const missingMedia = structuredClone(original);
  missingMedia.vision.scenes[0].mediaId = 'missing-media';
  assert.throws(() => validateSite(missingMedia), /vision|media/i);
});

test('vision motion controls and scene visibility are validated', async () => {
  const original = await readSite();
  const distance = structuredClone(original);
  distance.vision.scrollDistance = 9999;
  assert.throws(() => validateSite(distance), /vision|scroll/i);
  const range = structuredClone(original);
  range.vision.transitionRange = 0;
  assert.throws(() => validateSite(range), /vision|transition/i);
  const visible = structuredClone(original);
  visible.vision.scenes[0].visible = 'yes';
  assert.throws(() => validateSite(visible), /vision|visible|status/i);
});
