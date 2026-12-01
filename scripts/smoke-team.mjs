import assert from 'node:assert/strict';
import { readFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ROOT, readSite, writeSite } from '../lib/content.mjs';

const port = process.env.STUDIO_PORT || 4174;
const base = `http://127.0.0.1:${port}`;
const request = (path, options = {}) => fetch(base + path, options);
const original = await readSite();
const token = (await (await request('/api/session')).json()).token;
const headers = { 'Content-Type': 'application/json', 'X-Studio-Token': token, Origin: base };
const run = promisify(execFile);
const imported = [];
const altMap = () => Object.fromEntries((original.media).map((media) => [media.id, media.alt]));
const save = (teamMembers, teamCarousel = original.teamCarousel, mediaAlt = altMap()) => request('/api/team', { method: 'PUT', headers, body: JSON.stringify({ teamMembers, teamCarousel, mediaAlt }) });

try {
  assert.equal((await request('/api/team', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
  const members = structuredClone(original.teamMembers).reverse().map((member, order) => ({ ...member, order }));
  members[2].leadership = true;
  members[0].name = 'Temporary team profile';
  members[0].role = 'Temporary role for Studio test';
  members[0].approved = true;
  members[0].placeholder = false;
  members[0].department = 'Temporary department';
  members[0].biography = 'Temporary biography for Studio test.';
  members[0].professionalLinks = [{ label: 'Temporary professional profile', url: 'https://example.test/profile', approved: true }];
  const carousel = { ...original.teamCarousel, speed: 36, direction: 'right', portraitWidth: 390, aspectRatio: 0.9, gap: 40, leadershipFirst: true, pauseOnHover: false };
  const response = await save(members, carousel);
  if (!response.ok) throw new Error(`Team save failed: ${await response.text()}`);
  const saved = await readSite();
  assert.equal(saved.teamMembers[0].name, 'Temporary team profile');
  assert.equal(saved.teamCarousel.speed, 36);
  const home = await (await request('/preview/')).text();
  assert.ok(home.includes('Temporary team profile'));
  assert.ok(home.includes('Temporary role for Studio test'));
  assert.ok(home.includes('https://example.test/profile'));
  assert.ok(home.includes('data-speed="36"'));
  assert.ok(home.indexOf(`data-team-id="${members[2].id}"`) < home.indexOf(`data-team-id="${members[0].id}"`));

  const broken = structuredClone(members);
  broken[1].portraitMediaId = 'missing';
  assert.equal((await save(broken, carousel)).status, 400);
  assert.equal((await readSite()).teamMembers[1].portraitMediaId, members[1].portraitMediaId);

  const source = await readFile(resolve(ROOT, 'assets/work/masheda-launch.webp'));
  const upload = await request('/api/media', { method: 'POST', headers, body: JSON.stringify({ kind: 'team-portrait', memberId: members[0].id, name: 'team-smoke.webp', alt: 'Temporary team portrait test image', base64: source.toString('base64') }) });
  if (upload.status !== 201) throw new Error(`Team portrait import failed: ${await upload.text()}`);
  const asset = await upload.json(); imported.push(asset);
  assert.ok(asset.path.startsWith(`/media/team/${members[0].id}/`));
  assert.equal((await request(asset.path)).status, 200);
  assert.equal((await readSite()).teamMembers.find((member) => member.id === members[0].id).portraitMediaId, asset.id);
  assert.ok((await (await request('/preview/')).text()).includes(asset.path));

  const afterImport = structuredClone((await readSite()).teamMembers);
  const mediaAlt = { ...altMap(), [asset.id]: asset.alt };
  const hidden = afterImport.map((member) => ({ ...member, visible: member.id !== members[0].id }));
  const hide = await save(hidden, carousel, mediaAlt);
  if (!hide.ok) throw new Error(`Team visibility failed: ${await hide.text()}`);
  assert.ok(!(await (await request('/preview/')).text()).includes('Temporary team profile'));
  const one = hidden.map((member) => ({ ...member, visible: member.id === hidden[1].id }));
  const oneSave = await save(one, carousel, mediaAlt);
  if (!oneSave.ok) throw new Error(`Single team member save failed: ${await oneSave.text()}`);
  assert.ok((await (await request('/preview/')).text()).includes('class="team-single"'));
  const empty = one.map((member) => ({ ...member, visible: false }));
  const emptySave = await save(empty, carousel, mediaAlt);
  if (!emptySave.ok) throw new Error(`Empty team save failed: ${await emptySave.text()}`);
  assert.ok((await (await request('/preview/')).text()).includes('class="team-empty"'));
  const removed = empty.filter((member) => member.id !== empty[0].id);
  const remove = await save(removed, carousel, mediaAlt);
  if (!remove.ok) throw new Error(`Team removal failed: ${await remove.text()}`);
  assert.equal((await readSite()).teamMembers.length, original.teamMembers.length - 1);
  const sectionOff = await save(removed, { ...carousel, visible: false }, mediaAlt);
  if (!sectionOff.ok) throw new Error(`Team section visibility failed: ${await sectionOff.text()}`);
  const offPage = await (await request('/preview/')).text();
  assert.ok(!offPage.includes('class="team-gallery'));
  assert.ok(!offPage.includes('href="#team"'));
  console.log('Team Studio smoke passed: member edits, leadership, links, motion, import, visibility, single/empty and removal.');
} finally {
  await writeSite(original);
  for (const asset of imported) {
    await rm(resolve(ROOT, 'public', asset.path.slice(1)), { force: true });
    await rm(resolve(ROOT, 'public', asset.thumbnail.slice(1)), { force: true });
  }
  await run(process.execPath, [resolve(ROOT, 'scripts/build.mjs')], { cwd: ROOT });
}
