let projectSession = '';
let projectState;
const projectEscape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const projectApi = async (path, options = {}) => {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', 'X-Studio-Token': projectSession, ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
};

document.querySelector('aside nav a[href="#services"]').insertAdjacentHTML('afterend', '<a href="#projects">Projects</a>');
document.querySelector('#services').insertAdjacentHTML('afterend', `<section id="projects"><div class="section-heading"><div><small>PORTFOLIO, CONTENT & SEO</small><h2>Selected Projects</h2></div><button id="save-projects" type="button">Save projects</button></div><p>Project names, descriptions and photographs remain provisional until reviewed. Hidden projects have no public page.</p><div id="project-list"></div><button id="add-project" type="button">Add project</button><fieldset class="project-settings"><legend>Scroll portfolio</legend><div class="project-settings-grid"><label class="project-check"><input id="portfolio-visible" type="checkbox"> Show Selected Projects</label><label>Foreground image scale <input id="portfolio-scale" type="number" min="1" max="2" step="0.05"></label><label>Base photo width (px) <input id="portfolio-width" type="number" min="400" max="1200" step="10"></label><label>Width divided by height <input id="portfolio-ratio" type="number" min="0.6" max="2" step="0.05"></label><label>Perspective (px) <input id="portfolio-perspective" type="number" min="500" max="1800" step="50"></label><label>Scroll distance (viewport %) <input id="portfolio-distance" type="number" min="120" max="600" step="10"></label><label>Depth spacing (px) <input id="portfolio-depth" type="number" min="100" max="600" step="10"></label><label>Transition range <input id="portfolio-range" type="number" min="0.15" max="0.7" step="0.05"></label><label class="project-check"><input id="portfolio-fade" type="checkbox"> Fade foreground photographs</label><label class="project-check"><input id="portfolio-caption" type="checkbox"> Transition captions</label></div></fieldset><p id="project-status" role="status" aria-live="polite"></p></section>`);

const projectList = document.getElementById('project-list');
const projectStatus = document.getElementById('project-status');
const projectMedia = (id) => projectState.media.find((item) => item.id === id);
const projectMediaOptions = (none = false) => `${none ? '<option value="">No image</option>' : ''}${projectState.media.map((item) => `<option value="${projectEscape(item.id)}">${projectEscape(item.originalName)}${item.placeholder ? ' (placeholder)' : item.approved ? '' : ' (provisional)'}</option>`).join('')}`;

function bindProjectMedia(row, selectClass, altClass, imageClass, id) {
  const select = row.querySelector(selectClass);
  const alt = row.querySelector(altClass);
  const image = imageClass ? row.querySelector(imageClass) : null;
  const update = (selectedId) => {
    select.value = selectedId || '';
    alt.dataset.mediaId = selectedId || '';
    const shared = [...projectList.querySelectorAll('.project-alt')].find((item) => item !== alt && item.dataset.mediaId === selectedId);
    alt.value = selectedId ? (shared?.value || projectMedia(selectedId)?.alt || '') : '';
    alt.disabled = !selectedId;
    if (image) { image.src = selectedId ? (projectMedia(selectedId)?.thumbnail || projectMedia(selectedId)?.path || '') : ''; image.hidden = !selectedId; }
  };
  update(id);
  select.addEventListener('change', () => update(select.value));
}
projectList.addEventListener('input', (event) => {
  if (!event.target.classList.contains('project-alt') || !event.target.dataset.mediaId) return;
  for (const other of projectList.querySelectorAll('.project-alt')) if (other !== event.target && other.dataset.mediaId === event.target.dataset.mediaId) other.value = event.target.value;
});

