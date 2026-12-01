import { escapeHtml as e } from './content.mjs';

export function renderVision(site, mediaById) {
  const vision = site.vision;
  if (!vision.visible) return '';
  const scenes = vision.scenes.filter((scene) => scene.visible);
  const visuals = scenes.map((scene, index) => {
    const media = mediaById.get(scene.mediaId);
    return `<article class="vision-scene${index === 0 ? ' is-active' : ''}" data-vision-id="${e(scene.id)}" data-index="${index}" style="--focal-x:${scene.focalX}%;--focal-y:${scene.focalY}%"><div class="vision-copy"><span class="vision-number">${String(index + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}</span><h3>${e(scene.headline)}</h3>${scene.supportingText ? `<p>${e(scene.supportingText)}</p>` : ''}</div><figure class="vision-visual"><img src="${e(media.path)}" alt="${e(media.alt)}" loading="lazy" decoding="async">${media.placeholder || !media.approved ? '<figcaption>Vision photography pending approval</figcaption>' : ''}</figure></article>`;
  }).join('');
  const stage = scenes.length ? `<div class="vision-scroll" style="--vision-scroll:${vision.scrollDistance}svh;--vision-range:${vision.transitionRange};--vision-image-width:${vision.imageWidth}px"><div class="vision-sticky"><div class="vision-heading"><span class="section-label">OUR VISION</span><h2 id="vision-title">${e(vision.heading)}</h2>${!vision.approved ? '<span class="vision-draft">Visual presentation under review</span>' : ''}</div><div class="vision-stage">${visuals}</div><div class="vision-progress" aria-hidden="true">${scenes.map((_, index) => `<span${index === 0 ? ' class="is-active"' : ''}></span>`).join('')}</div></div></div>` : `<div class="vision-empty section"><div class="section-label">OUR VISION</div><h2 id="vision-title">${e(vision.heading)}</h2><p>Vision imagery is being prepared.</p></div>`;
  return `<section class="vision-journey" id="vision" aria-labelledby="vision-title">${stage}<div class="vision-foundation section"><div class="vision-foundation-grid"><div><div class="section-label">OUR PURPOSE</div><h3>Our purpose.</h3><p>${e(site.about.purpose)}</p></div><div><div class="section-label">OUR VISION</div><h3>Our vision.</h3>${vision.statements.map((statement) => `<blockquote>${e(statement)}</blockquote>`).join('')}</div></div></div></section>`;
}
