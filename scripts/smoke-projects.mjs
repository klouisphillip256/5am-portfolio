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
const save = (projects, portfolio = original.portfolio, mediaAlt = Object.fromEntries(original.media.map((asset) => [asset.id, asset.alt]))) => request('/api/projects', { method: 'PUT', headers, body: JSON.stringify({ projects, portfolio, mediaAlt }) });
const imported = [];

try {
  assert.equal((await request('/api/projects', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
  const first = original.projects.find((project) => project.id === 'project-portico-sample');
  assert.ok(first);
  const initialPage = await (await request(`/work/${first.slug}/`)).text();
  assert.ok(initialPage.includes(first.title));
  assert.ok(initialPage.includes('noindex,follow'));
  assert.equal((await request('/work/factory-groundbreaking/')).status, 404);

  const changed = structuredClone(original.projects).reverse().map((project, order) => ({ ...project, order }));
  const portico = changed.find((project) => project.id === first.id);
  portico.title = 'Temporary verified project title';
  portico.shortDescription = 'Temporary verified project description.';
  portico.seo.title = 'Temporary project SEO | 5AM';
  portico.seo.description = 'Temporary project SEO description.';
  portico.serviceIds = ['service-brand-development'];
  portico.galleryMediaIds = ['work-portico'];
  const motion = { ...original.portfolio, visible: true, foregroundScale: 1.65, photoWidth: 810, aspectRatio: 1.4, perspective: 1200, scrollDistance: 260, depthSpacing: 300, transitionRange: 0.4, fade: false, captionTransition: false };
  const response = await save(changed, motion);
  if (!response.ok) throw new Error(`Project save failed: ${await response.text()}`);
  const saved = await readSite();
  assert.equal(saved.projects.find((project) => project.id === first.id).title, portico.title);
  assert.equal(saved.portfolio.foregroundScale, 1.65);
  assert.ok(saved.clients.find((client) => client.id === 'client-portico').projectIds.includes(first.id));
  assert.ok(saved.services.find((service) => service.id === 'service-brand-development').relatedProjectIds.includes(first.id));
  const home = await (await request('/preview/')).text();
  assert.ok(home.includes('Temporary verified project title'));
  assert.ok(home.indexOf('Masheda Foods portfolio sample') < home.indexOf('Temporary verified project title'));
  for (const setting of ['--project-foreground:1.65', '--project-photo-width:810px', '--project-ratio:1.4', '--project-perspective:1200px', '--project-scroll:260svh', '--project-depth:300px', '--project-range:0.4', 'data-fade="false"', 'data-caption-transition="false"']) assert.ok(home.includes(setting), setting);
  const page = await (await request(`/work/${first.slug}/`)).text();
  assert.ok(page.includes('Temporary verified project title'));
  assert.ok(page.includes('Temporary verified project description.'));
  assert.ok(page.includes('Temporary project SEO | 5AM'));
  assert.ok(page.includes('Temporary project SEO description.'));

  const duplicate = structuredClone(changed);
  duplicate[1].slug = duplicate[0].slug;
  assert.equal((await save(duplicate, motion)).status, 400);
  const broken = structuredClone(changed);
  broken[1].clientId = 'missing-client';
  assert.equal((await save(broken, motion)).status, 400);
  assert.equal((await readSite()).projects.find((project) => project.id === first.id).title, portico.title);

  const source = await readFile(resolve(ROOT, 'assets/work/portico-room.webp'));
  const upload = await request('/api/media', { method: 'POST', headers, body: JSON.stringify({ kind: 'project-photo', projectId: first.id, name: 'project-smoke.webp', alt: 'Temporary project import', base64: source.toString('base64') }) });
  if (upload.status !== 201) throw new Error(`Project media import failed: ${await upload.text()}`);
  const asset = await upload.json(); imported.push(asset);
  assert.ok(asset.path.startsWith('/media/projects/client-portico/portico-portfolio-sample/'));
  assert.equal((await request(asset.path)).status, 200);
  assert.equal((await request(asset.thumbnail)).status, 200);
  assert.ok((await readSite()).projects.find((project) => project.id === first.id).galleryMediaIds.includes(asset.id));

  const ordered = structuredClone((await readSite()).projects);
  ordered.find((project) => project.id === first.id).galleryMediaIds = [asset.id, 'work-portico'];
  ordered.find((project) => project.id === first.id).coverMediaId = asset.id;
  ordered.find((project) => project.id === first.id).approved = true;
  const mediaAlt = Object.fromEntries((await readSite()).media.map((item) => [item.id, item.alt]));
  const approve = await save(ordered, motion, mediaAlt);
  if (!approve.ok) throw new Error(`Project gallery save failed: ${await approve.text()}`);
  const approvedPage = await (await request(`/work/${first.slug}/`)).text();
  assert.ok(approvedPage.includes('noindex,follow'));
  assert.ok(approvedPage.indexOf(asset.path) < approvedPage.lastIndexOf('/media/work/portico-room.webp'));
  const clients = structuredClone((await readSite()).clients);
  clients.find((client) => client.id === 'client-portico').approved = true;
  const clientApproval = await request('/api/clients', { method: 'PUT', headers, body: JSON.stringify({ clients, gallery: original.clientGallery, mediaAlt }) });
  if (!clientApproval.ok) throw new Error(`Related-project client approval failed: ${await clientApproval.text()}`);
  assert.ok(!(await (await request(`/work/${first.slug}/`)).text()).includes('noindex,follow'));
  assert.ok((await (await request('/services/brand-development/')).text()).includes(`/work/${first.slug}/`));

  const hidden = structuredClone((await readSite()).projects);
  hidden.find((project) => project.id === first.id).visible = false;
  const hide = await save(hidden, motion, mediaAlt);
  if (!hide.ok) throw new Error(`Project hide failed: ${await hide.text()}`);
  assert.equal((await request(`/work/${first.slug}/`)).status, 404);
  assert.ok(!(await (await request('/services/brand-development/')).text()).includes(`/work/${first.slug}/`));
  const created = structuredClone((await readSite()).projects);
  created.push({ ...structuredClone(first), id: 'project-temporary-smoke', slug: 'temporary-smoke-project', title: 'Temporary smoke project', serviceIds: [], galleryMediaIds: [], shortDescription: null, featured: false, visible: false, approved: false, order: Math.max(...created.map((project) => project.order)) + 1, seo: { title: 'Temporary smoke project | 5AM', description: 'Temporary draft project for Studio verification.', socialMediaId: null } });
  const create = await save(created, motion, mediaAlt);
  if (!create.ok) throw new Error(`Project creation failed: ${await create.text()}`);
  assert.ok((await readSite()).projects.some((project) => project.id === 'project-temporary-smoke'));
  assert.equal((await request('/work/temporary-smoke-project/')).status, 404);
  const remove = await save(created.filter((project) => project.id !== 'project-temporary-smoke'), motion, mediaAlt);
  if (!remove.ok) throw new Error(`Project removal failed: ${await remove.text()}`);
  assert.ok(!(await readSite()).projects.some((project) => project.id === 'project-temporary-smoke'));
  const sectionOff = await save((await readSite()).projects, { ...motion, visible: false }, mediaAlt);
  if (!sectionOff.ok) throw new Error(`Portfolio visibility failed: ${await sectionOff.text()}`);
  assert.ok(!(await (await request('/preview/')).text()).includes('class="project-journey"'));
  console.log('Project Studio smoke passed: persistence, associations, motion, direct pages, SEO, gallery import/order, related services and visibility.');
} finally {
  await writeSite(original);
  for (const asset of imported) {
    await rm(resolve(ROOT, 'public', asset.path.slice(1)), { force: true });
    await rm(resolve(ROOT, 'public', asset.thumbnail.slice(1)), { force: true });
  }
  await run(process.execPath, [resolve(ROOT, 'scripts/build.mjs')], { cwd: ROOT });
}