function makeProjectGallery(id) {
  const row = document.createElement('div'); row.className = 'project-gallery-item';
  row.innerHTML = `<img class="project-gallery-preview" alt=""><div><label>Photograph <select class="project-gallery-media">${projectMediaOptions()}</select></label><label>Alternative text <input class="project-alt project-gallery-alt" maxlength="300"></label><div class="project-actions"><button type="button" data-action="gallery-up">Up</button><button type="button" data-action="gallery-down">Down</button><button type="button" data-action="gallery-remove">Remove</button></div></div>`;
  bindProjectMedia(row, '.project-gallery-media', '.project-gallery-alt', '.project-gallery-preview', id);
  return row;
}
function makeProject(project) {
  const row = document.createElement('article'); row.className = 'project-editor-card'; row.dataset.id = project.id;
  const clientOptions = projectState.clients.map((client) => `<option value="${projectEscape(client.id)}">${projectEscape(client.name)}${client.visible ? '' : ' (hidden)'}</option>`).join('');
  const serviceChoices = projectState.services.map((service) => `<label class="project-check"><input class="project-service" type="checkbox" value="${projectEscape(service.id)}" ${project.serviceIds.includes(service.id) ? 'checked' : ''}> ${projectEscape(service.title)}</label>`).join('');
  row.innerHTML = `<div class="project-editor-head"><h3>${projectEscape(project.title)}</h3><div class="project-actions"><button type="button" data-action="project-up">Up</button><button type="button" data-action="project-down">Down</button><button type="button" data-action="project-preview">Preview page</button><button type="button" data-action="project-remove">Remove</button></div></div><div class="project-editor-grid"><label>Project title <input class="project-title" maxlength="120" value="${projectEscape(project.title)}"></label><label>URL slug <input class="project-slug" maxlength="100" value="${projectEscape(project.slug)}"></label><label>Client <select class="project-client">${clientOptions}</select></label><label>Category (optional) <input class="project-category" maxlength="120" value="${projectEscape(project.category || '')}"></label><label class="project-wide">Short description (optional) <textarea class="project-short" rows="2" maxlength="350">${projectEscape(project.shortDescription || '')}</textarea></label><label class="project-wide">Detailed description (optional) <textarea class="project-detail" rows="3" maxlength="4000">${projectEscape(project.detailedDescription || '')}</textarea></label><label>Completion date (optional) <input class="project-date" type="date" value="${projectEscape(project.completionDate || '')}"></label><label>Video URLs (optional, one HTTPS URL per line) <textarea class="project-videos" rows="2">${projectEscape(project.videoRefs.join('\n'))}</textarea></label><label class="project-check"><input class="project-featured" type="checkbox" ${project.featured ? 'checked' : ''}> Featured in scroll portfolio</label><label class="project-check"><input class="project-visible" type="checkbox" ${project.visible ? 'checked' : ''}> Public page visible</label><label class="project-check"><input class="project-approved" type="checkbox" ${project.approved ? 'checked' : ''}> Content approved for indexing</label></div><fieldset class="project-services"><legend>Associated services</legend><div class="project-service-choices">${serviceChoices}</div></fieldset><div class="project-media-grid"><div><img class="project-cover-preview" alt=""><label>Cover photograph <select class="project-cover-media">${projectMediaOptions()}</select></label><label>Alternative text <input class="project-alt project-cover-alt" maxlength="300"></label></div><div><label>Cover focal X <input class="project-focal-x" type="number" min="0" max="100" value="${project.motion.focalX}"></label><label>Cover focal Y <input class="project-focal-y" type="number" min="0" max="100" value="${project.motion.focalY}"></label><p class="project-note">A placeholder or provisional photograph is labelled on the public page.</p></div></div><div class="project-subhead"><h4>Supporting photographs</h4><button type="button" data-action="gallery-add">Assign existing media</button></div><div class="project-gallery-list"></div><div class="project-upload"><label>Import project photograph <input class="project-upload-file" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Alternative text <input class="project-upload-alt" maxlength="300"></label><button type="button" data-action="project-upload">Import photograph</button></div><fieldset class="project-seo"><legend>Project SEO</legend><label>SEO title <input class="project-seo-title" maxlength="100" value="${projectEscape(project.seo.title)}"></label><label>Meta description <textarea class="project-seo-description" rows="2" maxlength="300">${projectEscape(project.seo.description)}</textarea></label><label>Social sharing image <select class="project-social-media">${projectMediaOptions(true)}</select></label><label>Alternative text <input class="project-alt project-social-alt" maxlength="300"></label></fieldset>`;
  row.querySelector('.project-client').value = project.clientId;
  bindProjectMedia(row, '.project-cover-media', '.project-cover-alt', '.project-cover-preview', project.coverMediaId);
  bindProjectMedia(row, '.project-social-media', '.project-social-alt', null, project.seo.socialMediaId);
  project.galleryMediaIds.forEach((id) => row.querySelector('.project-gallery-list').append(makeProjectGallery(id)));
  return row;
}
function renderProjects() {
  projectList.replaceChildren();
  [...projectState.projects].sort((a, b) => a.order - b.order).forEach((project) => projectList.append(makeProject(project)));
  const portfolio = projectState.portfolio;
  for (const [field, value] of Object.entries({ visible: portfolio.visible, scale: portfolio.foregroundScale, width: portfolio.photoWidth, ratio: portfolio.aspectRatio, perspective: portfolio.perspective, distance: portfolio.scrollDistance, depth: portfolio.depthSpacing, range: portfolio.transitionRange, fade: portfolio.fade, caption: portfolio.captionTransition })) {
    const control = document.getElementById(`portfolio-${field}`); if (control.type === 'checkbox') control.checked = value; else control.value = value;
  }
}
async function loadProjects() { projectState = await projectApi('/api/site'); renderProjects(); }
function collectProjects() {
  const mediaAlt = {};
  for (const input of projectList.querySelectorAll('.project-alt')) {
    const id = input.dataset.mediaId; if (!id) continue;
    const alt = input.value.trim();
    if (mediaAlt[id] && mediaAlt[id] !== alt) throw new Error(`Shared media ${id} needs matching alternative text everywhere.`);
    mediaAlt[id] = alt;
  }
  const projects = [...projectList.querySelectorAll('.project-editor-card')].map((row, order) => ({
    id: row.dataset.id, slug: row.querySelector('.project-slug').value.trim(), title: row.querySelector('.project-title').value.trim(), clientId: row.querySelector('.project-client').value, serviceIds: [...row.querySelectorAll('.project-service:checked')].map((input) => input.value), shortDescription: row.querySelector('.project-short').value.trim() || null, detailedDescription: row.querySelector('.project-detail').value.trim() || null, category: row.querySelector('.project-category').value.trim() || null, completionDate: row.querySelector('.project-date').value || null, coverMediaId: row.querySelector('.project-cover-media').value, galleryMediaIds: [...row.querySelectorAll('.project-gallery-media')].map((select) => select.value), videoRefs: row.querySelector('.project-videos').value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean), featured: row.querySelector('.project-featured').checked, order, visible: row.querySelector('.project-visible').checked, approved: row.querySelector('.project-approved').checked, motion: { focalX: Number(row.querySelector('.project-focal-x').value), focalY: Number(row.querySelector('.project-focal-y').value) }, seo: { title: row.querySelector('.project-seo-title').value.trim(), description: row.querySelector('.project-seo-description').value.trim(), socialMediaId: row.querySelector('.project-social-media').value || null }
  }));
  const portfolio = { visible: document.getElementById('portfolio-visible').checked, foregroundScale: Number(document.getElementById('portfolio-scale').value), photoWidth: Number(document.getElementById('portfolio-width').value), aspectRatio: Number(document.getElementById('portfolio-ratio').value), perspective: Number(document.getElementById('portfolio-perspective').value), scrollDistance: Number(document.getElementById('portfolio-distance').value), depthSpacing: Number(document.getElementById('portfolio-depth').value), transitionRange: Number(document.getElementById('portfolio-range').value), fade: document.getElementById('portfolio-fade').checked, captionTransition: document.getElementById('portfolio-caption').checked };
  return { projects, portfolio, mediaAlt };
}
async function saveProjects({ quiet = false } = {}) {
  if (!quiet) projectStatus.textContent = 'Saving...';
  await projectApi('/api/projects', { method: 'PUT', body: JSON.stringify(collectProjects()) });
  await loadProjects(); await window.studioReload?.();
  document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now();
  if (!quiet) projectStatus.textContent = 'Projects saved. Website preview rebuilt.';
}
document.getElementById('save-projects').addEventListener('click', () => saveProjects().catch((error) => { projectStatus.textContent = error.message; }));
document.getElementById('add-project').addEventListener('click', () => {
  if (!projectState.clients.length || !projectState.media.length) { projectStatus.textContent = 'Create a client and import media first.'; return; }
  const id = `project-${crypto.randomUUID()}`;
  const project = { id, slug: id, title: 'New project', clientId: projectState.clients[0].id, serviceIds: [], shortDescription: null, detailedDescription: null, category: null, completionDate: null, coverMediaId: projectState.media[0].id, galleryMediaIds: [], videoRefs: [], featured: false, order: projectList.children.length, visible: false, approved: false, motion: { focalX: 50, focalY: 50 }, seo: { title: `New project ${id.slice(-8)} | 5AM Media Group`, description: 'Project details pending review.', socialMediaId: null } };
  projectList.append(makeProject(project)); projectList.lastElementChild.scrollIntoView({ block: 'center', behavior: 'smooth' });
});
projectList.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]'); if (!button) return;
  const row = button.closest('.project-editor-card'); const action = button.dataset.action;
  if (action === 'project-up' && row.previousElementSibling) projectList.insertBefore(row, row.previousElementSibling);
  if (action === 'project-down' && row.nextElementSibling) projectList.insertBefore(row.nextElementSibling, row);
  if (action === 'project-remove' && confirm('Remove this project record? Its media will remain in the library.')) row.remove();
  if (action === 'project-preview') {
    const saved = projectState.projects.find((item) => item.id === row.dataset.id);
    if (!saved?.visible || !projectState.clients.find((client) => client.id === saved.clientId)?.visible) { projectStatus.textContent = 'Save this project with a visible client before previewing its page.'; return; }
    document.querySelector('.preview iframe').src = `/work/${saved.slug}/?updated=${Date.now()}`;
    projectStatus.textContent = `Previewing ${saved.title}.`;
  }
  if (action === 'gallery-add') {
    if (row.querySelectorAll('.project-gallery-item').length >= 30) { projectStatus.textContent = 'Maximum 30 supporting photographs.'; return; }
    const used = new Set([...row.querySelectorAll('.project-gallery-media')].map((select) => select.value));
    const available = projectState.media.find((item) => !used.has(item.id));
    if (!available) { projectStatus.textContent = 'No unused media remains to assign.'; return; }
    row.querySelector('.project-gallery-list').append(makeProjectGallery(available.id));
  }
  const photo = button.closest('.project-gallery-item');
  if (action === 'gallery-up' && photo.previousElementSibling) photo.parentElement.insertBefore(photo, photo.previousElementSibling);
  if (action === 'gallery-down' && photo.nextElementSibling) photo.parentElement.insertBefore(photo.nextElementSibling, photo);
  if (action === 'gallery-remove') photo.remove();
  if (action === 'project-upload') {
    const file = row.querySelector('.project-upload-file').files[0]; const alt = row.querySelector('.project-upload-alt').value.trim();
    if (!file || file.size > 8 * 1024 * 1024 || !alt) { projectStatus.textContent = 'Choose an image under 8 MB and provide alternative text.'; return; }
    const projectId = row.dataset.id; projectStatus.textContent = 'Saving project, then importing image...';
    try {
      await saveProjects({ quiet: true });
      const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
      await projectApi('/api/media', { method: 'POST', body: JSON.stringify({ name: file.name, alt, base64, kind: 'project-photo', projectId }) });
      await loadProjects(); await window.studioReload?.(); document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now();
      projectStatus.textContent = 'Photograph imported and added to the project gallery.';
    } catch (error) { projectStatus.textContent = error.message; }
  }
});
(async () => { try { projectSession = (await projectApi('/api/session')).token; await loadProjects(); } catch (error) { projectStatus.textContent = error.message; } })();
