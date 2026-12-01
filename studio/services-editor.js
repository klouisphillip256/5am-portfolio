let serviceSession = '';
let serviceState;
const serviceEscape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const serviceApi = async (path, options = {}) => {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', 'X-Studio-Token': serviceSession, ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
};

document.querySelector('aside nav a[href="#clients"]').insertAdjacentHTML('afterend', '<a href="#services">Capabilities</a>');
document.querySelector('#clients').insertAdjacentHTML('afterend', `<section id="services"><div class="section-heading"><div><small>CONTENT, MEDIA & SEO</small><h2>Capabilities</h2></div><button id="save-services" type="button">Save services</button></div><p>The five business areas are official. Their introductory descriptions are provisional editorial copy until approved.</p><div id="service-list"></div><button id="add-service" type="button">Add service</button><fieldset class="service-settings"><legend>Homepage interaction and SEO</legend><div class="service-settings-grid"><label>Reveal transition (seconds) <input id="capability-transition" type="number" min="0.1" max="0.8" step="0.05"></label><label>Production site URL (optional) <input id="production-url" type="url" placeholder="https://your-domain.example"></label></div><p>Canonical URLs and the sitemap are generated only when a verified production URL is supplied. Draft pages remain noindex.</p></fieldset><p id="service-status" role="status" aria-live="polite"></p></section>`);

const serviceList = document.getElementById('service-list');
const serviceStatus = document.getElementById('service-status');
const serviceAsset = (id) => serviceState.media.find((item) => item.id === id);
const serviceOptions = (none = false) => `${none ? '<option value="">No image</option>' : ''}${serviceState.media.map((item) => `<option value="${serviceEscape(item.id)}">${serviceEscape(item.originalName)}${item.placeholder ? ' (placeholder)' : ''}</option>`).join('')}`;

function bindMedia(row, selectClass, altClass, imageClass, id) {
  const select = row.querySelector(selectClass);
  const alt = row.querySelector(altClass);
  const image = imageClass ? row.querySelector(imageClass) : null;
  const update = (selectedId) => {
    const existing = [...serviceList.querySelectorAll('.service-alt')].find((item) => item !== alt && item.dataset.mediaId === selectedId);
    select.value = selectedId || '';
    alt.dataset.mediaId = selectedId || '';
    alt.value = selectedId ? (existing?.value || serviceAsset(selectedId)?.alt || '') : '';
    alt.disabled = !selectedId;
    if (image) { image.src = selectedId ? (serviceAsset(selectedId)?.thumbnail || serviceAsset(selectedId)?.path || '') : ''; image.hidden = !selectedId; }
  };
  update(id);
  select.addEventListener('change', () => update(select.value));
}
serviceList.addEventListener('input', (event) => {
  if (!event.target.classList.contains('service-alt') || !event.target.dataset.mediaId) return;
  for (const other of serviceList.querySelectorAll('.service-alt')) if (other !== event.target && other.dataset.mediaId === event.target.dataset.mediaId) other.value = event.target.value;
});

