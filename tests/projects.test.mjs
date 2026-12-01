import test from 'node:test';
import assert from 'node:assert/strict';
import { readSite, validateSite } from '../lib/content.mjs';

const copy = (site) => structuredClone(site);

test('project inventory keeps the factory groundbreaking draft hidden', async () => {
  const site = await readSite();
  const project = site.projects.find((item) => item.id === 'project-factory-groundbreaking');
  assert.ok(project);
  assert.equal(project.clientId, 'client-masheda-aquafeeds');
  assert.equal(project.title, 'Factory Groundbreaking');
  assert.equal(project.visible, false);
  assert.equal(project.approved, false);
  assert.equal(project.completionDate, null);
});

test('projects reject duplicate and unsafe slugs', async () => {
  const original = await readSite();
  const duplicate = copy(original);
  duplicate.projects[1].slug = duplicate.projects[0].slug;
  assert.throws(() => validateSite(duplicate), /slug/i);
  const unsafe = copy(original);
  unsafe.projects[1].slug = '../unsafe';
  assert.throws(() => validateSite(unsafe), /slug/i);
});

test('projects reject broken client, service and cover references', async () => {
  const original = await readSite();
  const client = copy(original);
  client.projects[0].clientId = 'missing-client';
  assert.throws(() => validateSite(client), /client/i);
  const service = copy(original);
  service.projects[0].serviceIds = ['missing-service'];
  assert.throws(() => validateSite(service), /service/i);
  const cover = copy(original);
  cover.projects[0].coverMediaId = 'missing-media';
  assert.throws(() => validateSite(cover), /media/i);
});

test('portfolio motion settings are bounded', async () => {
  const site = copy(await readSite());
  site.portfolio.foregroundScale = 100;
  assert.throws(() => validateSite(site), /scale|portfolio/i);
});
