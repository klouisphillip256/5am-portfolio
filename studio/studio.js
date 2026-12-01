let token = '';
let site;
const status = document.querySelector('#status');
document.querySelector('aside nav a[href="#hero"]').insertAdjacentHTML('afterend', '<a href="#about">About us</a>');
document.querySelector('#hero').insertAdjacentHTML('afterend', `<section id="about"><div class="section-heading"><div><small>CONTENT & PHOTOGRAPHY</small><h2>About us</h2></div><button id="save-about" type="button">Save About</button></div><p>Edit the company introduction and arrange photographs. Our Purpose is official protected wording.</p><div class="about-text-fields"><label>Section heading <input id="about-heading" maxlength="120"></label><label>Company overview <textarea id="about-overview" rows="5" maxlength="2000"></textarea></label><label>Our Purpose (official, read-only) <textarea id="about-purpose" rows="3" maxlength="500" readonly></textarea></label></div><h3>Photographs</h3><div id="about-slides"></div><button id="add-about-slide" type="button">Add photograph</button><div class="controls"><label>Slide duration (seconds) <input id="about-duration" type="number" min="2" max="20" step="0.5"></label><label>Fade duration (seconds) <input id="about-transition" type="number" min="0.2" max="3" step="0.1"></label></div><p id="about-status" role="status" aria-live="polite"></p></section>`);
const api = async (path, options = {}) => {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', 'X-Studio-Token': token, ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
};
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const roles = [['behind-the-scenes', 'Behind the scenes'], ['founder', 'Founder'], ['leadership', 'Leadership'], ['team', 'Team']];
function addAboutRow(slide) {
  const media = site.media.find((m) => m.id === slide.mediaId);
  const choices = site.media.map((m) => `<option value="${escape(m.id)}">${escape(m.originalName)}${m.placeholder ? ' (placeholder)' : ''}</option>`).join('');
  const row = document.createElement('article');
  row.className = 'about-editor-slide'; row.dataset.id = slide.id;
  row.innerHTML = `<div class="about-editor-photo"><img src="${escape(media.thumbnail || media.path)}" alt=""><div><button type="button" class="move-up" aria-label="Move photograph up">Up</button><button type="button" class="move-down" aria-label="Move photograph down">Down</button><button type="button" class="remove-slide" aria-label="Remove photograph">Remove</button></div></div><div class="about-editor-fields"><label>Photograph <select class="about-media">${choices}</select></label><label>Photo assignment <select class="about-role">${roles.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select></label><label>Alternative text <input class="about-alt" maxlength="300" value="${escape(media.alt)}"></label><label>Focal X <input class="about-x" type="number" min="0" max="100" value="${slide.focalX}"></label><label>Focal Y <input class="about-y" type="number" min="0" max="100" value="${slide.focalY}"></label></div>`;
  row.querySelector('.about-media').value = slide.mediaId;
  row.querySelector('.about-role').value = slide.role;
  row.querySelector('.about-media').addEventListener('change', () => {
    const next = site.media.find((m) => m.id === row.querySelector('.about-media').value);
    row.querySelector('img').src = next.thumbnail || next.path;
    row.querySelector('.about-alt').value = next.alt;
  });
  row.querySelector('.move-up').addEventListener('click', () => { if (row.previousElementSibling) row.parentElement.insertBefore(row, row.previousElementSibling); });
  row.querySelector('.move-down').addEventListener('click', () => { if (row.nextElementSibling) row.parentElement.insertBefore(row.nextElementSibling, row); });
  row.querySelector('.remove-slide').addEventListener('click', () => { if (row.parentElement.children.length > 1) row.remove(); else document.querySelector('#about-status').textContent = 'Keep at least one photograph.'; });
  document.querySelector('#about-slides').append(row);
}
function renderAbout() {
  document.querySelector('#about-heading').value = site.about.heading;
  document.querySelector('#about-overview').value = site.about.overview;
  document.querySelector('#about-purpose').value = site.about.purpose;
  document.querySelector('#about-duration').value = site.about.slideshowDuration;
  document.querySelector('#about-transition').value = site.about.transition;
  document.querySelector('#about-slides').replaceChildren();
  site.about.slides.forEach(addAboutRow);
}
async function load() {
  site = await api('/api/site');
  renderAbout();
  const choices = site.media.map((m) => `<option value="${escape(m.id)}">${escape(m.originalName)}${m.placeholder ? ' (provisional)' : ''}</option>`).join('');
  document.querySelector('#scenes').innerHTML = site.hero.scenes.map((scene, index) => {
    const current = site.media.find((m) => m.id === scene.mediaId);
    return `<article class="scene" data-index="${index}"><h3>${escape(scene.statement)}</h3><div class="scene-grid"><img src="${escape(current.thumbnail || current.path)}" alt=""><div class="scene-fields"><label>Photograph <select class="media-choice">${choices}</select></label><label>Focal point X <input class="focal-x" type="number" min="0" max="100" value="${scene.focalX}"></label><label>Focal point Y <input class="focal-y" type="number" min="0" max="100" value="${scene.focalY}"></label></div></div></article>`;
  }).join('');
  document.querySelectorAll('.scene').forEach((element) => { const scene = site.hero.scenes[Number(element.dataset.index)]; element.querySelector('select').value = scene.mediaId; element.querySelector('select').addEventListener('change', () => { const media = site.media.find((m) => m.id === element.querySelector('select').value); element.querySelector('img').src = media.thumbnail || media.path; }); });
  document.querySelector('#distance').value = site.hero.scrollDistance;
  document.querySelector('#transition').value = site.hero.transition;
  document.querySelector('#media-list').innerHTML = site.media.map((m) => `<div class="asset"><img src="${escape(m.thumbnail || m.path)}" alt="${escape(m.alt)}"><small>${escape(m.originalName)}</small>${m.placeholder ? '<small class="flag">Provisional</small>' : ''}</div>`).join('');
  const report = await api('/api/report');
  document.querySelector('#report-content').textContent = `Provisional assets: ${report.placeholders.length}\n${report.placeholders.map((m) => `${m.id}: ${m.usage.join(', ') || 'Unused'}`).join('\n')}\n\nUnused media: ${report.unused.join(', ') || 'None'}\nMissing media: ${report.missing.join(', ') || 'None'}`;
}
window.studioReload = load;
document.querySelector('#add-about-slide').addEventListener('click', () => {
  if (document.querySelector('#about-slides').children.length >= 12) { document.querySelector('#about-status').textContent = 'Maximum 12 photographs.'; return; }
  addAboutRow({ id: `about-slide-${crypto.randomUUID()}`, mediaId: site.media[0].id, role: 'behind-the-scenes', focalX: 50, focalY: 50 });
});
document.querySelector('#save-about').addEventListener('click', async () => {
  const message = document.querySelector('#about-status'); message.textContent = 'Saving…';
  try {
    const mediaAlt = {};
    const slides = [...document.querySelectorAll('.about-editor-slide')].map((row) => {
      const mediaId = row.querySelector('.about-media').value;
      const alt = row.querySelector('.about-alt').value.trim();
      if (mediaAlt[mediaId] && mediaAlt[mediaId] !== alt) throw new Error('Shared images need the same alternative text in each slide.');
      mediaAlt[mediaId] = alt;
      return { id: row.dataset.id, mediaId, role: row.querySelector('.about-role').value, focalX: Number(row.querySelector('.about-x').value), focalY: Number(row.querySelector('.about-y').value) };
    });
    await api('/api/about', { method: 'PUT', body: JSON.stringify({ heading: document.querySelector('#about-heading').value.trim(), overview: document.querySelector('#about-overview').value.trim(), slideshowDuration: Number(document.querySelector('#about-duration').value), transition: Number(document.querySelector('#about-transition').value), slides, mediaAlt }) });
    await load(); document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now();
    message.textContent = 'About saved to content/site.json. Preview refreshed.';
  } catch (error) { message.textContent = error.message; }
});
document.querySelector('#save').addEventListener('click', async () => {
  status.textContent = 'Saving…';
  try {
    const payload = { scrollDistance: Number(document.querySelector('#distance').value), transition: Number(document.querySelector('#transition').value), scenes: [...document.querySelectorAll('.scene')].map((row) => ({ mediaId: row.querySelector('select').value, focalX: Number(row.querySelector('.focal-x').value), focalY: Number(row.querySelector('.focal-y').value) })) };
    await api('/api/hero', { method: 'PUT', body: JSON.stringify(payload) });
    status.textContent = 'Saved to content/site.json. Preview refreshed.';
    document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now();
    await load();
  } catch (error) { status.textContent = error.message; }
});
document.querySelector('#upload').addEventListener('submit', async (event) => {
  event.preventDefault(); const form = event.target; const file = form.elements.namedItem('file').files[0];
  status.textContent = 'Importing and optimising…';
  try {
    if (!file || file.size > 8 * 1024 * 1024) throw new Error('Choose an image of 8 MB or less');
    const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
    await api('/api/media', { method: 'POST', body: JSON.stringify({ name: file.name, alt: form.elements.namedItem('alt').value, base64 }) });
    form.reset(); await load(); status.textContent = 'Image imported. Assign it to a hero scene and save.';
  } catch (error) { status.textContent = error.message; }
});
document.querySelector('#refresh').addEventListener('click', () => { document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now(); });
const dropZone = document.querySelector('#upload label');
dropZone.firstChild.textContent = 'Drop an image or choose a file ';
dropZone.addEventListener('dragover', (event) => { event.preventDefault(); dropZone.classList.add('dragging'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragging'));
dropZone.addEventListener('drop', (event) => {
  event.preventDefault(); dropZone.classList.remove('dragging');
  if (event.dataTransfer.files.length) document.querySelector('#upload input[type=file]').files = event.dataTransfer.files;
});
(async () => { try { token = (await api('/api/session')).token; await load(); } catch (error) { status.textContent = error.message; } })();