function makeGalleryImage(id) {
  const row = document.createElement('div'); row.className = 'service-gallery-item';
  row.innerHTML = `<img class="service-gallery-preview" alt=""><div><label>Supporting photograph <select class="service-gallery-media">${serviceOptions()}</select></label><label>Alternative text <input class="service-alt service-gallery-alt" maxlength="300"></label><div class="service-actions"><button type="button" data-action="gallery-up">Up</button><button type="button" data-action="gallery-down">Down</button><button type="button" data-action="gallery-remove">Remove</button></div></div>`;
  bindMedia(row, '.service-gallery-media', '.service-gallery-alt', '.service-gallery-preview', id);
  return row;
}
function makeSection(section) {
  const row = document.createElement('div'); row.className = 'service-content-item'; row.dataset.id = section.id;
  row.innerHTML = `<div class="service-actions"><button type="button" data-action="section-up">Up</button><button type="button" data-action="section-down">Down</button><button type="button" data-action="section-remove">Remove</button></div><label>Section heading <input class="service-section-heading" maxlength="120" value="${serviceEscape(section.heading)}"></label><label>Section body <textarea class="service-section-body" rows="3" maxlength="2000">${serviceEscape(section.body)}</textarea></label><label>Optional photograph <select class="service-section-media">${serviceOptions(true)}</select></label><label>Alternative text <input class="service-alt service-section-alt" maxlength="300"></label>`;
  bindMedia(row, '.service-section-media', '.service-section-alt', null, section.mediaId);
  return row;
}
function makeService(service) {
  const row = document.createElement('article'); row.className = 'service-editor-card'; row.dataset.id = service.id;
  row.innerHTML = `<div class="service-editor-head"><h3>${serviceEscape(service.title)}</h3><div class="service-actions"><button type="button" data-action="service-up">Up</button><button type="button" data-action="service-down">Down</button><button type="button" data-action="service-preview">Preview page</button><button type="button" data-action="service-remove">Remove</button></div></div><div class="service-editor-grid"><label>Service title <input class="service-title" maxlength="120" value="${serviceEscape(service.title)}"></label><label>URL slug <input class="service-slug" maxlength="100" value="${serviceEscape(service.slug)}"></label><label class="service-span">Short description <textarea class="service-short" rows="3" maxlength="350">${serviceEscape(service.shortDescription)}</textarea></label><label class="service-span">Detailed description (optional) <textarea class="service-detail-text" rows="4" maxlength="4000">${serviceEscape(service.detailedDescription || '')}</textarea></label><label class="service-check"><input class="service-visible" type="checkbox" ${service.visible ? 'checked' : ''}> Page and homepage visible</label><label class="service-check"><input class="service-approved" type="checkbox" ${service.approved ? 'checked' : ''}> Content approved for indexing</label></div><div class="service-media-grid"><div><img class="service-home-preview" alt=""><label>Homepage photograph <select class="service-home-media">${serviceOptions()}</select></label><label>Alternative text <input class="service-alt service-home-alt" maxlength="300"></label></div><div><img class="service-hero-preview" alt=""><label>Service page hero <select class="service-hero-media">${serviceOptions()}</select></label><label>Alternative text <input class="service-alt service-hero-alt" maxlength="300"></label></div></div><div class="service-editor-grid"><label>Image focal X <input class="service-focal-x" type="number" min="0" max="100" value="${service.motion.focalX}"></label><label>Image focal Y <input class="service-focal-y" type="number" min="0" max="100" value="${service.motion.focalY}"></label></div><div class="service-subhead"><h4>Supporting photographs</h4><button type="button" data-action="gallery-add">Assign existing media</button></div><div class="service-gallery-list"></div><div class="service-upload"><label>Import service photograph <input class="service-upload-file" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Alternative text <input class="service-upload-alt" maxlength="300"></label><button type="button" data-action="service-upload">Import photograph</button></div><div class="service-subhead"><h4>Optional content sections</h4><button type="button" data-action="section-add">Add section</button></div><div class="service-section-list"></div><p class="service-reserved">Related projects will be linked in Phase 06. Existing associations are preserved.</p><fieldset class="service-seo"><legend>Page SEO</legend><label>SEO title <input class="service-seo-title" maxlength="100" value="${serviceEscape(service.seo.title)}"></label><label>Meta description <textarea class="service-seo-description" rows="2" maxlength="300">${serviceEscape(service.seo.description)}</textarea></label><label>Social sharing image <select class="service-social-media">${serviceOptions(true)}</select></label><label>Alternative text <input class="service-alt service-social-alt" maxlength="300"></label></fieldset>`;
  bindMedia(row, '.service-home-media', '.service-home-alt', '.service-home-preview', service.homepageMediaId);
  bindMedia(row, '.service-hero-media', '.service-hero-alt', '.service-hero-preview', service.heroMediaId);
  bindMedia(row, '.service-social-media', '.service-social-alt', null, service.seo.socialMediaId);
  service.galleryMediaIds.forEach((id) => row.querySelector('.service-gallery-list').append(makeGalleryImage(id)));
  service.sections.forEach((section) => row.querySelector('.service-section-list').append(makeSection(section)));
  return row;
}
function renderServices() {
  serviceList.replaceChildren();
  [...serviceState.services].sort((a, b) => a.order - b.order).forEach((service) => serviceList.append(makeService(service)));
  document.getElementById('capability-transition').value = serviceState.capabilities.transition;
  document.getElementById('production-url').value = serviceState.seo.siteUrl || '';
}
async function loadServices() { serviceState = await serviceApi('/api/site'); renderServices(); }
function collectServices() {
  const mediaAlt = {};
  for (const input of serviceList.querySelectorAll('.service-alt')) {
    const id = input.dataset.mediaId;
    if (!id) continue;
    const alt = input.value.trim();
    if (mediaAlt[id] && mediaAlt[id] !== alt) throw new Error(`Shared media ${id} needs matching alternative text everywhere.`);
    mediaAlt[id] = alt;
  }
  const services = [...serviceList.querySelectorAll('.service-editor-card')].map((row, order) => {
    const original = serviceState.services.find((item) => item.id === row.dataset.id);
    return { id: row.dataset.id, slug: row.querySelector('.service-slug').value.trim(), title: row.querySelector('.service-title').value.trim(), shortDescription: row.querySelector('.service-short').value.trim(), detailedDescription: row.querySelector('.service-detail-text').value.trim() || null, heroMediaId: row.querySelector('.service-hero-media').value, homepageMediaId: row.querySelector('.service-home-media').value, galleryMediaIds: [...row.querySelectorAll('.service-gallery-item .service-gallery-media')].map((select) => select.value), sections: [...row.querySelectorAll('.service-content-item')].map((section) => ({ id: section.dataset.id, heading: section.querySelector('.service-section-heading').value.trim(), body: section.querySelector('.service-section-body').value.trim(), mediaId: section.querySelector('.service-section-media').value || null })), relatedProjectIds: original?.relatedProjectIds || [], order, visible: row.querySelector('.service-visible').checked, approved: row.querySelector('.service-approved').checked, motion: { focalX: Number(row.querySelector('.service-focal-x').value), focalY: Number(row.querySelector('.service-focal-y').value) }, seo: { title: row.querySelector('.service-seo-title').value.trim(), description: row.querySelector('.service-seo-description').value.trim(), socialMediaId: row.querySelector('.service-social-media').value || null } };
  });
  return { services, capabilities: { transition: Number(document.getElementById('capability-transition').value) }, siteUrl: document.getElementById('production-url').value.trim() || null, mediaAlt };
}
async function saveServices({ quiet = false } = {}) {
  if (!quiet) serviceStatus.textContent = 'Saving…';
  await serviceApi('/api/services', { method: 'PUT', body: JSON.stringify(collectServices()) });
  await loadServices();
  await window.studioReload?.();
  document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now();
  if (!quiet) serviceStatus.textContent = 'Services saved. Website preview rebuilt.';
}
document.getElementById('save-services').addEventListener('click', () => saveServices().catch((error) => { serviceStatus.textContent = error.message; }));
document.getElementById('add-service').addEventListener('click', () => {
  if (serviceList.children.length >= 50) { serviceStatus.textContent = 'Maximum 50 services.'; return; }
  const id = `service-${crypto.randomUUID()}`;
  serviceList.append(makeService({ id, slug: id, title: 'New service', shortDescription: 'Description pending approval.', detailedDescription: null, heroMediaId: serviceState.media[0].id, homepageMediaId: serviceState.media[0].id, galleryMediaIds: [], sections: [], relatedProjectIds: [], visible: false, approved: false, motion: { focalX: 50, focalY: 50 }, seo: { title: `New service ${id.slice(-8)} | 5AM Media Group`, description: 'Description pending approval.', socialMediaId: null } }));
  serviceList.lastElementChild.scrollIntoView({ block: 'center', behavior: 'smooth' });
});
serviceList.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]'); if (!button) return;
  const row = button.closest('.service-editor-card'); const action = button.dataset.action;
  if (action === 'service-up' && row.previousElementSibling) serviceList.insertBefore(row, row.previousElementSibling);
  if (action === 'service-down' && row.nextElementSibling) serviceList.insertBefore(row.nextElementSibling, row);
  if (action === 'service-remove') {
    const current = serviceState.services.find((item) => item.id === row.dataset.id);
    if (current?.relatedProjectIds.length) { serviceStatus.textContent = 'This service has related projects and cannot be removed.'; return; }
    if (confirm('Remove this service record? Its media will remain in the library.')) row.remove();
  }
  if (action === 'service-preview') {
    const saved = serviceState.services.find((item) => item.id === row.dataset.id);
    if (!saved?.visible) { serviceStatus.textContent = 'Save this service as visible before previewing its page.'; return; }
    document.querySelector('.preview iframe').src = `/services/${saved.slug}/?updated=${Date.now()}`;
    serviceStatus.textContent = `Previewing ${saved.title}.`;
  }
  if (action === 'gallery-add') {
    const used = new Set([...row.querySelectorAll('.service-gallery-media')].map((select) => select.value));
    const available = serviceState.media.find((item) => !used.has(item.id));
    if (!available) { serviceStatus.textContent = 'No unused media remains to assign.'; return; }
    row.querySelector('.service-gallery-list').append(makeGalleryImage(available.id));
  }
  const galleryItem = button.closest('.service-gallery-item');
  if (action === 'gallery-up' && galleryItem.previousElementSibling) galleryItem.parentElement.insertBefore(galleryItem, galleryItem.previousElementSibling);
  if (action === 'gallery-down' && galleryItem.nextElementSibling) galleryItem.parentElement.insertBefore(galleryItem.nextElementSibling, galleryItem);
  if (action === 'gallery-remove') galleryItem.remove();
  if (action === 'section-add') row.querySelector('.service-section-list').append(makeSection({ id: `service-section-${crypto.randomUUID()}`, heading: '', body: '', mediaId: null }));
  const section = button.closest('.service-content-item');
  if (action === 'section-up' && section.previousElementSibling) section.parentElement.insertBefore(section, section.previousElementSibling);
  if (action === 'section-down' && section.nextElementSibling) section.parentElement.insertBefore(section.nextElementSibling, section);
  if (action === 'section-remove') section.remove();
  if (action === 'service-upload') {
    const file = row.querySelector('.service-upload-file').files[0];
    const alt = row.querySelector('.service-upload-alt').value.trim();
    if (!file || file.size > 8 * 1024 * 1024 || !alt) { serviceStatus.textContent = 'Choose an image under 8 MB and provide alternative text.'; return; }
    const serviceId = row.dataset.id; serviceStatus.textContent = 'Saving service, then importing image…';
    try {
      await saveServices({ quiet: true });
      const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
      await serviceApi('/api/media', { method: 'POST', body: JSON.stringify({ name: file.name, alt, base64, kind: 'service-photo', serviceId }) });
      await loadServices(); await window.studioReload?.();
      document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now();
      serviceStatus.textContent = 'Photograph imported and added to the service gallery.';
    } catch (error) { serviceStatus.textContent = error.message; }
  }
});
(async () => { try { serviceSession = (await serviceApi('/api/session')).token; await loadServices(); } catch (error) { serviceStatus.textContent = error.message; } })();
