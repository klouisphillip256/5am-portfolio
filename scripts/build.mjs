import { mkdir, copyFile, writeFile, readdir, unlink, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { readSite, ROOT, escapeHtml as e } from '../lib/content.mjs';
import { brandVariables, siteHeader, siteFooter, renderCapabilities, renderServicePage, renderSitemap } from '../lib/service-pages.mjs';
import { renderPortfolio, renderProjectPage, publicProject } from '../lib/project-pages.mjs';
import { renderVision } from '../lib/vision-pages.mjs';
import { renderTeam } from '../lib/team-pages.mjs';

const site = await readSite();
const out = resolve(ROOT, 'dist');
const mediaById = new Map(site.media.map((item) => [item.id, item]));
const image = (id, eager = false) => {
  const media = mediaById.get(id);
  return `<img src="${e(media.path)}" alt="${e(media.alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
};
const hero = site.hero.scenes.map((scene, index) => `<div class="hero-scene${index === 0 ? ' is-active' : ''}" data-scene="${index}" style="--focal-x:${scene.focalX}%;--focal-y:${scene.focalY}%">
  <div class="hero-image">${image(scene.mediaId, index === 0)}</div>
  <div class="hero-shade"></div>
  <div class="hero-copy"><span class="eyebrow">5AM MEDIA GROUP <span class="line"></span> ${String(index + 1).padStart(2, '0')} / 03</span>${index === 0 ? `<h1>${e(scene.statement)}</h1>` : `<h2>${e(scene.statement)}</h2>`}<p>Ideas rise here.</p></div>
</div>`).join('\n');
const aboutSlides = site.about.slides.map((slide, index) => {
  const media = mediaById.get(slide.mediaId);
  return `<figure class="about-slide${index === 0 ? ' is-active' : ''}" data-slide="${index}" data-role="${e(slide.role)}" style="--focal-x:${slide.focalX}%;--focal-y:${slide.focalY}%;--about-transition:${site.about.transition}s"${index ? ' aria-hidden="true"' : ''}>${image(slide.mediaId, index === 0)}${media.placeholder ? '<figcaption>Photography to be added</figcaption>' : ''}</figure>`;
}).join('');
const galleryClients = [...site.clients].filter((client) => client.visible).sort((a, b) => a.order - b.order);
const galleryEntries = galleryClients.flatMap((client) => client.photos.filter((photo) => photo.showInGallery).map((photo) => ({ client, photo, media: mediaById.get(photo.mediaId) })));
const galleryCard = ({ client, photo, media }) => `<figure class="client-card" data-client-id="${e(client.id)}" data-photo-id="${e(photo.id)}" tabindex="0" aria-label="${e(client.name)}: ${e(media.alt)}" style="--focal-x:${photo.focalX}%;--focal-y:${photo.focalY}%"><img src="${e(media.path)}" alt="${e(media.alt)}" loading="lazy" decoding="async">${media.placeholder || client.placeholder ? '<span class="client-provisional">Provisional image</span>' : ''}${site.clientGallery.showCaptions ? `<figcaption>${client.logoMediaId ? `<img class="client-logo" src="${e(mediaById.get(client.logoMediaId).path)}" alt="" loading="lazy">` : ''}<span>${e(client.name)}</span></figcaption>` : ''}</figure>`;
const galleryRows = galleryEntries.length > 1 ? Array.from({ length: site.clientGallery.rows }, (_, index) => {
  const entries = index === 0 ? galleryEntries : [...galleryEntries.slice(1), galleryEntries[0]];
  const direction = index % 2 === 0 ? site.clientGallery.direction : (site.clientGallery.direction === 'left' ? 'right' : 'left');
  return `<div class="client-row" data-direction="${direction}" aria-label="Client photographs, row ${index + 1}"><div class="client-track"><div class="client-set">${entries.map(galleryCard).join('')}</div></div></div>`;
}).join('') : galleryEntries.length === 1 ? `<div class="client-single">${galleryCard(galleryEntries[0])}</div>` : '<p class="client-empty">Client photography will appear here when approved assets are available.</p>';
const clientsSection = site.clientGallery.visible ? `<section class="client-gallery section${site.clientGallery.pauseOnHover ? ' pause-on-hover' : ''}" id="clients" aria-labelledby="clients-title" style="--photo-width:${site.clientGallery.photoWidth}px;--photo-ratio:${site.clientGallery.aspectRatio};--client-gap:${site.clientGallery.gap}px" data-speed="${site.clientGallery.speed}"><div class="client-heading"><div><div class="section-label">CLIENT WORK</div><h2 id="clients-title">Clients & collaborations.</h2></div>${galleryEntries.length > 1 ? '<button class="client-pause" type="button" aria-pressed="false">Pause gallery</button>' : ''}</div><div class="client-rows">${galleryRows}</div></section>` : '';
const homeCanonical = site.seo.canonical || (site.seo.siteUrl ? `${site.seo.siteUrl.replace(/\/$/, '')}/` : null);
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#101216"><title>${e(site.seo.title)}</title><meta name="description" content="${e(site.seo.description)}">${homeCanonical ? `<link rel="canonical" href="${e(homeCanonical)}">` : ''}${brandVariables(site)}<link rel="stylesheet" href="/site.css"><script defer src="/hero.js"></script><script defer src="/about.js"></script><script defer src="/carousel-loop.js"></script><script defer src="/clients.js"></script><script defer src="/capabilities.js"></script><script defer src="/projects.js"></script><script defer src="/vision.js"></script><script defer src="/team.js"></script></head>
<body><a class="skip-link" href="#main">Skip to content</a>${siteHeader(true, site.portfolio.visible, site.vision.visible, site.teamCarousel.visible)}
<main id="main"><section class="hero-journey" id="top" style="--hero-extent:${site.hero.scrollDistance}svh;--transition:${site.hero.transition}s" aria-label="5AM Media Group"><div class="hero-sticky">${hero}<div class="hero-progress" aria-label="Hero scene"><span class="is-active">01</span><span>02</span><span>03</span></div><a class="scroll-hint" href="#about">Scroll to explore</a></div></section>
<section class="about section" id="about" aria-labelledby="about-title"><div class="about-layout"><div class="about-copy"><div class="section-label">WHO WE ARE</div><h2 id="about-title">${e(site.about.heading)}</h2><p class="about-overview">${e(site.about.overview)}</p><div class="about-purpose"><span>OUR PURPOSE</span><p>${e(site.about.purpose)}</p></div></div><div class="about-visual" data-duration="${site.about.slideshowDuration * 1000}"><div class="about-slides">${aboutSlides}</div><div class="about-controls"><button type="button" class="about-previous" aria-label="Previous photograph">Previous</button><span class="about-count" aria-live="polite">01 / ${String(site.about.slides.length).padStart(2, '0')}</span><button type="button" class="about-next" aria-label="Next photograph">Next</button><button type="button" class="about-pause" aria-pressed="false">Pause</button></div></div></div></section>
${clientsSection}
${renderCapabilities(site, mediaById)}
${renderPortfolio(site, mediaById)}
${renderVision(site, mediaById)}
${renderTeam(site, mediaById)}
<section class="contact section" id="contact"><div class="section-label">GET IN TOUCH</div><h2>Let's make something matter.</h2>${site.contact.email ? `<a class="contact-link" href="mailto:${e(site.contact.email)}">Start a conversation</a>` : `<p>Contact details will be published when verified.</p>`}</section></main>${siteFooter(true)}</body></html>`;
await mkdir(out, { recursive: true });
const libraryOut = resolve(out, 'media/library');
const currentLibraryFiles = new Set(site.media.flatMap((m) => [m.path, m.thumbnail].filter(Boolean).filter((path) => path.startsWith('/media/library/')).map((path) => path.split('/').pop())));
for (const name of await readdir(libraryOut).catch(() => [])) {
  if (/^[0-9a-f-]{36}(?:-thumb)?\.webp$/.test(name) && !currentLibraryFiles.has(name)) await unlink(resolve(libraryOut, name));
}
const currentClientFiles = new Set(site.media.flatMap((m) => [m.path, m.thumbnail].filter(Boolean).filter((path) => path.startsWith('/media/clients/')).map((path) => path.slice(1))));
const clientsOut = resolve(out, 'media/clients');
for (const clientDir of await readdir(clientsOut, { withFileTypes: true }).catch(() => [])) {
  if (!clientDir.isDirectory() || !/^[a-z0-9-]+$/.test(clientDir.name)) continue;
  for (const category of ['photos', 'logos']) {
    const categoryDir = resolve(clientsOut, clientDir.name, category);
    for (const name of await readdir(categoryDir).catch(() => [])) {
      if (/^[0-9a-f-]{36}(?:-thumb)?\.webp$/.test(name) && !currentClientFiles.has(`media/clients/${clientDir.name}/${category}/${name}`)) await unlink(resolve(categoryDir, name));
    }
  }
}
const currentServiceFiles = new Set(site.media.flatMap((m) => [m.path, m.thumbnail].filter(Boolean).filter((path) => path.startsWith('/media/services/')).map((path) => path.slice(1))));
const servicesMediaOut = resolve(out, 'media/services');
for (const serviceDir of await readdir(servicesMediaOut, { withFileTypes: true }).catch(() => [])) {
  if (!serviceDir.isDirectory() || !/^[a-z0-9-]+$/.test(serviceDir.name)) continue;
  for (const name of await readdir(resolve(servicesMediaOut, serviceDir.name)).catch(() => [])) {
    if (/^[0-9a-f-]{36}(?:-thumb)?\.webp$/.test(name) && !currentServiceFiles.has(`media/services/${serviceDir.name}/${name}`)) await unlink(resolve(servicesMediaOut, serviceDir.name, name));
  }
}
const currentProjectFiles = new Set(site.media.flatMap((m) => [m.path, m.thumbnail].filter(Boolean).filter((path) => path.startsWith('/media/projects/')).map((path) => path.slice(1))));
const projectsMediaOut = resolve(out, 'media/projects');
for (const clientDir of await readdir(projectsMediaOut, { withFileTypes: true }).catch(() => [])) {
  if (!clientDir.isDirectory() || !/^[a-z0-9-]+$/.test(clientDir.name)) continue;
  for (const projectDir of await readdir(resolve(projectsMediaOut, clientDir.name), { withFileTypes: true }).catch(() => [])) {
    if (!projectDir.isDirectory() || !/^[a-z0-9-]+$/.test(projectDir.name)) continue;
    for (const name of await readdir(resolve(projectsMediaOut, clientDir.name, projectDir.name)).catch(() => [])) {
      if (/^[0-9a-f-]{36}(?:-thumb)?\.webp$/.test(name) && !currentProjectFiles.has(`media/projects/${clientDir.name}/${projectDir.name}/${name}`)) await unlink(resolve(projectsMediaOut, clientDir.name, projectDir.name, name));
    }
  }
}
const currentTeamFiles = new Set(site.media.flatMap((m) => [m.path, m.thumbnail].filter(Boolean).filter((path) => path.startsWith('/media/team/')).map((path) => path.slice(1))));
const teamMediaOut = resolve(out, 'media/team');
for (const memberDir of await readdir(teamMediaOut, { withFileTypes: true }).catch(() => [])) {
  if (!memberDir.isDirectory() || !/^[a-z0-9-]+$/.test(memberDir.name)) continue;
  for (const name of await readdir(resolve(teamMediaOut, memberDir.name)).catch(() => [])) {
    if (/^[0-9a-f-]{36}(?:-thumb)?\.webp$/.test(name) && !currentTeamFiles.has(`media/team/${memberDir.name}/${name}`)) await unlink(resolve(teamMediaOut, memberDir.name, name));
  }
}
await writeFile(resolve(out, 'index.html'), html);
for (const file of ['site.css', 'hero.js', 'about.js', 'carousel-loop.js', 'clients.js', 'capabilities.js', 'projects.js', 'vision.js', 'team.js']) await copyFile(resolve(ROOT, 'website', file), resolve(out, file));
await mkdir(resolve(out, 'fonts'), { recursive: true });
for (const family of ['outfit', 'jost']) {
  await copyFile(resolve(ROOT, 'node_modules', '@fontsource-variable', family, 'files', `${family}-latin-wght-normal.woff2`), resolve(out, 'fonts', `${family}-latin-wght-normal.woff2`));
  await copyFile(resolve(ROOT, 'node_modules', '@fontsource-variable', family, 'LICENSE'), resolve(out, 'fonts', `${family}-LICENSE.txt`));
}
for (const media of site.media) {
  const destination = resolve(out, media.path.slice(1));
  const source = media.path.startsWith('/media/work/') ? resolve(ROOT, 'assets/work', media.originalName) : resolve(ROOT, 'public', media.path.slice(1));
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
  if (media.thumbnail) {
    const thumbDestination = resolve(out, media.thumbnail.slice(1));
    await mkdir(dirname(thumbDestination), { recursive: true });
    await copyFile(resolve(ROOT, 'public', media.thumbnail.slice(1)), thumbDestination);
  }
}
const serviceOut = resolve(out, 'services');
await mkdir(serviceOut, { recursive: true });
const visibleServices = site.services.filter((service) => service.visible);
const visibleSlugs = new Set(visibleServices.map((service) => service.slug));
for (const entry of await readdir(serviceOut, { withFileTypes: true })) {
  if (entry.isDirectory() && /^[a-z0-9-]+$/.test(entry.name) && !visibleSlugs.has(entry.name)) await rm(resolve(serviceOut, entry.name, 'index.html'), { force: true });
}
for (const service of visibleServices) {
  const directory = resolve(serviceOut, service.slug);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, 'index.html'), renderServicePage(site, service, mediaById));
}
const workOut = resolve(out, 'work');
await mkdir(workOut, { recursive: true });
const visibleProjects = site.projects.filter((project) => publicProject(site, project));
const visibleProjectSlugs = new Set(visibleProjects.map((project) => project.slug));
for (const entry of await readdir(workOut, { withFileTypes: true })) {
  if (entry.isDirectory() && /^[a-z0-9-]+$/.test(entry.name) && !visibleProjectSlugs.has(entry.name)) await rm(resolve(workOut, entry.name, 'index.html'), { force: true });
}
for (const project of visibleProjects) {
  const directory = resolve(workOut, project.slug);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, 'index.html'), renderProjectPage(site, project, mediaById));
}
const sitemap = renderSitemap(site);
if (sitemap) await writeFile(resolve(out, 'sitemap.xml'), sitemap);
else await rm(resolve(out, 'sitemap.xml'), { force: true });
await writeFile(resolve(out, 'robots.txt'), `User-agent: *\nAllow: /\n${site.seo.siteUrl ? `Sitemap: ${site.seo.siteUrl.replace(/\/$/, '')}/sitemap.xml\n` : ''}`);
console.log(`Built ${site.hero.scenes.length} hero scenes, ${visibleServices.length} service pages, ${visibleProjects.length} project pages and ${site.media.length} media assets to dist/`);
