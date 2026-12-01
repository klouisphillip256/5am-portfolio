import assert from 'node:assert/strict';
import { readFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ROOT, readSite, writeSite } from '../lib/content.mjs';

const port = process.env.STUDIO_PORT || 4174;
const base = `http://127.0.0.1:${port}`;
const request = async (path, options = {}) => fetch(base + path, options);
const run = promisify(execFile);
const session = await (await request('/api/session')).json();
const original = await readSite();
let imported;
const clientImports = [];
const serviceImports = [];
try {
  const unauthorized = await request('/api/hero', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(unauthorized.status, 403);
  const changed = structuredClone(original.hero);
  changed.scrollDistance = original.hero.scrollDistance === 160 ? 170 : 160;
  const save = await request('/api/hero', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify(changed) });
  if (save.status !== 200) throw new Error(`Hero save failed: ${await save.text()}`);
  assert.equal((await readSite()).hero.scrollDistance, changed.scrollDistance);
  const preview = await (await request('/preview/')).text();
  assert.ok(preview.includes(`--hero-extent:${changed.scrollDistance}svh`));

  const changedAbout = structuredClone(original.about);
  changedAbout.heading = 'About smoke test heading';
  changedAbout.slides.reverse();
  changedAbout.slides[0].focalX = 42;
  changedAbout.slideshowDuration = 7;
  const mediaAlt = Object.fromEntries(original.media.map((m) => [m.id, m.alt]));
  const aboutSave = await request('/api/about', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ ...changedAbout, mediaAlt }) });
  if (aboutSave.status !== 200) throw new Error(`About save failed: ${await aboutSave.text()}`);
  assert.equal((await readSite()).about.heading, changedAbout.heading);
  assert.equal((await readSite()).about.slides[0].id, changedAbout.slides[0].id);
  const changedPurpose = { ...changedAbout, purpose: 'A temporary altered purpose' };
  assert.equal((await request('/api/about', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ ...changedPurpose, mediaAlt }) })).status, 400);
  assert.equal((await readSite()).about.purpose, original.about.purpose);
  const aboutPreview = await (await request('/preview/')).text();
  assert.ok(aboutPreview.includes('About smoke test heading'));
  assert.ok(aboutPreview.includes('data-duration="7000"'));
  assert.equal((await request('/about.js')).status, 200);
  assert.equal((await request('/fonts/outfit-latin-wght-normal.woff2')).status, 200);

  const source = await readFile(resolve(ROOT, 'assets/work/portico-room.webp'));
  const upload = await request('/api/media', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ name: 'smoke.webp', alt: 'Temporary smoke test image', base64: source.toString('base64') }) });
  if (upload.status !== 201) throw new Error(`Media import failed: ${await upload.text()}`);
  imported = await upload.json();
  assert.ok((await readSite()).media.some((m) => m.id === imported.id));
  assert.equal((await request(imported.path)).status, 200);
  assert.equal((await request(imported.thumbnail)).status, 200);
  const assignedAbout = structuredClone((await readSite()).about);
  assignedAbout.slides[0].mediaId = imported.id;
  const assign = await request('/api/about', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ ...assignedAbout, mediaAlt: { ...mediaAlt, [imported.id]: imported.alt } }) });
  if (assign.status !== 200) throw new Error(`About media assignment failed: ${await assign.text()}`);
  assert.ok((await (await request('/preview/')).text()).includes(imported.path));

  const changedClients = structuredClone(original.clients).reverse().map((client, order) => ({ ...client, order }));
  const changedGallery = { ...original.clientGallery, rows: 1, speed: 73, direction: 'right', photoWidth: 500, gap: 30, aspectRatio: 1.2, pauseOnHover: false };
  const clientSave = await request('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ clients: changedClients, gallery: changedGallery, mediaAlt }) });
  if (clientSave.status !== 200) throw new Error(`Client save failed: ${await clientSave.text()}`);
  assert.equal((await readSite()).clients[0].id, changedClients[0].id);
  assert.equal((await readSite()).clientGallery.speed, 73);
  const clientPreview = await (await request('/preview/')).text();
  assert.ok(clientPreview.includes('data-speed="73"') && clientPreview.includes('--photo-width:500px') && clientPreview.includes('--photo-ratio:1.2') && clientPreview.includes('--client-gap:30px'));
  assert.ok(clientPreview.includes('data-direction="right"'));
  assert.ok(!clientPreview.includes('client-gallery section pause-on-hover'));
  assert.equal((clientPreview.match(/class="client-row"/g) || []).length, 1);

  const hidden = structuredClone((await readSite()).clients);
  hidden.find((client) => client.id === 'client-portico').visible = false;
  const hide = await request('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ clients: hidden, gallery: changedGallery, mediaAlt }) });
  if (hide.status !== 200) throw new Error(`Client visibility failed: ${await hide.text()}`);
  assert.ok(!(await (await request('/preview/')).text()).includes('data-client-id="client-portico"'));

  const empty = hidden.map((client) => ({ ...client, visible: false }));
  const emptySave = await request('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ clients: empty, gallery: changedGallery, mediaAlt }) });
  if (emptySave.status !== 200) throw new Error(`Empty gallery failed: ${await emptySave.text()}`);
  assert.ok((await (await request('/preview/')).text()).includes('class="client-empty"'));
  const single = empty.map((client) => ({ ...client, visible: client.id === 'client-alchemist' }));
  const singleSave = await request('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ clients: single, gallery: changedGallery, mediaAlt }) });
  if (singleSave.status !== 200) throw new Error(`Single-client gallery failed: ${await singleSave.text()}`);
  assert.ok((await (await request('/preview/')).text()).includes('class="client-single"'));

  const clientSource = await readFile(resolve(ROOT, 'assets/work/masheda-launch.webp'));
  for (const kind of ['client-photo', 'client-logo']) {
    const response = await request('/api/media', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ name: `smoke-${kind}.webp`, alt: `Temporary ${kind} test image`, base64: clientSource.toString('base64'), kind, clientId: 'client-alchemist' }) });
    if (response.status !== 201) throw new Error(`${kind} import failed: ${await response.text()}`);
    const asset = await response.json(); clientImports.push(asset);
    assert.ok(asset.path.includes('/media/clients/client-alchemist/'));
    assert.equal((await request(asset.path)).status, 200);
  }
  const alchemist = (await readSite()).clients.find((client) => client.id === 'client-alchemist');
  assert.equal(alchemist.logoMediaId, clientImports[1].id);
  assert.ok(alchemist.photos.some((photo) => photo.mediaId === clientImports[0].id));
  assert.ok((await (await request('/preview/')).text()).includes(clientImports[0].path));
  const importedAlt = { ...mediaAlt, ...Object.fromEntries(clientImports.map((asset) => [asset.id, asset.alt])) };
  const reorderedPhotos = structuredClone((await readSite()).clients);
  reorderedPhotos.find((client) => client.id === 'client-alchemist').photos.reverse();
  const reorder = await request('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ clients: reorderedPhotos, gallery: changedGallery, mediaAlt: importedAlt }) });
  if (reorder.status !== 200) throw new Error(`Client photo ordering failed: ${await reorder.text()}`);
  const orderedPreview = await (await request('/preview/')).text();
  assert.ok(orderedPreview.indexOf(`data-photo-id="${reorderedPhotos.find((client) => client.id === 'client-alchemist').photos[0].id}"`) < orderedPreview.indexOf('data-photo-id="client-photo-alchemist"'));
  const replacedClients = structuredClone((await readSite()).clients);
  replacedClients.find((client) => client.id === 'client-alchemist').photos.find((photo) => photo.id === 'client-photo-alchemist').mediaId = clientImports[0].id;
  const replace = await request('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ clients: replacedClients, gallery: changedGallery, mediaAlt: importedAlt }) });
  if (replace.status !== 200) throw new Error(`Client media replacement failed: ${await replace.text()}`);
  assert.equal((await readSite()).clients.find((client) => client.id === 'client-alchemist').photos.find((photo) => photo.id === 'client-photo-alchemist').mediaId, clientImports[0].id);
  assert.ok((await readSite()).media.some((item) => item.id === 'work-alchemist'));
  const noCaptions = { ...changedGallery, showCaptions: false, visible: true };
  const captionSave = await request('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ clients: replacedClients, gallery: noCaptions, mediaAlt: importedAlt }) });
  if (captionSave.status !== 200) throw new Error(`Gallery captions failed: ${await captionSave.text()}`);
  const noCaptionPreview = await (await request('/preview/')).text();
  assert.ok(!noCaptionPreview.split('<section class="client-gallery')[1].split('</section>')[0].includes('<figcaption>'));
  noCaptions.visible = false;
  const hiddenSection = await request('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ clients: replacedClients, gallery: noCaptions, mediaAlt: importedAlt }) });
  if (hiddenSection.status !== 200) throw new Error(`Gallery visibility failed: ${await hiddenSection.text()}`);
  assert.ok(!(await (await request('/preview/')).text()).includes('class="client-gallery'));
  const removedClient = replacedClients.filter((client) => client.id !== 'client-masheda-aquafeeds');
  const remove = await request('/api/clients', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base }, body: JSON.stringify({ clients: removedClient, gallery: noCaptions, mediaAlt: importedAlt }) });
  assert.equal(remove.status, 400);
  assert.ok((await readSite()).clients.some((client) => client.id === 'client-masheda-aquafeeds'));
  assert.ok((await readSite()).media.some((item) => item.id === clientImports[0].id));
  const serviceHeaders = { 'Content-Type': 'application/json', 'X-Studio-Token': session.token, 'Origin': base };
  const saveServices = async (services, capabilities = original.capabilities, siteUrl = null, alt = mediaAlt) => {
    const response = await request('/api/services', { method: 'PUT', headers: serviceHeaders, body: JSON.stringify({ services, capabilities, siteUrl, mediaAlt: alt }) });
    return response;
  };
  const changedServices = structuredClone(original.services).reverse().map((service, order) => ({ ...service, order }));
  changedServices[0].shortDescription = 'Temporary service description for Studio verification.';
  changedServices[0].seo.title = 'Temporary Strategic Partnerships SEO | 5AM';
  changedServices[0].seo.description = 'Temporary service SEO description for Studio verification.';
  changedServices[0].sections.push({ id: 'temporary-section', heading: 'Temporary section', body: 'Saved through Studio.', mediaId: null });
  const serviceSave = await saveServices(changedServices, { transition: 0.4 }, 'https://example.test');
  if (serviceSave.status !== 200) throw new Error(`Service save failed: ${await serviceSave.text()}`);
  const serviceHome = await (await request('/preview/')).text();
  assert.ok(serviceHome.indexOf('Strategic Partnerships') < serviceHome.indexOf('Brand Development'));
  assert.ok(serviceHome.includes('--capability-transition:0.4s'));
  const page = await (await request('/services/strategic-partnerships/')).text();
  assert.ok(page.includes('Temporary service description for Studio verification.'));
  assert.ok(page.includes('<h2>Temporary section</h2>'));
  assert.ok(page.includes('<title>Temporary Strategic Partnerships SEO | 5AM</title>'));
  assert.ok(page.includes('Temporary service SEO description for Studio verification.'));
  assert.ok(page.includes('https://example.test/services/strategic-partnerships/'));
  assert.ok(page.includes('name="robots" content="noindex,follow"'));
  assert.equal((await request('/preview/services/strategic-partnerships/')).status, 200);
  const sitemap = await (await request('/sitemap.xml')).text();
  assert.ok(sitemap.includes('https://example.test/'));
  assert.ok(!sitemap.includes('/services/strategic-partnerships/'));
  const duplicateSlugs = structuredClone(changedServices);
  duplicateSlugs[1].slug = duplicateSlugs[0].slug;
  assert.equal((await saveServices(duplicateSlugs, { transition: 0.4 }, 'https://example.test')).status, 400);
  const unsafeSlugs = structuredClone(changedServices);
  unsafeSlugs[1].slug = '../unsafe';
  assert.equal((await saveServices(unsafeSlugs, { transition: 0.4 }, 'https://example.test')).status, 400);
  assert.equal((await readSite()).services[1].slug, changedServices[1].slug);
  const serviceUpload = await request('/api/media', { method: 'POST', headers: serviceHeaders, body: JSON.stringify({ name: 'service-smoke.webp', alt: 'Temporary service test image', base64: clientSource.toString('base64'), kind: 'service-photo', serviceId: 'service-brand-development' }) });
  if (serviceUpload.status !== 201) throw new Error(`Service import failed: ${await serviceUpload.text()}`);
  const serviceAsset = await serviceUpload.json(); serviceImports.push(serviceAsset);
  assert.ok(serviceAsset.path.startsWith('/media/services/brand-development/'));
  assert.equal((await request(serviceAsset.path)).status, 200);
  assert.ok((await readSite()).services.find((service) => service.id === 'service-brand-development').galleryMediaIds.includes(serviceAsset.id));
  assert.ok((await (await request('/services/brand-development/')).text()).includes(serviceAsset.path));
  const approvedServices = structuredClone((await readSite()).services);
  approvedServices.find((service) => service.id === 'service-strategic-partnerships').approved = true;
  const serviceAlt = { ...mediaAlt, [serviceAsset.id]: serviceAsset.alt };
  const approve = await saveServices(approvedServices, { transition: 0.4 }, 'https://example.test', serviceAlt);
  if (approve.status !== 200) throw new Error(`Service approval failed: ${await approve.text()}`);
  assert.ok(!(await (await request('/services/strategic-partnerships/')).text()).includes('noindex,follow'));
  assert.ok((await (await request('/sitemap.xml')).text()).includes('/services/strategic-partnerships/'));
  const hiddenServices = structuredClone((await readSite()).services);
  hiddenServices.find((service) => service.id === 'service-strategic-partnerships').visible = false;
  const hideService = await saveServices(hiddenServices, { transition: 0.4 }, 'https://example.test', serviceAlt);
  if (hideService.status !== 200) throw new Error(`Service visibility failed: ${await hideService.text()}`);
  assert.equal((await request('/services/strategic-partnerships/')).status, 404);
  assert.ok(!(await (await request('/preview/')).text()).includes('data-service-id="service-strategic-partnerships"'));
  console.log('Studio smoke passed: Hero/About/Clients regression; service ordering, copy, SEO, sitemap, draft indexing, visibility, media import and direct routes.');
} finally {
  await writeSite(original);
  if (imported) {
    await rm(resolve(ROOT, 'public', imported.path.slice(1)), { force: true });
    await rm(resolve(ROOT, 'public', imported.thumbnail.slice(1)), { force: true });
  }
  for (const asset of clientImports) {
    await rm(resolve(ROOT, 'public', asset.path.slice(1)), { force: true });
    await rm(resolve(ROOT, 'public', asset.thumbnail.slice(1)), { force: true });
  }
  for (const asset of serviceImports) {
    await rm(resolve(ROOT, 'public', asset.path.slice(1)), { force: true });
    await rm(resolve(ROOT, 'public', asset.thumbnail.slice(1)), { force: true });
  }
  await run(process.execPath, [resolve(ROOT, 'scripts/build.mjs')], { cwd: ROOT });
}
