import assert from 'node:assert/strict';
import { readFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ROOT, readSite, writeSite } from '../lib/content.mjs';

const port = process.env.STUDIO_PORT || 4174;
const base = `http://127.0.0.1:${port}`;
const run = promisify(execFile);
const request = (path, options = {}) => fetch(base + path, options);
const original = await readSite();
const token = (await (await request('/api/session')).json()).token;
const headers = { 'Content-Type': 'application/json', 'X-Studio-Token': token, 'Origin': base };
const altMap = () => Object.fromEntries(original.media.map((asset) => [asset.id, asset.alt]));
const save = (vision, mediaAlt = altMap()) => request('/api/vision', { method: 'PUT', headers, body: JSON.stringify({ heading: vision.heading, visible: vision.visible, approved: vision.approved, scrollDistance: vision.scrollDistance, transitionRange: vision.transitionRange, imageWidth: vision.imageWidth, scenes: vision.scenes, mediaAlt }) });
const imported = [];

try {
  assert.equal((await request('/api/vision', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
  const updated = structuredClone(original.vision);
  updated.heading = 'Temporary vision heading';
  updated.scrollDistance = 270;
  updated.transitionRange = 0.4;
  updated.imageWidth = 740;
  updated.scenes.reverse();
  updated.scenes[0].headline = 'Temporary vision scene';
  updated.scenes[0].supportingText = 'Saved through Studio for verification.';
  updated.scenes[0].focalX = 44;
  const response = await save(updated);
  if (!response.ok) throw new Error(`Vision save failed: ${await response.text()}`);
  const saved = await readSite();
  assert.equal(saved.vision.heading, 'Temporary vision heading');
  assert.equal(saved.vision.scenes[0].id, updated.scenes[0].id);
  assert.equal(saved.vision.scenes[0].focalX, 44);
  assert.deepEqual(saved.vision.statements, original.vision.statements);
  assert.equal(saved.about.purpose, original.about.purpose);
  const home = await (await request('/preview/')).text();
  assert.ok(home.includes('Temporary vision scene'));
  assert.ok(home.includes('Saved through Studio for verification.'));
  assert.ok(home.indexOf(updated.scenes[0].id) < home.indexOf(updated.scenes[2].id));
  for (const setting of ['--vision-scroll:270svh', '--vision-range:0.4', '--vision-image-width:740px']) assert.ok(home.includes(setting), setting);

  const duplicate = structuredClone(updated);
  duplicate.scenes[1].id = duplicate.scenes[0].id;
  assert.equal((await save(duplicate)).status, 400);
  const invalidMedia = structuredClone(updated);
  invalidMedia.scenes[1].mediaId = 'missing-media';
  assert.equal((await save(invalidMedia)).status, 400);
  assert.equal((await readSite()).vision.heading, 'Temporary vision heading');

  const source = await readFile(resolve(ROOT, 'assets/work/portico-room.webp'));
  const upload = await request('/api/media', { method: 'POST', headers, body: JSON.stringify({ kind: 'vision-photo', sceneId: updated.scenes[0].id, name: 'vision-smoke.webp', alt: 'Temporary vision import', base64: source.toString('base64') }) });
  if (upload.status !== 201) throw new Error(`Vision image import failed: ${await upload.text()}`);
  const asset = await upload.json(); imported.push(asset);
  assert.ok(asset.path.startsWith('/media/vision/'));
  assert.equal((await request(asset.path)).status, 200);
  assert.equal((await request(asset.thumbnail)).status, 200);
  assert.equal((await readSite()).vision.scenes[0].mediaId, asset.id);
  assert.ok((await (await request('/preview/')).text()).includes(asset.path));

  const withAdded = structuredClone((await readSite()).vision);
  withAdded.scenes.push({ id: 'vision-smoke-extra', headline: 'Temporary extra scene', supportingText: null, mediaId: original.vision.scenes[0].mediaId, focalX: 50, focalY: 50, visible: true });
  const mediaAlt = Object.fromEntries((await readSite()).media.map((item) => [item.id, item.alt]));
  const add = await save(withAdded, mediaAlt);
  if (!add.ok) throw new Error(`Vision scene add failed: ${await add.text()}`);
  assert.equal((await readSite()).vision.scenes.length, original.vision.scenes.length + 1);
  const hideScene = structuredClone((await readSite()).vision);
  hideScene.scenes.find((scene) => scene.id === 'vision-smoke-extra').visible = false;
  const hide = await save(hideScene, mediaAlt);
  if (!hide.ok) throw new Error(`Vision scene visibility failed: ${await hide.text()}`);
  assert.ok(!(await (await request('/preview/')).text()).includes('data-vision-id="vision-smoke-extra"'));
  const removed = structuredClone((await readSite()).vision);
  removed.scenes = removed.scenes.filter((scene) => scene.id !== 'vision-smoke-extra');
  const remove = await save(removed, mediaAlt);
  if (!remove.ok) throw new Error(`Vision scene removal failed: ${await remove.text()}`);
  const off = { ...(await readSite()).vision, visible: false };
  const sectionOff = await save(off, mediaAlt);
  if (!sectionOff.ok) throw new Error(`Vision section visibility failed: ${await sectionOff.text()}`);
  assert.ok(!(await (await request('/preview/')).text()).includes('class="vision-journey"'));
  console.log('Vision Studio smoke passed: protected statements, scene edit/order/add/remove/hide, motion settings, media import and section visibility.');
} finally {
  await writeSite(original);
  for (const asset of imported) {
    await rm(resolve(ROOT, 'public', asset.path.slice(1)), { force: true });
    await rm(resolve(ROOT, 'public', asset.thumbnail.slice(1)), { force: true });
  }
  await run(process.execPath, [resolve(ROOT, 'scripts/build.mjs')], { cwd: ROOT });
}
