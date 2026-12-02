import { escapeHtml as e } from './content.mjs';

const paragraphs = (value) => String(value).split(/\n\s*\n/).filter(Boolean).map((text) => `<p>${e(text.trim()).replace(/\n/g, '<br>')}</p>`).join('');
const mediaImage = (media, focalX = 50, focalY = 50, eager = false) => `<img src="${e(media.path)}" alt="${e(media.alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" style="object-position:${focalX}% ${focalY}%">`;
const draftBadge = '<span class="service-draft">Editorial copy under review</span>';

export function siteHeader(home = false, showWork = true, showVision = true, showTeam = true) {
  const link = (anchor) => `${home ? '' : '/'}#${anchor}`;
  return `<header class="site-header"><a class="brand brand-placeholder" href="${home ? '#top' : '/'}" aria-label="5AM Media Group home, temporary text logo"><strong>5AM MEDIA GROUP</strong><small>TEXT LOGO PLACEHOLDER</small></a><nav aria-label="Main navigation"><a href="${link('about')}">About</a><a href="${link('capabilities')}">Capabilities</a>${showWork ? `<a href="${link('work')}">Our work</a>` : ''}${showVision ? `<a href="${link('vision')}">Vision</a>` : ''}${showTeam ? `<a href="${link('team')}">Team</a>` : ''}<a href="${link('contact')}">Contact</a></nav><button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav">Menu</button><nav class="mobile-nav" id="mobile-nav" aria-label="Mobile navigation" hidden><a href="${link('about')}">About</a><a href="${link('capabilities')}">Capabilities</a>${showWork ? `<a href="${link('work')}">Our work</a>` : ''}${showVision ? `<a href="${link('vision')}">Vision</a>` : ''}${showTeam ? `<a href="${link('team')}">Team</a>` : ''}<a href="${link('contact')}">Contact</a></nav></header>`;
}
export function siteFooter(site, home = false) {
  const root = home ? '' : '/';
  const contact = site?.contact || {};
  const emails = (contact.emails || []).filter(Boolean);
  const phones = (contact.phones || []).filter(Boolean);
  const locations = (contact.locations || []).filter((l) => l.visible);
  const socials = (contact.socialLinks || []).filter((l) => l.visible);
  const navGroups = (contact.footerNavigation || []).filter((g) => (g.links || []).some((l) => l.visible));
  const year = new Date().getFullYear();
  const linksHtml = navGroups.map((group) => `<div class="footer-group"><h3>${e(group.group)}</h3><ul>${(group.links || []).filter((l) => l.visible).map((l) => `<li><a href="${l.href.startsWith('#') ? (home ? '' : '/') + l.href : l.href}">${e(l.label)}</a></li>`).join('')}</ul></div>`).join('');
  const serviceLinks = (site?.services || []).filter((s) => s.visible).sort((a,b)=>a.order-b.order).map((s) => `<li><a href="/services/${e(s.slug)}/">${e(s.title)}</a></li>`).join('');
  return `<footer class="site-footer"><div class="footer-inner"><a class="brand brand-placeholder" href="${home ? '#top' : '/'}" aria-label="5AM Media Group home, temporary text logo"><strong>5AM MEDIA GROUP</strong><small>TEXT LOGO PLACEHOLDER</small></a><p class="footer-tagline">Building Brands. Enabling Growth. Creating Opportunities.</p><div class="footer-nav">${linksHtml}${serviceLinks ? `<div class="footer-group"><h3>Services</h3><ul>${serviceLinks}</ul></div>` : ''}</div><div class="footer-contact">${emails.map((em) => `<a href="mailto:${e(em)}">${e(em)}</a>`).join(' ')} ${phones.map((p) => `<a href="tel:${e(p.replace(/\s+/g,''))}">${e(p)}</a>`).join(' ')} ${locations.map((l) => `<span>${e(l.name)}${l.address ? ` — ${e(l.address)}` : ''}</span>`).join(' ')} ${socials.map((s) => `<a href="${e(s.url)}" rel="noopener">${e(s.label)}</a>`).join(' ')}</div><p class="footer-copy">© ${year} 5AM Media Group</p><button type="button" class="back-to-top" onclick="window.scrollTo({top:0,behavior:'smooth'})">Back to top</button></div></footer>`;
}
export function brandVariables(site) {
  return `<style>:root{--dark:${e(site.brand.dark)};--lime:${e(site.brand.lime)};--white:${e(site.brand.white)};--light-grey:${e(site.brand.lightGrey)}}</style>`;
}

export function renderCapabilities(site, mediaById) {
  const services = [...site.services].filter((service) => service.visible).sort((a, b) => a.order - b.order);
  if (!services.length) return `<section class="capabilities section" id="capabilities" aria-labelledby="capabilities-title"><div class="section-label">WHAT WE DO</div><h2 id="capabilities-title">From first thought to full impact.</h2><p>Capability information is being prepared.</p></section>`;
  const list = services.map((service, index) => {
    const media = mediaById.get(service.homepageMediaId);
    return `<article class="capability-item${index === 0 ? ' is-active' : ''}" data-service-id="${e(service.id)}"><button type="button" class="capability-trigger" aria-expanded="true"><span class="capability-number">${String(index + 1).padStart(2, '0')}</span><span>${e(service.title)}</span><span class="capability-plus" aria-hidden="true">+</span></button><div class="capability-detail"><p>${e(service.shortDescription)}</p>${!service.approved ? draftBadge : ''}<a href="/services/${e(service.slug)}/">Explore ${e(service.title)}</a><div class="capability-inline-image">${mediaImage(media, service.motion.focalX, service.motion.focalY)}${media.placeholder ? '<span class="media-placeholder-label">Photography pending</span>' : ''}</div></div></article>`;
  }).join('');
  const images = services.map((service, index) => {
    const media = mediaById.get(service.homepageMediaId);
    return `<figure class="capability-panel-image${index === 0 ? ' is-active' : ''}" data-service-id="${e(service.id)}" style="--focal-x:${service.motion.focalX}%;--focal-y:${service.motion.focalY}%">${mediaImage(media, service.motion.focalX, service.motion.focalY)}${media.placeholder ? '<figcaption>Photography pending</figcaption>' : ''}</figure>`;
  }).join('');
  return `<section class="capabilities section" id="capabilities" aria-labelledby="capabilities-title" style="--capability-transition:${site.capabilities.transition}s"><div class="section-label">WHAT WE DO</div><div class="capabilities-layout"><div><h2 id="capabilities-title">From first thought to full impact.</h2><div class="capability-list">${list}</div></div><div class="capability-panel" aria-hidden="true">${images}</div></div></section>`;
}

