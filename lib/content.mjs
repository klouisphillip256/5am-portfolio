import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

export const ROOT = resolve(import.meta.dirname, '..');
export const CONTENT_FILE = resolve(ROOT, 'content/site.json');
export const STATEMENTS = ['Building Brands.', 'Enabling Growth.', 'Creating Opportunities.'];
export const PURPOSE_STATEMENT = 'To create value through people, brands, relationships, and opportunities.';
export const VISION_STATEMENTS = [
  'To empower young people, grow communities, and build successful businesses through meaningful opportunities.',
  'To combine creativity, expertise, technology, and partnerships to drive business growth and create lasting impact.'
];
const fail = (message) => { throw new Error(message); };
const string = (value, label, max = 500) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) fail(`${label} must be a nonempty string of at most ${max} characters`);
};
const number = (value, label, min, max) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) fail(`${label} must be between ${min} and ${max}`);
};

export function validateSite(data) {
  if (!data || typeof data !== 'object' || data.version !== 1) fail('Unsupported content version');
  if (!data.brand || data.brand.dark !== '#101216' || data.brand.lime !== '#99CA3C' || data.brand.white !== '#FFFFFF' || data.brand.lightGrey !== '#D9DCE1') fail('Brand colours are protected');
  if (!data.hero || !Array.isArray(data.hero.scenes) || data.hero.scenes.length !== 3) fail('Hero requires exactly three scenes');
  number(data.hero.scrollDistance, 'Hero scroll distance', 80, 320);
  number(data.hero.transition, 'Hero transition', 0.1, 0.8);
  if (!Array.isArray(data.media) || data.media.length > 200) fail('Invalid media registry');
  const mediaIds = new Set();
  for (const media of data.media) {
    string(media.id, 'Media ID', 80); string(media.path, 'Media path', 250); string(media.alt, 'Media alt', 300);
    string(media.originalName, 'Original filename', 150);
    if (!/^[a-z0-9-]+$/.test(media.id) || mediaIds.has(media.id)) fail('Media IDs must be unique slugs');
    if (!/^\/media\/[a-z0-9/_-]+\.(webp|png|jpe?g|svg)$/.test(media.path) || media.path.includes('..')) fail('Unsafe media path');
    if (!/^[^\\/]+\.(webp|png|jpe?g|svg)$/i.test(media.originalName)) fail('Unsafe original filename');
    if (media.thumbnail && !/^\/media\/[a-z0-9/_-]+\.webp$/.test(media.thumbnail)) fail('Unsafe thumbnail path');
    if (typeof media.placeholder !== 'boolean' || typeof media.approved !== 'boolean') fail('Invalid media status');
    mediaIds.add(media.id);
  }
  data.hero.scenes.forEach((scene, index) => {
    if (scene.id !== ['building-brands', 'enabling-growth', 'creating-opportunities'][index] || scene.statement !== STATEMENTS[index]) fail('Official hero statements and order are protected');
    if (!mediaIds.has(scene.mediaId)) fail(`Hero scene ${index + 1} references missing media`);
    number(scene.focalX, 'Focal X', 0, 100); number(scene.focalY, 'Focal Y', 0, 100);
  });
  string(data.about?.heading, 'About heading', 120);
  string(data.about?.overview, 'About overview', 2000);
  string(data.about?.purpose, 'About purpose', 500);
  if (data.about.purpose !== PURPOSE_STATEMENT) fail('Official purpose statement is protected');
  number(data.about?.slideshowDuration, 'About slideshow duration', 2, 20);
  number(data.about?.transition, 'About transition', 0.2, 3);
  if (!Array.isArray(data.about?.slides) || data.about.slides.length < 1 || data.about.slides.length > 12) fail('About requires 1–12 slides');
  const slideIds = new Set();
  for (const slide of data.about.slides) {
    string(slide.id, 'About slide ID', 80);
    if (!/^[a-z0-9-]+$/.test(slide.id) || slideIds.has(slide.id)) fail('About slide IDs must be unique slugs');
    if (!mediaIds.has(slide.mediaId)) fail(`About slide ${slide.id} references missing media`);
    if (!['founder', 'leadership', 'team', 'behind-the-scenes'].includes(slide.role)) fail('Invalid About photo role');
    number(slide.focalX, 'About focal X', 0, 100); number(slide.focalY, 'About focal Y', 0, 100);
    slideIds.add(slide.id);
  }
  if (!Array.isArray(data.vision?.statements) || data.vision.statements.some((s, i) => s !== VISION_STATEMENTS[i]) || data.vision.statements.length !== 2) fail('Official vision statements are protected');
  string(data.vision.heading, 'Vision heading', 120);
  if (typeof data.vision.visible !== 'boolean' || typeof data.vision.approved !== 'boolean') fail('Invalid vision status');
  number(data.vision.scrollDistance, 'Vision scroll distance', 120, 500);
  number(data.vision.transitionRange, 'Vision transition range', 0.15, 0.7);
  number(data.vision.imageWidth, 'Vision image width', 420, 1100);
  if (!Array.isArray(data.vision.scenes) || data.vision.scenes.length < 1 || data.vision.scenes.length > 12) fail('Vision requires 1-12 visual scenes');
  const visionSceneIds = new Set();
  for (const scene of data.vision.scenes) {
    string(scene.id, 'Vision scene ID', 80); string(scene.headline, 'Vision scene headline', 150);
    if (!/^[a-z0-9-]+$/.test(scene.id) || visionSceneIds.has(scene.id)) fail('Vision scene IDs must be unique slugs');
    if (scene.supportingText !== null && (typeof scene.supportingText !== 'string' || !scene.supportingText.trim() || scene.supportingText.length > 600)) fail('Invalid vision supporting text');
    if (!mediaIds.has(scene.mediaId)) fail(`Vision scene ${scene.id} references missing media`);
    if (typeof scene.visible !== 'boolean') fail('Invalid vision scene visibility');
    number(scene.focalX, 'Vision focal X', 0, 100); number(scene.focalY, 'Vision focal Y', 0, 100);
    visionSceneIds.add(scene.id);
  }
  if (!Array.isArray(data.clients) || data.clients.length > 100) fail('Invalid client list');
  const clientIds = new Set(); const clientSlugs = new Set(); const photoIds = new Set(); const orders = new Set();
  for (const client of data.clients) {
    string(client.id, 'Client ID', 80); string(client.slug, 'Client slug', 100); string(client.name, 'Client name', 120);
    if (!/^[a-z0-9-]+$/.test(client.id) || clientIds.has(client.id)) fail('Client IDs must be unique slugs');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(client.slug) || clientSlugs.has(client.slug)) fail('Client slugs must be unique URL-friendly values');
    if (!Number.isInteger(client.order) || client.order < 0 || orders.has(client.order)) fail('Client order must be a unique nonnegative integer');
    if (client.description !== null && (typeof client.description !== 'string' || client.description.length > 1000)) fail('Invalid client description');
    if (client.website !== null && (typeof client.website !== 'string' || !/^https:\/\//.test(client.website))) fail('Client website must use HTTPS');
    if (client.logoMediaId !== null && !mediaIds.has(client.logoMediaId)) fail(`Client ${client.id} references missing logo media`);
    if (typeof client.visible !== 'boolean' || typeof client.placeholder !== 'boolean' || typeof client.approved !== 'boolean') fail('Invalid client status');
    if (!Array.isArray(client.projectIds) || client.projectIds.some((id) => typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id))) fail('Invalid future project associations');
    if (!Array.isArray(client.photos) || client.photos.length > 30) fail('Invalid client photographs');
    for (const photo of client.photos) {
      string(photo.id, 'Client photo ID', 80);
      if (!/^[a-z0-9-]+$/.test(photo.id) || photoIds.has(photo.id)) fail('Client photo IDs must be unique slugs');
      if (!mediaIds.has(photo.mediaId)) fail(`Client ${client.id} references missing photograph media`);
      if (typeof photo.showInGallery !== 'boolean') fail('Invalid client photograph visibility');
      number(photo.focalX, 'Client focal X', 0, 100); number(photo.focalY, 'Client focal Y', 0, 100);
      photoIds.add(photo.id);
    }
    clientIds.add(client.id); clientSlugs.add(client.slug); orders.add(client.order);
  }
  const gallery = data.clientGallery;
  if (!gallery || typeof gallery.visible !== 'boolean' || ![1, 2].includes(gallery.rows) || !['left', 'right'].includes(gallery.direction) || typeof gallery.showCaptions !== 'boolean' || typeof gallery.pauseOnHover !== 'boolean') fail('Invalid client gallery configuration');
  number(gallery.speed, 'Client gallery speed', 15, 120);
  number(gallery.photoWidth, 'Client photograph width', 260, 680);
  number(gallery.aspectRatio, 'Client photograph aspect ratio', 0.75, 2);
  number(gallery.gap, 'Client photograph spacing', 8, 80);
  if (!data.capabilities || typeof data.capabilities !== 'object') fail('Invalid capabilities configuration');
  number(data.capabilities.transition, 'Capability transition', 0.1, 0.8);
  if (!Array.isArray(data.services) || data.services.length > 50) fail('Invalid service list');
  const serviceIds = new Set(); const serviceSlugs = new Set(); const serviceOrders = new Set(); const serviceSeoTitles = new Set();
  for (const service of data.services) {
    string(service.id, 'Service ID', 80); string(service.slug, 'Service slug', 100); string(service.title, 'Service title', 120);
    string(service.shortDescription, 'Service short description', 350);
    if (!/^[a-z0-9-]+$/.test(service.id) || serviceIds.has(service.id)) fail('Service IDs must be unique slugs');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(service.slug) || serviceSlugs.has(service.slug)) fail('Service slugs must be unique URL-friendly values');
    if (!Number.isInteger(service.order) || service.order < 0 || serviceOrders.has(service.order)) fail('Service order must be a unique nonnegative integer');
    if (service.detailedDescription !== null && (typeof service.detailedDescription !== 'string' || !service.detailedDescription.trim() || service.detailedDescription.length > 4000)) fail('Invalid service detail');
    if (typeof service.visible !== 'boolean' || typeof service.approved !== 'boolean') fail('Invalid service status');
    for (const id of [service.heroMediaId, service.homepageMediaId]) if (!mediaIds.has(id)) fail(`Service ${service.id} references missing media`);
    if (!Array.isArray(service.galleryMediaIds) || service.galleryMediaIds.length > 20 || new Set(service.galleryMediaIds).size !== service.galleryMediaIds.length || service.galleryMediaIds.some((id) => !mediaIds.has(id))) fail(`Service ${service.id} has invalid gallery media`);
    if (!Array.isArray(service.relatedProjectIds) || service.relatedProjectIds.length > 20 || service.relatedProjectIds.some((id) => typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id))) fail(`Service ${service.id} has invalid related projects`);
    if (!Array.isArray(service.sections) || service.sections.length > 10) fail(`Service ${service.id} has invalid content sections`);
    const sectionIds = new Set();
    for (const section of service.sections) {
      string(section.id, 'Service section ID', 80); string(section.heading, 'Service section heading', 120); string(section.body, 'Service section body', 2000);
      if (!/^[a-z0-9-]+$/.test(section.id) || sectionIds.has(section.id)) fail('Service section IDs must be unique slugs');
      if (section.mediaId !== null && !mediaIds.has(section.mediaId)) fail(`Service section ${section.id} references missing media`);
      sectionIds.add(section.id);
    }
    number(service.motion?.focalX, 'Service focal X', 0, 100); number(service.motion?.focalY, 'Service focal Y', 0, 100);
    string(service.seo?.title, 'Service SEO title', 100); string(service.seo?.description, 'Service SEO description', 300);
    if (serviceSeoTitles.has(service.seo.title)) fail('Service SEO titles must be unique');
    if (service.seo.socialMediaId !== null && !mediaIds.has(service.seo.socialMediaId)) fail(`Service ${service.id} references missing social media`);
    serviceIds.add(service.id); serviceSlugs.add(service.slug); serviceOrders.add(service.order); serviceSeoTitles.add(service.seo.title);
  }
  const portfolio = data.portfolio;
  if (!portfolio || typeof portfolio.visible !== 'boolean' || typeof portfolio.fade !== 'boolean' || typeof portfolio.captionTransition !== 'boolean') fail('Invalid portfolio configuration');
  number(portfolio.foregroundScale, 'Portfolio foreground scale', 1, 2);
  number(portfolio.photoWidth, 'Portfolio photograph width', 400, 1200);
  number(portfolio.aspectRatio, 'Portfolio photograph aspect ratio', 0.6, 2);
  number(portfolio.perspective, 'Portfolio perspective', 500, 1800);
  number(portfolio.scrollDistance, 'Portfolio scroll distance', 120, 600);
  number(portfolio.depthSpacing, 'Portfolio depth spacing', 100, 600);
  number(portfolio.transitionRange, 'Portfolio transition range', 0.15, 0.7);
  if (!Array.isArray(data.projects) || data.projects.length > 100) fail('Invalid project list');
  const projectIds = new Set(); const projectSlugs = new Set(); const projectOrders = new Set(); const projectSeoTitles = new Set();
  for (const project of data.projects) {
    string(project.id, 'Project ID', 80); string(project.slug, 'Project slug', 100); string(project.title, 'Project title', 120);
    if (!/^[a-z0-9-]+$/.test(project.id) || projectIds.has(project.id)) fail('Project IDs must be unique slugs');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) || projectSlugs.has(project.slug)) fail('Project slugs must be unique URL-friendly values');
    if (!Number.isInteger(project.order) || project.order < 0 || projectOrders.has(project.order)) fail('Project order must be a unique nonnegative integer');
    if (!clientIds.has(project.clientId)) fail(`Project ${project.id} references missing client`);
    if (!Array.isArray(project.serviceIds) || project.serviceIds.length > 20 || new Set(project.serviceIds).size !== project.serviceIds.length || project.serviceIds.some((id) => !serviceIds.has(id))) fail(`Project ${project.id} references invalid services`);
    for (const [value, label, max] of [[project.shortDescription, 'short description', 350], [project.detailedDescription, 'detailed description', 4000], [project.category, 'category', 120]]) if (value !== null && (typeof value !== 'string' || !value.trim() || value.length > max)) fail(`Invalid project ${label}`);
    if (project.completionDate !== null && (typeof project.completionDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(project.completionDate) || Number.isNaN(Date.parse(`${project.completionDate}T00:00:00Z`)))) fail('Invalid project completion date');
    if (!mediaIds.has(project.coverMediaId)) fail(`Project ${project.id} references missing cover media`);
    if (!Array.isArray(project.galleryMediaIds) || project.galleryMediaIds.length > 30 || new Set(project.galleryMediaIds).size !== project.galleryMediaIds.length || project.galleryMediaIds.some((id) => !mediaIds.has(id))) fail(`Project ${project.id} has invalid gallery media`);
    if (!Array.isArray(project.videoRefs) || project.videoRefs.length > 5 || project.videoRefs.some((url) => typeof url !== 'string' || !/^https:\/\/[a-z0-9.-]+(?:\/[^\s]*)?$/i.test(url))) fail(`Project ${project.id} has invalid video references`);
    if (typeof project.featured !== 'boolean' || typeof project.visible !== 'boolean' || typeof project.approved !== 'boolean') fail('Invalid project status');
    number(project.motion?.focalX, 'Project focal X', 0, 100); number(project.motion?.focalY, 'Project focal Y', 0, 100);
    string(project.seo?.title, 'Project SEO title', 100); string(project.seo?.description, 'Project SEO description', 300);
    if (projectSeoTitles.has(project.seo.title)) fail('Project SEO titles must be unique');
    if (project.seo.socialMediaId !== null && !mediaIds.has(project.seo.socialMediaId)) fail(`Project ${project.id} references missing social media`);
    projectIds.add(project.id); projectSlugs.add(project.slug); projectOrders.add(project.order); projectSeoTitles.add(project.seo.title);
  }
  for (const client of data.clients) {
    const expected = data.projects.filter((project) => project.clientId === client.id).map((project) => project.id).sort();
    if (new Set(client.projectIds).size !== client.projectIds.length || JSON.stringify([...client.projectIds].sort()) !== JSON.stringify(expected)) fail(`Client ${client.id} project associations must match projects`);
  }
  for (const service of data.services) {
    const expected = data.projects.filter((project) => project.serviceIds.includes(service.id)).map((project) => project.id).sort();
    if (new Set(service.relatedProjectIds).size !== service.relatedProjectIds.length || JSON.stringify([...service.relatedProjectIds].sort()) !== JSON.stringify(expected)) fail(`Service ${service.id} project associations must match projects`);
  }
  const teamCarousel = data.teamCarousel;
  if (!teamCarousel || typeof teamCarousel.visible !== 'boolean' || typeof teamCarousel.leadershipFirst !== 'boolean' || typeof teamCarousel.pauseOnHover !== 'boolean' || !['left', 'right'].includes(teamCarousel.direction)) fail('Invalid team carousel configuration');
  number(teamCarousel.speed, 'Team carousel speed', 10, 80);
  number(teamCarousel.portraitWidth, 'Team portrait width', 260, 520);
  number(teamCarousel.aspectRatio, 'Team portrait aspect ratio', 0.6, 1.2);
  number(teamCarousel.gap, 'Team portrait spacing', 12, 100);
  if (!Array.isArray(data.teamMembers) || data.teamMembers.length > 100) fail('Invalid team member list');
  const teamIds = new Set(); const teamOrders = new Set();
  for (const member of data.teamMembers) {
    string(member.id, 'Team member ID', 80); string(member.name, 'Team member name', 120); string(member.role, 'Team member role', 120);
    if (!/^[a-z0-9-]+$/.test(member.id) || teamIds.has(member.id)) fail('Team member IDs must be unique slugs');
    if (!Number.isInteger(member.order) || member.order < 0 || teamOrders.has(member.order)) fail('Team member order must be a unique nonnegative integer');
    if (member.department !== null && (typeof member.department !== 'string' || !member.department.trim() || member.department.length > 120)) fail('Invalid team department');
    if (member.biography !== null && (typeof member.biography !== 'string' || !member.biography.trim() || member.biography.length > 2000)) fail('Invalid team biography');
    if (!mediaIds.has(member.portraitMediaId)) fail(`Team member ${member.id} references missing portrait media`);
    number(member.focalX, 'Team portrait focal X', 0, 100); number(member.focalY, 'Team portrait focal Y', 0, 100);
    if (typeof member.leadership !== 'boolean' || typeof member.visible !== 'boolean' || typeof member.approved !== 'boolean' || typeof member.placeholder !== 'boolean') fail('Invalid team member status');
    if (!Array.isArray(member.professionalLinks) || member.professionalLinks.length > 5) fail('Invalid team professional links');
    for (const link of member.professionalLinks) {
      string(link.label, 'Professional link label', 80);
      if (typeof link.url !== 'string' || link.url.length > 300 || typeof link.approved !== 'boolean') fail('Invalid professional link');
      let url;
      try { url = new URL(link.url); } catch { fail('Invalid professional link'); }
      if (url.protocol !== 'https:' || url.username || url.password) fail('Professional links must use HTTPS');
    }
    teamIds.add(member.id); teamOrders.add(member.order);
  }
  if (!Array.isArray(data.work)) fail('Invalid work list');
  for (const item of data.work) {
    string(item.id, 'Work ID', 80); string(item.name, 'Work name', 120); string(item.description, 'Work description', 300);
    if (!mediaIds.has(item.mediaId)) fail(`Work item ${item.id} references missing media`);
  }
  if (!data.contact || typeof data.contact !== 'object') fail('Invalid contact configuration');
  if (typeof data.contact.ctaVisible !== 'boolean') fail('Invalid contact CTA visibility');
  string(data.contact.ctaLabel, 'Contact CTA label', 80);
  string(data.contact.ctaHeading, 'Contact CTA heading', 150);
  string(data.contact.ctaSupportingText, 'Contact CTA supporting text', 300);
  if (typeof data.contact.verified !== 'boolean') fail('Invalid contact verification status');
  if (!Array.isArray(data.contact.emails) || data.contact.emails.length > 20) fail('Invalid contact email list');
  for (const email of data.contact.emails) {
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Invalid contact email');
  }
  if (!Array.isArray(data.contact.phones) || data.contact.phones.length > 20) fail('Invalid contact phone list');
  for (const phone of data.contact.phones) {
    if (typeof phone !== 'string' || !phone.trim() || phone.length > 60) fail('Invalid contact phone');
  }
  if (!Array.isArray(data.contact.locations) || data.contact.locations.length > 20) fail('Invalid contact location list');
  for (const location of data.contact.locations) {
    string(location.name, 'Contact location name', 80);
    if (location.address !== null && (typeof location.address !== 'string' || !location.address.trim() || location.address.length > 300)) fail('Invalid contact location address');
    if (typeof location.visible !== 'boolean') fail('Invalid contact location visibility');
  }
  if (!Array.isArray(data.contact.socialLinks) || data.contact.socialLinks.length > 20) fail('Invalid social link list');
  for (const link of data.contact.socialLinks) {
    string(link.label, 'Social link label', 80);
    if (typeof link.url !== 'string' || link.url.length > 300) fail('Invalid social link URL');
    let url;
    try { url = new URL(link.url); } catch { fail('Invalid social link URL'); }
    if (url.protocol !== 'https:' || url.username || url.password) fail('Social links must use HTTPS');
    if (typeof link.visible !== 'boolean') fail('Invalid social link visibility');
  }
  if (!Array.isArray(data.contact.footerNavigation) || data.contact.footerNavigation.length > 10) fail('Invalid footer navigation list');
  for (const group of data.contact.footerNavigation) {
    string(group.group, 'Footer navigation group', 80);
    if (!Array.isArray(group.links) || group.links.length > 30) fail('Invalid footer navigation links');
    for (const link of group.links) {
      string(link.label, 'Footer navigation label', 80);
      if (typeof link.href !== 'string' || !link.href.trim() || link.href.length > 300) fail('Invalid footer navigation href');
      if (typeof link.visible !== 'boolean') fail('Invalid footer navigation visibility');
    }
  }
  string(data.seo?.title, 'SEO title', 100); string(data.seo?.description, 'SEO description', 300);
  if (data.seo.canonical !== null && (typeof data.seo.canonical !== 'string' || !/^https:\/\//.test(data.seo.canonical))) fail('Canonical URL must use HTTPS');
  if (data.seo.siteUrl !== null) {
    if (typeof data.seo.siteUrl !== 'string') fail('Site URL must use HTTPS');
    let url;
    try { url = new URL(data.seo.siteUrl); } catch { fail('Invalid production site URL'); }
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || !['', '/'].includes(url.pathname)) fail('Production site URL must be an HTTPS origin');
  }
  return data;
}

export async function readSite() { return validateSite(JSON.parse(await readFile(CONTENT_FILE, 'utf8'))); }
export async function writeSite(data) {
  validateSite(data);
  const temp = resolve(dirname(CONTENT_FILE), `.site-${randomUUID()}.tmp`);
  try {
    await writeFile(temp, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
    await rename(temp, CONTENT_FILE);
  } catch (error) { await rm(temp, { force: true }); throw error; }
}

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
