import test from 'node:test';
import assert from 'node:assert/strict';
import { readSite, validateSite } from '../lib/content.mjs';

test('team development profiles are clearly provisional', async () => {
  const site = await readSite();
  assert.equal(site.teamMembers.length, 4);
  assert.ok(site.teamMembers.every((member) => member.placeholder && !member.approved && !member.leadership));
  assert.ok(site.teamMembers.every((member) => member.name.startsWith('Team profile pending') && member.role === 'Role pending'));
});

test('team references, identifiers and professional links are validated', async () => {
  const original = await readSite();
  const duplicate = structuredClone(original);
  duplicate.teamMembers[1].id = duplicate.teamMembers[0].id;
  assert.throws(() => validateSite(duplicate), /Team member IDs must be unique/);
  const missingPortrait = structuredClone(original);
  missingPortrait.teamMembers[0].portraitMediaId = 'missing';
  assert.throws(() => validateSite(missingPortrait), /missing portrait media/);
  const unsafeLink = structuredClone(original);
  unsafeLink.teamMembers[0].professionalLinks = [{ label: 'Profile', url: 'http://example.test', approved: true }];
  assert.throws(() => validateSite(unsafeLink), /Professional links must use HTTPS/);
});

test('team carousel bounds and variable member counts are validated', async () => {
  const original = await readSite();
  const speed = structuredClone(original);
  speed.teamCarousel.speed = 200;
  assert.throws(() => validateSite(speed), /Team carousel speed/);
  const single = structuredClone(original);
  single.teamMembers = [single.teamMembers[0]];
  assert.doesNotThrow(() => validateSite(single));
  const empty = structuredClone(original);
  empty.teamMembers = [];
  assert.doesNotThrow(() => validateSite(empty));
});
