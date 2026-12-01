import test from 'node:test';
import assert from 'node:assert/strict';
import { readSite, validateSite } from '../lib/content.mjs';

const clone = (value) => structuredClone(value);
test('checked-in content follows the shared contract', async () => {
  const site = await readSite();
  assert.equal(site.hero.scenes.length, 3);
  assert.ok(site.media.length >= 5);
  assert.ok(site.about.slides.length >= 1);
  assert.equal(site.brand.lightGrey, '#D9DCE1');
  assert.ok(Array.isArray(site.clients));
  assert.ok([1, 2].includes(site.clientGallery.rows));
});
test('official hero statements cannot be changed through content', async () => {
  const site = clone(await readSite());
  site.hero.scenes[1].statement = 'A different claim';
  assert.throws(() => validateSite(site), /protected/);
});
test('media paths and missing assignments are rejected', async () => {
  const site = clone(await readSite());
  site.media[0].path = '/media/../private.webp';
  assert.throws(() => validateSite(site), /Unsafe media path/);
  const second = clone(await readSite());
  second.hero.scenes[0].mediaId = 'missing';
  assert.throws(() => validateSite(second), /missing media/);
});
test('About slide relationships and approved vision wording are validated', async () => {
  const site = clone(await readSite());
  site.about.slides[0].mediaId = 'missing';
  assert.throws(() => validateSite(site), /About slide .* missing media/);
  const second = clone(await readSite());
  second.vision.statements[0] = 'Changed wording';
  assert.throws(() => validateSite(second), /Official vision statements/);
});
test('official purpose and both vision statements remain exact', async () => {
  const original = await readSite();
  assert.equal(original.about.purpose, 'To create value through people, brands, relationships, and opportunities.');
  assert.deepEqual(original.vision.statements, [
    'To empower young people, grow communities, and build successful businesses through meaningful opportunities.',
    'To combine creativity, expertise, technology, and partnerships to drive business growth and create lasting impact.'
  ]);
  const changedPurpose = clone(original);
  changedPurpose.about.purpose = 'A revised purpose';
  assert.throws(() => validateSite(changedPurpose), /purpose|protected/i);
  const changedVision = clone(original);
  changedVision.vision.statements[1] = 'A revised vision';
  assert.throws(() => validateSite(changedVision), /vision|protected/i);
});
test('client identifiers, references and gallery limits are validated', async () => {
  const fixture = (mediaId) => ({ id: 'client-fixture', slug: 'fixture', name: 'Fixture', description: null, logoMediaId: null, website: null, order: 0, visible: true, placeholder: true, approved: false, projectIds: [], photos: [{ id: 'photo-fixture', mediaId, showInGallery: true, focalX: 50, focalY: 50 }] });
  const duplicate = clone(await readSite());
  duplicate.clients = [fixture(duplicate.media[0].id), { ...fixture(duplicate.media[0].id), id: 'client-fixture-two', order: 1, photos: [] }];
  assert.throws(() => validateSite(duplicate), /unique URL-friendly/);
  const missing = clone(await readSite());
  missing.clients = [fixture(missing.media[0].id)];
  missing.clients[0].photos[0].mediaId = 'unknown';
  assert.throws(() => validateSite(missing), /missing photograph media/);
  const speed = clone(await readSite());
  speed.clientGallery.speed = 500;
  assert.throws(() => validateSite(speed), /gallery speed/);
});
test('service slugs, references and SEO metadata are validated', async () => {
  const original = await readSite();
  assert.deepEqual(original.services.map((service) => service.title), ['Brand Development', 'Digital Solutions', 'Creative Services', 'Business Growth', 'Strategic Partnerships']);
  const duplicate = clone(original);
  duplicate.services[1].slug = duplicate.services[0].slug;
  assert.throws(() => validateSite(duplicate), /unique URL-friendly values/);
  const unsafe = clone(original);
  unsafe.services[0].slug = '../unsafe';
  assert.throws(() => validateSite(unsafe), /URL-friendly/);
  const missing = clone(original);
  missing.services[0].heroMediaId = 'missing';
  assert.throws(() => validateSite(missing), /references missing media/);
  const seo = clone(original);
  seo.services[1].seo.title = seo.services[0].seo.title;
  assert.throws(() => validateSite(seo), /SEO titles must be unique/);
  const domain = clone(original);
  domain.seo.siteUrl = 'http://example.test';
  assert.throws(() => validateSite(domain), /HTTPS origin/);
});
