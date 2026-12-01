let teamSession = '';
let teamState;
const teamEscape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const teamApi = async (path, options = {}) => {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', 'X-Studio-Token': teamSession, ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
};

document.querySelector('aside nav a[href="#vision"]').insertAdjacentHTML('afterend', '<a href="#team">Team</a>');
document.querySelector('#vision').insertAdjacentHTML('afterend', `<section id="team"><div class="section-heading"><div><small>PEOPLE & PORTRAITS</small><h2>Team</h2></div><button id="save-team" type="button">Save Team</button></div><p>Initial profiles are development placeholders. Add verified names, roles and approved portraits before publishing real profiles.</p><div id="team-member-list"></div><button id="add-team-member" type="button">Add team member</button><fieldset class="team-settings"><legend>Carousel configuration</legend><div class="team-settings-grid"><label>Movement speed (px/sec) <input id="team-speed" type="number" min="10" max="80" step="1"></label><label>Direction <select id="team-direction"><option value="left">Left</option><option value="right">Right</option></select></label><label>Portrait width (px) <input id="team-width" type="number" min="260" max="520" step="10"></label><label>Width divided by height <input id="team-ratio" type="number" min="0.6" max="1.2" step="0.05"></label><label>Spacing (px) <input id="team-gap" type="number" min="12" max="100" step="2"></label><label class="team-check"><input id="team-leadership-first" type="checkbox"> Put leadership first</label><label class="team-check"><input id="team-hover" type="checkbox"> Pause on hover</label><label class="team-check"><input id="team-visible" type="checkbox"> Show Team section</label></div></fieldset><p id="team-status" role="status" aria-live="polite"></p></section>`);