export function renderServicePage(site, service, mediaById) {
  const origin = site.seo.siteUrl?.replace(/\/$/, '') || null;
  const canonical = origin ? `${origin}/services/${service.slug}/` : null;
  const hero = mediaById.get(service.heroMediaId);
  const social = service.seo.socialMediaId ? mediaById.get(service.seo.socialMediaId) : null;
  const socialUrl = social ? `${origin || ''}${social.path}` : null;
  const gallery = service.galleryMediaIds.length ? `<section class="service-gallery section" aria-labelledby="service-gallery-title"><div class="section-label">GALLERY</div><h2 id="service-gallery-title">A closer look.</h2><div class="service-gallery-grid">${service.galleryMediaIds.map((id) => { const media = mediaById.get(id); return `<figure>${mediaImage(media)}${media.placeholder ? '<figcaption>Photography pending</figcaption>' : ''}</figure>`; }).join('')}</div></section>` : '';
  const sections = service.sections.map((section) => `<section class="service-content-section section"><div class="service-content-copy"><h2>${e(section.heading)}</h2>${paragraphs(section.body)}</div>${section.mediaId ? `<figure>${mediaImage(mediaById.get(section.mediaId))}</figure>` : ''}</section>`).join('');
  const details = service.detailedDescription ? `<section class="service-detail section"><div class="section-label">OUR APPROACH</div><div class="service-detail-copy">${paragraphs(service.detailedDescription)}</div></section>` : '';
  const relatedProjects = [...site.projects].filter((project) => project.visible && project.approved && project.serviceIds.includes(service.id) && site.clients.some((client) => client.id === project.clientId && client.visible && client.approved)).sort((a, b) => a.order - b.order);
  const related = relatedProjects.length ? `<section class="service-related section"><div class="section-label">SELECTED PROJECTS</div><h2>Related work.</h2><div class="service-related-grid">${relatedProjects.map((project) => { const client = site.clients.find((item) => item.id === project.clientId); const media = mediaById.get(project.coverMediaId); return `<a href="/work/${e(project.slug)}/"><img src="${e(media.path)}" alt="${e(media.alt)}" loading="lazy" decoding="async"><span>${e(client.name)}</span><strong>${e(project.title)}</strong></a>`; }).join('')}</div></section>` : '';
  const others = [...site.services].filter((item) => item.visible && item.id !== service.id).sort((a, b) => a.order - b.order);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#101216"><title>${e(service.seo.title)}</title><meta name="description" content="${e(service.seo.description)}">${canonical ? `<link rel="canonical" href="${e(canonical)}">` : ''}${!service.approved ? '<meta name="robots" content="noindex,follow">' : ''}<meta property="og:type" content="website"><meta property="og:title" content="${e(service.seo.title)}"><meta property="og:description" content="${e(service.seo.description)}">${canonical ? `<meta property="og:url" content="${e(canonical)}">` : ''}${socialUrl ? `<meta property="og:image" content="${e(socialUrl)}">` : ''}${brandVariables(site)}<link rel="stylesheet" href="/site.css"><script defer src="/hero.js"></script></head><body class="service-page"><a class="skip-link" href="#main">Skip to content</a>${siteHeader(false, site.portfolio.visible, site.vision.visible, site.teamCarousel.visible)}<main id="main"><section class="service-hero section"><div class="service-hero-copy"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/#capabilities">Capabilities</a></nav><div class="section-label">WHAT WE DO</div><h1>${e(service.title)}</h1><p>${e(service.shortDescription)}</p>${!service.approved ? draftBadge : ''}</div><figure class="service-hero-image">${mediaImage(hero, service.motion.focalX, service.motion.focalY, true)}${hero.placeholder ? '<figcaption>Photography pending</figcaption>' : ''}</figure></section>${details}${sections}${gallery}${related}<section class="service-more section"><div class="section-label">EXPLORE MORE</div><h2>More capabilities.</h2><div class="service-more-links">${others.map((item) => `<a href="/services/${e(item.slug)}/">${e(item.title)}</a>`).join('')}</div></section><section class="service-contact section"><div class="section-label">GET IN TOUCH</div><h2>Let's talk about what's next.</h2><a href="/#contact">Start a conversation</a></section></main></body></html>`;
}

export function renderSitemap(site) {
  const origin = site.seo.siteUrl?.replace(/\/$/, '');
  if (!origin) return null;
  const urls = [`${origin}/`, ...site.services.filter((service) => service.visible && service.approved).map((service) => `${origin}/services/${service.slug}/`), ...site.projects.filter((project) => project.visible && project.approved && site.clients.some((client) => client.id === project.clientId && client.visible && client.approved)).map((project) => `${origin}/work/${project.slug}/`)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${e(url)}</loc></url>`).join('')}</urlset>\n`;
}
