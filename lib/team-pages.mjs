import { escapeHtml as e } from './content.mjs';

export function renderTeam(site, mediaById) {
  const config = site.teamCarousel;
  if (!config.visible) return '';
  const members = site.teamMembers.filter((member) => member.visible).sort((a, b) => config.leadershipFirst ? Number(b.leadership) - Number(a.leadership) || a.order - b.order : a.order - b.order);
  const heading = `<div class="team-heading"><div><div class="section-label">THE PEOPLE</div><h2 id="team-title">The people behind the work.</h2></div>${members.length > 1 ? '<button class="team-pause" type="button" aria-pressed="false">Pause team</button>' : ''}</div>`;
  if (!members.length) return `<section class="team-gallery section" id="team" aria-labelledby="team-title">${heading}<p class="team-empty">Team profiles will appear when verified names, roles and portraits are available.</p></section>`;
  const card = (member) => {
    const media = mediaById.get(member.portraitMediaId);
    const links = member.approved && !member.placeholder ? member.professionalLinks.filter((link) => link.approved) : [];
    return `<figure class="team-card" data-team-id="${e(member.id)}" tabindex="0" style="--focal-x:${member.focalX}%;--focal-y:${member.focalY}%"><div class="team-portrait"><img src="${e(media.path)}" alt="${e(media.alt)}" loading="lazy" decoding="async">${member.placeholder || media.placeholder || !member.approved ? '<span class="team-placeholder-badge">Development placeholder</span>' : ''}</div><figcaption><strong>${e(member.name)}</strong><span>${e(member.role)}</span>${member.department ? `<small>${e(member.department)}</small>` : ''}${member.biography ? `<p>${e(member.biography)}</p>` : ''}${links.length ? `<span class="team-links">${links.map((link) => `<a href="${e(link.url)}" target="_blank" rel="noopener noreferrer">${e(link.label)}</a>`).join('')}</span>` : ''}</figcaption></figure>`;
  };
  const cards = members.map(card).join('');
  const body = members.length === 1 ? `<div class="team-single">${cards}</div>` : `<div class="team-row" data-direction="${e(config.direction)}" aria-label="Team profiles"><div class="team-track"><div class="team-set">${cards}</div></div></div>`;
  return `<section class="team-gallery section${config.pauseOnHover ? ' pause-on-hover' : ''}" id="team" aria-labelledby="team-title" style="--team-width:${config.portraitWidth}px;--team-ratio:${config.aspectRatio};--team-gap:${config.gap}px" data-speed="${config.speed}">${heading}${body}</section>`;
}
