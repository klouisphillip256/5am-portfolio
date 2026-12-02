import http from 'node:http';
import { readFile, mkdir, writeFile, rm, access } from 'node:fs/promises';
import { resolve, dirname, extname } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { ROOT, readSite, writeSite } from '../lib/content.mjs';

const port = Number(process.env.STUDIO_PORT || 4174);
const token = randomBytes(32).toString('hex');
const run = promisify(execFile);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

async function build() { await run(process.execPath, [resolve(ROOT, 'scripts/build.mjs')], { cwd: ROOT }); }
function send(res, status, value) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(value)); }
async function body(req) {
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new Error('Expected JSON');
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > 12 * 1024 * 1024) throw new Error('Request too large'); chunks.push(chunk); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
function allowedWrite(req) {
  const origin = req.headers.origin;
  return req.headers['x-studio-token'] === token && (!origin || origin === `http://127.0.0.1:${port}`) && req.headers.host === `127.0.0.1:${port}`;
}
async function serve(res, path) {
  const serviceMatch = path.match(/^\/(?:preview\/)?services\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
  const projectMatch = path.match(/^\/(?:preview\/)?work\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
  const file = path === '/' ? resolve(ROOT, 'studio/index.html') : ['/studio.css', '/studio.js', '/clients-editor.js', '/services-editor.js', '/projects-editor.js', '/vision-editor.js', '/team-editor.js'].includes(path) ? resolve(ROOT, 'studio', path.slice(1)) : path === '/preview/' ? resolve(ROOT, 'dist/index.html') : serviceMatch ? resolve(ROOT, 'dist/services', serviceMatch[1], 'index.html') : projectMatch ? resolve(ROOT, 'dist/work', projectMatch[1], 'index.html') : path.startsWith('/media/') || path.startsWith('/fonts/') || ['/site.css', '/hero.js', '/about.js', '/carousel-loop.js', '/clients.js', '/capabilities.js', '/projects.js', '/vision.js', '/team.js', '/robots.txt', '/sitemap.xml'].includes(path) ? resolve(ROOT, 'dist', path.slice(1)) : null;
  if (!file) return send(res, 404, { error: 'Not found' });
  const permitted = [resolve(ROOT, 'studio'), resolve(ROOT, 'dist')].some((dir) => file.startsWith(dir + '\\') || file.startsWith(dir + '/'));
  if (!permitted) return send(res, 403, { error: 'Forbidden' });
  try { const data = await readFile(file); res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' }); res.end(data); }
  catch { send(res, 404, { error: 'File unavailable' }); }
}

await build().catch((error) => console.error(`Website preview build failed: ${error.message}`));
http.createServer(async (req, res) => {
  try {
    if (req.headers.host !== `127.0.0.1:${port}`) return send(res, 403, { error: 'Invalid host' });
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname === '/api/session' && req.method === 'GET') return send(res, 200, { token });
    if (url.pathname === '/api/site' && req.method === 'GET') return send(res, 200, await readSite());
    if (url.pathname === '/api/report' && req.method === 'GET') {
      const site = await readSite();
      const usage = (id) => [...site.hero.scenes.filter((s) => s.mediaId === id).map((s) => `Hero: ${s.statement}`), ...site.about.slides.filter((s) => s.mediaId === id).map((s) => `About: ${s.role}`), ...(site.vision.scenes || []).filter((s) => s.mediaId === id).map((s) => `Vision: ${s.headline}`), ...(site.teamMembers || []).filter((m) => m.portraitMediaId === id).map((m) => `Team: ${m.name}`), ...site.clients.flatMap((c) => [...(c.logoMediaId === id ? [`Client logo: ${c.name}`] : []), ...c.photos.filter((p) => p.mediaId === id).map(() => `Client: ${c.name}`)]), ...site.services.flatMap((s) => [s.heroMediaId, s.homepageMediaId, s.seo.socialMediaId, ...s.galleryMediaIds, ...s.sections.map((section) => section.mediaId)].filter((mediaId) => mediaId === id).map(() => `Service: ${s.title}`)), ...(site.projects || []).flatMap((p) => [p.coverMediaId, p.seo.socialMediaId, ...p.galleryMediaIds].filter((mediaId) => mediaId === id).map(() => `Project: ${p.title}`)), ...site.work.filter((w) => w.mediaId === id).map((w) => `Work: ${w.name}`)];
      const missing = (await Promise.all(site.media.map(async (m) => {
        const file = m.path.startsWith('/media/work/') ? resolve(ROOT, 'assets/work', m.originalName) : resolve(ROOT, 'public', m.path.slice(1));
        try { await access(file); return null; } catch { return m.id; }
      }))).filter(Boolean);
      return send(res, 200, { placeholders: site.media.filter((m) => m.placeholder).map((m) => ({ id: m.id, path: m.path, usage: usage(m.id) })), unused: site.media.filter((m) => !usage(m.id).length).map((m) => m.id), missing });
    }
    if (url.pathname.startsWith('/api/') && req.method !== 'GET' && !allowedWrite(req)) return send(res, 403, { error: 'Studio write authorization failed' });
    if (url.pathname === '/api/hero' && req.method === 'PUT') {
      const input = await body(req); const original = await readSite(); const site = structuredClone(original);
      site.hero.scrollDistance = input.scrollDistance;
      site.hero.transition = input.transition;
      if (!Array.isArray(input.scenes) || input.scenes.length !== 3) throw new Error('Exactly three scenes required');
      site.hero.scenes.forEach((scene, index) => {
        scene.mediaId = input.scenes[index].mediaId;
        scene.focalX = input.scenes[index].focalX;
        scene.focalY = input.scenes[index].focalY;
      });
      try { await writeSite(site); await build(); }
      catch (error) { await writeSite(original); throw error; }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/about' && req.method === 'PUT') {
      const input = await body(req); const original = await readSite(); const site = structuredClone(original);
      if (input.purpose !== undefined && input.purpose !== original.about.purpose) throw new Error('Official purpose statement is protected');
      site.about.heading = input.heading;
      site.about.overview = input.overview;
      site.about.slideshowDuration = input.slideshowDuration;
      site.about.transition = input.transition;
      site.about.slides = input.slides;
      if (!input.mediaAlt || typeof input.mediaAlt !== 'object' || Array.isArray(input.mediaAlt)) throw new Error('Invalid alternative text map');
      for (const slide of site.about.slides || []) {
        const media = site.media.find((m) => m.id === slide.mediaId);
        if (!media) throw new Error(`Unknown media: ${slide.mediaId}`);
        if (typeof input.mediaAlt[media.id] !== 'string' || !input.mediaAlt[media.id].trim()) throw new Error(`Alternative text required for ${media.id}`);
        media.alt = input.mediaAlt[media.id].trim();
      }
      try { await writeSite(site); await build(); }
      catch (error) { await writeSite(original); throw error; }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/clients' && req.method === 'PUT') {
      const input = await body(req); const original = await readSite(); const site = structuredClone(original);
      if (!Array.isArray(input.clients)) throw new Error('Client list required');
      for (const previous of original.clients) {
        const next = input.clients.find((client) => client.id === previous.id);
        if (!next && previous.projectIds.length) throw new Error(`Client ${previous.id} has project associations and cannot be removed`);
        if (next && JSON.stringify(next.projectIds) !== JSON.stringify(previous.projectIds)) throw new Error('Project associations are managed with projects');
      }
      site.clients = input.clients;
      site.clientGallery = input.gallery;
      if (!input.mediaAlt || typeof input.mediaAlt !== 'object' || Array.isArray(input.mediaAlt)) throw new Error('Alternative text map required');
      for (const client of site.clients) {
        for (const id of [client.logoMediaId, ...client.photos.map((photo) => photo.mediaId)].filter(Boolean)) {
          const media = site.media.find((item) => item.id === id);
          if (!media) throw new Error(`Unknown media: ${id}`);
          if (typeof input.mediaAlt[id] !== 'string' || !input.mediaAlt[id].trim()) throw new Error(`Alternative text required for ${id}`);
          media.alt = input.mediaAlt[id].trim();
        }
      }
      try { await writeSite(site); await build(); }
      catch (error) { await writeSite(original); throw error; }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/services' && req.method === 'PUT') {
      const input = await body(req); const original = await readSite(); const site = structuredClone(original);
      if (!Array.isArray(input.services)) throw new Error('Service list required');
      for (const previous of original.services) {
        const next = input.services.find((service) => service.id === previous.id);
        if (!next && previous.relatedProjectIds.length) throw new Error(`Service ${previous.id} has related projects and cannot be removed`);
        if (next && JSON.stringify(next.relatedProjectIds) !== JSON.stringify(previous.relatedProjectIds)) throw new Error('Related projects are managed with projects');
      }
      site.services = input.services;
      site.capabilities = input.capabilities;
      site.seo.siteUrl = input.siteUrl;
      if (!input.mediaAlt || typeof input.mediaAlt !== 'object' || Array.isArray(input.mediaAlt)) throw new Error('Alternative text map required');
      for (const service of site.services) {
        for (const id of [service.heroMediaId, service.homepageMediaId, service.seo.socialMediaId, ...service.galleryMediaIds, ...service.sections.map((section) => section.mediaId)].filter(Boolean)) {
          const media = site.media.find((item) => item.id === id);
          if (!media) throw new Error(`Unknown media: ${id}`);
          if (typeof input.mediaAlt[id] !== 'string' || !input.mediaAlt[id].trim()) throw new Error(`Alternative text required for ${id}`);
          media.alt = input.mediaAlt[id].trim();
        }
      }
      try { await writeSite(site); await build(); }
      catch (error) { await writeSite(original); throw error; }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/projects' && req.method === 'PUT') {
      const input = await body(req); const original = await readSite(); const site = structuredClone(original);
      if (!Array.isArray(input.projects)) throw new Error('Project list required');
      site.projects = input.projects;
      site.portfolio = input.portfolio;
      for (const client of site.clients) client.projectIds = site.projects.filter((project) => project.clientId === client.id).map((project) => project.id);
      for (const service of site.services) service.relatedProjectIds = site.projects.filter((project) => project.serviceIds.includes(service.id)).map((project) => project.id);
      if (!input.mediaAlt || typeof input.mediaAlt !== 'object' || Array.isArray(input.mediaAlt)) throw new Error('Alternative text map required');
      for (const project of site.projects) {
        for (const id of [project.coverMediaId, project.seo?.socialMediaId, ...project.galleryMediaIds].filter(Boolean)) {
          const media = site.media.find((item) => item.id === id);
          if (!media) throw new Error(`Unknown media: ${id}`);
          if (typeof input.mediaAlt[id] !== 'string' || !input.mediaAlt[id].trim()) throw new Error(`Alternative text required for ${id}`);
          media.alt = input.mediaAlt[id].trim();
        }
      }
      try { await writeSite(site); await build(); }
      catch (error) { await writeSite(original); throw error; }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/vision' && req.method === 'PUT') {
      const input = await body(req); const original = await readSite(); const site = structuredClone(original);
      if (input.statements !== undefined && JSON.stringify(input.statements) !== JSON.stringify(original.vision.statements)) throw new Error('Official vision statements are protected');
      site.vision.heading = input.heading;
      site.vision.visible = input.visible;
      site.vision.approved = input.approved;
      site.vision.scrollDistance = input.scrollDistance;
      site.vision.transitionRange = input.transitionRange;
      site.vision.imageWidth = input.imageWidth;
      site.vision.scenes = input.scenes;
      if (!input.mediaAlt || typeof input.mediaAlt !== 'object' || Array.isArray(input.mediaAlt)) throw new Error('Alternative text map required');
      for (const scene of site.vision.scenes || []) {
        const media = site.media.find((item) => item.id === scene.mediaId);
        if (!media) throw new Error(`Unknown media: ${scene.mediaId}`);
        if (typeof input.mediaAlt[media.id] !== 'string' || !input.mediaAlt[media.id].trim()) throw new Error(`Alternative text required for ${media.id}`);
        media.alt = input.mediaAlt[media.id].trim();
      }
      try { await writeSite(site); await build(); }
      catch (error) { await writeSite(original); throw error; }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/team' && req.method === 'PUT') {
      const input = await body(req); const original = await readSite(); const site = structuredClone(original);
      if (!Array.isArray(input.teamMembers)) throw new Error('Team member list required');
      site.teamMembers = input.teamMembers;
      site.teamCarousel = input.teamCarousel;
      if (!input.mediaAlt || typeof input.mediaAlt !== 'object' || Array.isArray(input.mediaAlt)) throw new Error('Alternative text map required');
      for (const member of site.teamMembers) {
        const media = site.media.find((item) => item.id === member.portraitMediaId);
        if (!media) throw new Error(`Unknown media: ${member.portraitMediaId}`);
        if (typeof input.mediaAlt[media.id] !== 'string' || !input.mediaAlt[media.id].trim()) throw new Error(`Alternative text required for ${media.id}`);
        media.alt = input.mediaAlt[media.id].trim();
      }
      try { await writeSite(site); await build(); }
      catch (error) { await writeSite(original); throw error; }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/contact' && req.method === 'PUT') {
      const input = await body(req); const original = await readSite(); const site = structuredClone(original);
      site.contact = input.contact;
      try { await writeSite(site); await build(); }
      catch (error) { await writeSite(original); throw error; }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/media' && req.method === 'POST') {
      const input = await body(req);
      if (typeof input.name !== 'string' || input.name.length > 150 || typeof input.base64 !== 'string') throw new Error('Invalid upload');
      if (!/\.(jpe?g|png|webp)$/i.test(input.name)) throw new Error('Use JPEG, PNG or WebP');
      if (typeof input.alt !== 'string' || !input.alt.trim() || input.alt.length > 300) throw new Error('Alternative text is required');
      const raw = Buffer.from(input.base64, 'base64');
      if (!raw.length || raw.length > 8 * 1024 * 1024) throw new Error('Image must be 8 MB or less');
      const metadata = await sharp(raw, { limitInputPixels: 40000000 }).metadata();
      if (!['jpeg', 'png', 'webp'].includes(metadata.format)) throw new Error('Unsupported image data');
      if (!metadata.width || !metadata.height || metadata.width * metadata.height > 40000000) throw new Error('Image dimensions are too large');
      const original = await readSite();
      const kind = input.kind || 'library';
      if (!['library', 'client-photo', 'client-logo', 'service-photo', 'project-photo', 'vision-photo', 'team-portrait'].includes(kind)) throw new Error('Invalid media category');
      const project = kind === 'project-photo' ? original.projects.find((item) => item.id === input.projectId) : null;
      const visionScene = kind === 'vision-photo' ? original.vision.scenes.find((item) => item.id === input.sceneId) : null;
      const teamMember = kind === 'team-portrait' ? original.teamMembers.find((item) => item.id === input.memberId) : null;
      const client = kind.startsWith('client-') ? original.clients.find((item) => item.id === input.clientId) : project ? original.clients.find((item) => item.id === project.clientId) : null;
      const service = kind === 'service-photo' ? original.services.find((item) => item.id === input.serviceId) : null;
      if (kind.startsWith('client-') && !client) throw new Error('Select an existing client for this media');
      if (kind === 'service-photo' && !service) throw new Error('Select an existing service for this media');
      if (kind === 'project-photo' && (!project || !client)) throw new Error('Select an existing project and client for this media');
      if (kind === 'vision-photo' && !visionScene) throw new Error('Select an existing vision scene for this media');
      if (kind === 'team-portrait' && !teamMember) throw new Error('Select an existing team member for this media');
      const id = randomUUID();
      const relativeDirectory = project ? `media/projects/${client.id}/${project.slug}` : client ? `media/clients/${client.id}/${kind === 'client-logo' ? 'logos' : 'photos'}` : service ? `media/services/${service.slug}` : visionScene ? 'media/vision' : teamMember ? `media/team/${teamMember.id}` : 'media/library';
      const directory = resolve(ROOT, 'public', relativeDirectory);
      await mkdir(directory, { recursive: true });
      const file = resolve(directory, `${id}.webp`); const thumb = resolve(directory, `${id}-thumb.webp`);
      try {
        const output = await sharp(raw).rotate().resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
        await writeFile(file, output, { flag: 'wx' });
        await sharp(output).resize({ width: 420 }).webp({ quality: 72 }).toFile(thumb);
        const finalMeta = await sharp(output).metadata();
        const site = structuredClone(original);
        const asset = { id, path: `/${relativeDirectory}/${id}.webp`, thumbnail: `/${relativeDirectory}/${id}-thumb.webp`, originalName: input.name.split(/[\\/]/).pop(), category: kind, clientId: client?.id || null, serviceId: service?.id || null, projectId: project?.id || null, visionSceneId: visionScene?.id || null, teamMemberId: teamMember?.id || null, alt: input.alt.trim(), placeholder: false, approved: false, source: 'Local Studio import; usage permission to verify', size: output.length, width: finalMeta.width, height: finalMeta.height };
        site.media.push(asset);
        if (client && !project) {
          const target = site.clients.find((item) => item.id === client.id);
          if (kind === 'client-logo') target.logoMediaId = id;
          else target.photos.push({ id: `client-photo-${randomUUID()}`, mediaId: id, showInGallery: true, focalX: 50, focalY: 50 });
        }
        if (service) site.services.find((item) => item.id === service.id).galleryMediaIds.push(id);
        if (project) site.projects.find((item) => item.id === project.id).galleryMediaIds.push(id);
        if (visionScene) site.vision.scenes.find((item) => item.id === visionScene.id).mediaId = id;
        if (teamMember) site.teamMembers.find((item) => item.id === teamMember.id).portraitMediaId = id;
        try { await writeSite(site); await build(); }
        catch (error) { await writeSite(original); throw error; }
        return send(res, 201, asset);
      } catch (error) { await Promise.all([rm(file, { force: true }), rm(thumb, { force: true })]); throw error; }
    }
    if (req.method === 'GET') return serve(res, decodeURIComponent(url.pathname));
    return send(res, 404, { error: 'Not found' });
  } catch (error) { send(res, 400, { error: error.message }); }
}).listen(port, '127.0.0.1', () => console.log(`5AM Studio: http://127.0.0.1:${port}`));
