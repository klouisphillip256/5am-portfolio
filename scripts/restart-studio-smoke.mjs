import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import { ROOT, readSite, writeSite } from '../lib/content.mjs';

const run = promisify(execFile);
const original = await readSite();
const port = 4500 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}`;
let server;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function start() {
  server = spawn(process.execPath, [resolve(ROOT, 'studio/server.mjs')], { cwd: ROOT, env: { ...process.env, STUDIO_PORT: String(port) }, stdio: 'ignore' });
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error('Studio exited before becoming ready');
    try { const response = await fetch(`${base}/api/site`); if (response.ok) return; } catch { /* starting */ }
    await wait(100);
  }
  throw new Error('Studio did not become ready');
}
async function stop() {
  if (!server || server.exitCode !== null) return;
  server.kill();
  await new Promise((resolve) => { server.once('exit', resolve); setTimeout(resolve, 2000); });
}

try {
  await start();
  const token = (await (await fetch(`${base}/api/session`)).json()).token;
  const speed = original.clientGallery.speed === 45 ? 46 : 45;
  const response = await fetch(`${base}/api/clients`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': token, 'Origin': base }, body: JSON.stringify({ clients: original.clients, gallery: { ...original.clientGallery, speed }, mediaAlt: Object.fromEntries(original.media.map((m) => [m.id, m.alt])) }) });
  if (!response.ok) throw new Error(`Studio save failed: ${await response.text()}`);
  const services = structuredClone(original.services);
  services[0].shortDescription = 'Persisted service description across restart.';
  const serviceResponse = await fetch(`${base}/api/services`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': token, 'Origin': base }, body: JSON.stringify({ services, capabilities: original.capabilities, siteUrl: original.seo.siteUrl, mediaAlt: Object.fromEntries(original.media.map((m) => [m.id, m.alt])) }) });
  if (!serviceResponse.ok) throw new Error(`Service save failed: ${await serviceResponse.text()}`);
  const projects = structuredClone(original.projects);
  projects[0].shortDescription = 'Persisted project description across restart.';
  const projectResponse = await fetch(`${base}/api/projects`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': token, 'Origin': base }, body: JSON.stringify({ projects, portfolio: original.portfolio, mediaAlt: Object.fromEntries(original.media.map((m) => [m.id, m.alt])) }) });
  if (!projectResponse.ok) throw new Error(`Project save failed: ${await projectResponse.text()}`);
  const vision = structuredClone(original.vision);
  vision.heading = 'Persisted vision heading across restart.';
  const visionResponse = await fetch(`${base}/api/vision`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': token, 'Origin': base }, body: JSON.stringify({ heading: vision.heading, visible: vision.visible, approved: vision.approved, scrollDistance: vision.scrollDistance, transitionRange: vision.transitionRange, imageWidth: vision.imageWidth, scenes: vision.scenes, mediaAlt: Object.fromEntries(original.media.map((m) => [m.id, m.alt])) }) });
  if (!visionResponse.ok) throw new Error(`Vision save failed: ${await visionResponse.text()}`);
  const teamMembers = structuredClone(original.teamMembers);
  teamMembers[0].name = 'Persisted team profile across restart.';
  const teamResponse = await fetch(`${base}/api/team`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Studio-Token': token, 'Origin': base }, body: JSON.stringify({ teamMembers, teamCarousel: original.teamCarousel, mediaAlt: Object.fromEntries(original.media.map((m) => [m.id, m.alt])) }) });
  if (!teamResponse.ok) throw new Error(`Team save failed: ${await teamResponse.text()}`);
  await stop();
  await start();
  const afterRestart = await (await fetch(`${base}/api/site`)).json();
  assert.equal(afterRestart.clientGallery.speed, speed);
  assert.equal((await readSite()).clientGallery.speed, speed);
  assert.equal(afterRestart.services[0].shortDescription, 'Persisted service description across restart.');
  assert.equal((await readSite()).services[0].shortDescription, 'Persisted service description across restart.');
  assert.ok((await (await fetch(`${base}/services/brand-development/`)).text()).includes('Persisted service description across restart.'));
  assert.equal(afterRestart.projects[0].shortDescription, 'Persisted project description across restart.');
  assert.equal((await readSite()).projects[0].shortDescription, 'Persisted project description across restart.');
  assert.ok((await (await fetch(`${base}/work/${projects[0].slug}/`)).text()).includes('Persisted project description across restart.'));
  assert.equal(afterRestart.vision.heading, 'Persisted vision heading across restart.');
  assert.equal((await readSite()).vision.heading, 'Persisted vision heading across restart.');
  assert.ok((await (await fetch(`${base}/preview/`)).text()).includes('Persisted vision heading across restart.'));
  assert.equal(afterRestart.teamMembers[0].name, 'Persisted team profile across restart.');
  assert.equal((await readSite()).teamMembers[0].name, 'Persisted team profile across restart.');
  assert.ok((await (await fetch(`${base}/preview/`)).text()).includes('Persisted team profile across restart.'));
  console.log('Studio restart smoke passed: client gallery, service copy, project copy, vision heading and team profile survived server restart.');
} finally {
  await stop();
  await writeSite(original);
  await run(process.execPath, [resolve(ROOT, 'scripts/build.mjs')], { cwd: ROOT });
}