const teamList = document.getElementById('team-member-list');
const teamStatus = document.getElementById('team-status');
const teamAsset = (id) => teamState.media.find((item) => item.id === id);
const teamOptions = () => teamState.media.map((item) => `<option value="${teamEscape(item.id)}">${teamEscape(item.originalName)}${item.placeholder ? ' (placeholder)' : item.approved ? '' : ' (provisional)'}</option>`).join('');
function makeProfessionalLink(link) {
  const row = document.createElement('div'); row.className = 'team-link-row';
  row.innerHTML = `<label>Link label <input class="team-link-label" maxlength="80" value="${teamEscape(link.label)}"></label><label>HTTPS URL <input class="team-link-url" type="url" maxlength="300" value="${teamEscape(link.url)}"></label><label class="team-check"><input class="team-link-approved" type="checkbox" ${link.approved ? 'checked' : ''}> Approved link</label><button type="button" data-action="link-remove">Remove</button>`;
  return row;
}
function makeTeamMember(member) {
  const row = document.createElement('article'); row.className = 'team-editor-member'; row.dataset.id = member.id;
  row.innerHTML = `<div class="team-editor-head"><h3>${teamEscape(member.name)}</h3><div class="team-actions"><button type="button" data-action="member-up">Up</button><button type="button" data-action="member-down">Down</button><button type="button" data-action="member-remove">Remove</button></div></div><div class="team-member-grid"><div><img class="team-portrait-preview" alt=""><label>Portrait <select class="team-portrait-media">${teamOptions()}</select></label><label>Alternative text <input class="team-portrait-alt" maxlength="300"></label><div class="team-focal-grid"><label>Focal X <input class="team-focal-x" type="number" min="0" max="100" value="${member.focalX}"></label><label>Focal Y <input class="team-focal-y" type="number" min="0" max="100" value="${member.focalY}"></label></div></div><div class="team-member-fields"><label>Full name <input class="team-name" maxlength="120" value="${teamEscape(member.name)}"></label><label>Role or position <input class="team-role" maxlength="120" value="${teamEscape(member.role)}"></label><label>Department (optional) <input class="team-department" maxlength="120" value="${teamEscape(member.department || '')}"></label><label>Biography (optional) <textarea class="team-biography" rows="3" maxlength="2000">${teamEscape(member.biography || '')}</textarea></label><div class="team-flags"><label class="team-check"><input class="team-leadership" type="checkbox" ${member.leadership ? 'checked' : ''}> Leadership</label><label class="team-check"><input class="team-member-visible" type="checkbox" ${member.visible ? 'checked' : ''}> Visible</label><label class="team-check"><input class="team-approved" type="checkbox" ${member.approved ? 'checked' : ''}> Profile approved</label><label class="team-check"><input class="team-placeholder" type="checkbox" ${member.placeholder ? 'checked' : ''}> Placeholder identity</label></div></div></div><div class="team-upload"><label>Import replacement portrait <input class="team-upload-file" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Alternative text <input class="team-upload-alt" maxlength="300"></label><button type="button" data-action="portrait-upload">Import portrait</button></div><div class="team-subhead"><h4>Professional links</h4><button type="button" data-action="link-add">Add link</button></div><div class="team-link-list"></div>`;
  const select = row.querySelector('.team-portrait-media'); const alt = row.querySelector('.team-portrait-alt'); const image = row.querySelector('.team-portrait-preview');
  const selectMedia = (id) => {
    const media = teamAsset(id); select.value = id; alt.dataset.mediaId = id;
    const shared = [...teamList.querySelectorAll('.team-portrait-alt')].find((item) => item !== alt && item.dataset.mediaId === id);
    alt.value = shared?.value || media?.alt || '';
    image.src = media?.thumbnail || media?.path || ''; image.hidden = !media;
  };
  selectMedia(member.portraitMediaId);
  select.addEventListener('change', () => selectMedia(select.value));
  member.professionalLinks.forEach((link) => row.querySelector('.team-link-list').append(makeProfessionalLink(link)));
  return row;
}
teamList.addEventListener('input', (event) => {
  if (!event.target.classList.contains('team-portrait-alt')) return;
  for (const other of teamList.querySelectorAll('.team-portrait-alt')) if (other !== event.target && other.dataset.mediaId === event.target.dataset.mediaId) other.value = event.target.value;
});
function renderTeam() {
  teamList.replaceChildren();
  [...teamState.teamMembers].sort((a, b) => a.order - b.order).forEach((member) => teamList.append(makeTeamMember(member)));
  const config = teamState.teamCarousel;
  for (const [field, value] of Object.entries({ speed: config.speed, direction: config.direction, width: config.portraitWidth, ratio: config.aspectRatio, gap: config.gap, 'leadership-first': config.leadershipFirst, hover: config.pauseOnHover, visible: config.visible })) {
    const control = document.getElementById(`team-${field}`); if (control.type === 'checkbox') control.checked = value; else control.value = value;
  }
}
async function loadTeam() { teamState = await teamApi('/api/site'); renderTeam(); }
function collectTeam() {
  const mediaAlt = {};
  const teamMembers = [...teamList.querySelectorAll('.team-editor-member')].map((row, order) => {
    const portraitMediaId = row.querySelector('.team-portrait-media').value;
    const alt = row.querySelector('.team-portrait-alt').value.trim();
    if (mediaAlt[portraitMediaId] && mediaAlt[portraitMediaId] !== alt) throw new Error(`Shared media ${portraitMediaId} needs matching alternative text.`);
    mediaAlt[portraitMediaId] = alt;
    const professionalLinks = [...row.querySelectorAll('.team-link-row')].map((link) => ({ label: link.querySelector('.team-link-label').value.trim(), url: link.querySelector('.team-link-url').value.trim(), approved: link.querySelector('.team-link-approved').checked }));
    return { id: row.dataset.id, name: row.querySelector('.team-name').value.trim(), role: row.querySelector('.team-role').value.trim(), department: row.querySelector('.team-department').value.trim() || null, biography: row.querySelector('.team-biography').value.trim() || null, portraitMediaId, focalX: Number(row.querySelector('.team-focal-x').value), focalY: Number(row.querySelector('.team-focal-y').value), professionalLinks, leadership: row.querySelector('.team-leadership').checked, order, visible: row.querySelector('.team-member-visible').checked, approved: row.querySelector('.team-approved').checked, placeholder: row.querySelector('.team-placeholder').checked };
  });
  const teamCarousel = { speed: Number(document.getElementById('team-speed').value), direction: document.getElementById('team-direction').value, portraitWidth: Number(document.getElementById('team-width').value), aspectRatio: Number(document.getElementById('team-ratio').value), gap: Number(document.getElementById('team-gap').value), leadershipFirst: document.getElementById('team-leadership-first').checked, pauseOnHover: document.getElementById('team-hover').checked, visible: document.getElementById('team-visible').checked };
  return { teamMembers, teamCarousel, mediaAlt };
}
async function saveTeam({ quiet = false } = {}) {
  if (!quiet) teamStatus.textContent = 'Saving...';
  await teamApi('/api/team', { method: 'PUT', body: JSON.stringify(collectTeam()) });
  await loadTeam(); await window.studioReload?.();
  document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now() + '#team';
  if (!quiet) teamStatus.textContent = 'Team saved. Website preview rebuilt.';
}
document.getElementById('save-team').addEventListener('click', () => saveTeam().catch((error) => { teamStatus.textContent = error.message; }));
document.getElementById('add-team-member').addEventListener('click', () => {
  if (teamList.children.length >= 100) { teamStatus.textContent = 'Maximum 100 team members.'; return; }
  const id = `team-${crypto.randomUUID()}`;
  const placeholderPortrait = teamState.media.find((item) => item.id.startsWith('team-placeholder-'));
  if (!placeholderPortrait) { teamStatus.textContent = 'Import a team placeholder portrait before adding a member.'; return; }
  teamList.append(makeTeamMember({ id, name: 'Team member pending', role: 'Position pending', department: null, biography: null, portraitMediaId: placeholderPortrait.id, focalX: 50, focalY: 50, professionalLinks: [], leadership: false, order: teamList.children.length, visible: false, approved: false, placeholder: true }));
  teamList.lastElementChild.scrollIntoView({ block: 'center', behavior: 'smooth' });
});
teamList.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]'); if (!button) return;
  const row = button.closest('.team-editor-member'); const action = button.dataset.action;
  if (action === 'member-up' && row.previousElementSibling) teamList.insertBefore(row, row.previousElementSibling);
  if (action === 'member-down' && row.nextElementSibling) teamList.insertBefore(row.nextElementSibling, row);
  if (action === 'member-remove' && confirm('Remove this team member? Their portrait remains in the media library.')) row.remove();
  if (action === 'link-add') {
    if (row.querySelectorAll('.team-link-row').length >= 5) { teamStatus.textContent = 'Maximum five professional links.'; return; }
    row.querySelector('.team-link-list').append(makeProfessionalLink({ label: '', url: '', approved: false }));
  }
  if (action === 'link-remove') button.closest('.team-link-row').remove();
  if (action === 'portrait-upload') {
    const file = row.querySelector('.team-upload-file').files[0]; const alt = row.querySelector('.team-upload-alt').value.trim();
    if (!file || file.size > 8 * 1024 * 1024 || !alt) { teamStatus.textContent = 'Choose an image under 8 MB and provide alternative text.'; return; }
    const memberId = row.dataset.id; teamStatus.textContent = 'Saving member, then importing portrait...';
    try {
      await saveTeam({ quiet: true });
      const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
      await teamApi('/api/media', { method: 'POST', body: JSON.stringify({ name: file.name, alt, base64, kind: 'team-portrait', memberId }) });
      await loadTeam(); await window.studioReload?.(); document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now() + '#team';
      teamStatus.textContent = 'Portrait imported and assigned to the team member.';
    } catch (error) { teamStatus.textContent = error.message; }
  }
});
(async () => { try { teamSession = (await teamApi('/api/session')).token; await loadTeam(); } catch (error) { teamStatus.textContent = error.message; } })();
