let clientSession = '';
let clientState;
const clientEscape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const clientApi = async (path, options = {}) => {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', 'X-Studio-Token': clientSession, ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
};

document.querySelector('aside nav a[href="#about"]').insertAdjacentHTML('afterend', '<a href="#clients">Clients</a>');
document.querySelector('#about').insertAdjacentHTML('afterend', `<section id="clients"><div class="section-heading"><div><small>CONTENT & PHOTOGRAPHY</small><h2>Clients</h2></div><button id="save-clients" type="button">Save clients</button></div><p>Names from the existing portfolio remain provisional until approved. Imported media is retained if a client record is removed.</p><div id="client-list"></div><button id="add-client" type="button">Add client</button><fieldset class="client-config"><legend>Gallery configuration</legend><div class="client-config-grid"><label>Rows <select id="gallery-rows"><option value="1">One</option><option value="2">Two</option></select></label><label>Movement speed (px/sec) <input id="gallery-speed" type="number" min="15" max="120" step="1"></label><label>First row direction <select id="gallery-direction"><option value="left">Left</option><option value="right">Right</option></select></label><label>Photo width (px) <input id="gallery-width" type="number" min="260" max="680" step="10"></label><label>Width ÷ height <input id="gallery-ratio" type="number" min="0.75" max="2" step="0.05"></label><label>Spacing (px) <input id="gallery-gap" type="number" min="8" max="80" step="2"></label><label class="client-check"><input id="gallery-captions" type="checkbox"> Show client captions</label><label class="client-check"><input id="gallery-hover" type="checkbox"> Pause on hover</label><label class="client-check"><input id="gallery-visible" type="checkbox"> Show gallery section</label></div></fieldset><p id="client-status" role="status" aria-live="polite"></p></section>`);

const clientList = document.querySelector('#client-list');
const clientStatus = document.querySelector('#client-status');
const asset = (id) => clientState.media.find((item) => item.id === id);
const mediaOptions = (withNone = false) => `${withNone ? '<option value="">No logo</option>' : ''}${clientState.media.map((item) => `<option value="${clientEscape(item.id)}">${clientEscape(item.originalName)}${item.placeholder ? ' (provisional)' : ''}</option>`).join('')}`;
const preview = (id) => id ? (asset(id)?.thumbnail || asset(id)?.path || '') : '';

function makePhoto(photo) {
  const node = document.createElement('article');
  node.className = 'client-photo'; node.dataset.id = photo.id;
  node.innerHTML = `<img src="${clientEscape(preview(photo.mediaId))}" alt=""><div class="client-photo-fields"><label>Photograph <select class="client-media">${mediaOptions()}</select></label><label>Alternative text <input class="client-alt" maxlength="300" value="${clientEscape(asset(photo.mediaId)?.alt || '')}"></label><label>Focal X <input class="client-x" type="number" min="0" max="100" value="${photo.focalX}"></label><label>Focal Y <input class="client-y" type="number" min="0" max="100" value="${photo.focalY}"></label><label class="client-check"><input class="client-show-photo" type="checkbox" ${photo.showInGallery ? 'checked' : ''}> Show in gallery</label><div class="client-actions"><button type="button" data-action="photo-up">Up</button><button type="button" data-action="photo-down">Down</button><button type="button" data-action="photo-remove">Remove</button></div></div>`;
  node.querySelector('.client-media').value = photo.mediaId;
  node.querySelector('.client-media').addEventListener('change', () => {
    const selected = asset(node.querySelector('.client-media').value);
    node.querySelector('img').src = selected.thumbnail || selected.path;
    node.querySelector('.client-alt').value = selected.alt;
  });
  return node;
}
function makeClient(client) {
  const node = document.createElement('article');
  node.className = 'client-panel'; node.dataset.id = client.id;
  node.innerHTML = `<div class="client-panel-head"><strong>${clientEscape(client.name)}</strong><div class="client-actions"><button type="button" data-action="client-up">Up</button><button type="button" data-action="client-down">Down</button><button type="button" data-action="client-remove">Remove</button></div></div><div class="client-fields"><label>Client name <input class="client-name" maxlength="120" value="${clientEscape(client.name)}"></label><label>URL slug <input class="client-slug" maxlength="100" value="${clientEscape(client.slug)}"></label><label>Approved description <textarea class="client-description" rows="2" maxlength="1000">${clientEscape(client.description || '')}</textarea></label><label>Website (optional) <input class="client-website" type="url" value="${clientEscape(client.website || '')}"></label><label class="client-check"><input class="client-visible" type="checkbox" ${client.visible ? 'checked' : ''}> Visible</label><label class="client-check"><input class="client-placeholder" type="checkbox" ${client.placeholder ? 'checked' : ''}> Placeholder identity</label><label class="client-check"><input class="client-approved" type="checkbox" ${client.approved ? 'checked' : ''}> Client details approved</label></div><div class="client-logo-controls"><label>Logo <select class="client-logo">${mediaOptions(true)}</select></label><label>Logo alternative text <input class="client-logo-alt" maxlength="300" value="${clientEscape(client.logoMediaId ? asset(client.logoMediaId)?.alt : '')}"></label><label>Import/replace logo <input class="client-logo-file" type="file" accept="image/jpeg,image/png,image/webp"></label><button type="button" data-action="logo-upload">Import logo</button></div><div class="client-photo-heading"><h4>Photographs</h4><button type="button" data-action="photo-add">Assign existing media</button></div><div class="client-photos"></div><div class="client-upload"><label>Import photograph <input class="client-photo-file" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Alternative text <input class="client-upload-alt" maxlength="300"></label><button type="button" data-action="photo-upload">Import photograph</button></div>`;
  node.querySelector('.client-logo').value = client.logoMediaId || '';
  node.querySelector('.client-logo').addEventListener('change', () => {
    const selected = asset(node.querySelector('.client-logo').value);
    node.querySelector('.client-logo-alt').value = selected?.alt || '';
  });
  client.photos.forEach((photo) => node.querySelector('.client-photos').append(makePhoto(photo)));
  return node;
}
function renderClients() {
  clientList.replaceChildren();
  [...clientState.clients].sort((a, b) => a.order - b.order).forEach((client) => clientList.append(makeClient(client)));
  const config = clientState.clientGallery;
  for (const [id, value] of [['gallery-rows', config.rows], ['gallery-speed', config.speed], ['gallery-direction', config.direction], ['gallery-width', config.photoWidth], ['gallery-ratio', config.aspectRatio], ['gallery-gap', config.gap]]) document.getElementById(id).value = value;
  document.getElementById('gallery-captions').checked = config.showCaptions;
  document.getElementById('gallery-hover').checked = config.pauseOnHover;
  document.getElementById('gallery-visible').checked = config.visible;
}
async function loadClients() { clientState = await clientApi('/api/site'); renderClients(); }
function collectClients() {
  const mediaAlt = {};
  const assignAlt = (id, value) => {
    if (!id) return;
    const alt = value.trim();
    if (mediaAlt[id] && mediaAlt[id] !== alt) throw new Error(`Shared media ${id} needs matching alternative text everywhere.`);
    mediaAlt[id] = alt;
  };
  const clients = [...clientList.querySelectorAll('.client-panel')].map((panel, order) => {
    const logoMediaId = panel.querySelector('.client-logo').value || null;
    assignAlt(logoMediaId, panel.querySelector('.client-logo-alt').value);
    const photos = [...panel.querySelectorAll('.client-photo')].map((row) => {
      const mediaId = row.querySelector('.client-media').value;
      assignAlt(mediaId, row.querySelector('.client-alt').value);
      return { id: row.dataset.id, mediaId, showInGallery: row.querySelector('.client-show-photo').checked, focalX: Number(row.querySelector('.client-x').value), focalY: Number(row.querySelector('.client-y').value) };
    });
    const original = clientState.clients.find((item) => item.id === panel.dataset.id);
    return { id: panel.dataset.id, slug: panel.querySelector('.client-slug').value.trim(), name: panel.querySelector('.client-name').value.trim(), description: panel.querySelector('.client-description').value.trim() || null, website: panel.querySelector('.client-website').value.trim() || null, logoMediaId, order, visible: panel.querySelector('.client-visible').checked, placeholder: panel.querySelector('.client-placeholder').checked, approved: panel.querySelector('.client-approved').checked, projectIds: original?.projectIds || [], photos };
  });
  const gallery = { rows: Number(document.getElementById('gallery-rows').value), speed: Number(document.getElementById('gallery-speed').value), direction: document.getElementById('gallery-direction').value, photoWidth: Number(document.getElementById('gallery-width').value), aspectRatio: Number(document.getElementById('gallery-ratio').value), gap: Number(document.getElementById('gallery-gap').value), showCaptions: document.getElementById('gallery-captions').checked, pauseOnHover: document.getElementById('gallery-hover').checked, visible: document.getElementById('gallery-visible').checked };
  return { clients, gallery, mediaAlt };
}
async function saveClients({ quiet = false } = {}) {
  if (!quiet) clientStatus.textContent = 'Saving…';
  await clientApi('/api/clients', { method: 'PUT', body: JSON.stringify(collectClients()) });
  await loadClients();
  await window.studioReload?.();
  document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now();
  if (!quiet) clientStatus.textContent = 'Clients saved to content/site.json. Preview refreshed.';
}
document.getElementById('save-clients').addEventListener('click', () => saveClients().catch((error) => { clientStatus.textContent = error.message; }));
document.getElementById('add-client').addEventListener('click', () => {
  const id = `client-${crypto.randomUUID()}`;
  clientList.append(makeClient({ id, slug: id, name: 'New client', description: null, logoMediaId: null, website: null, visible: false, placeholder: true, approved: false, projectIds: [], photos: [] }));
  clientList.lastElementChild.scrollIntoView({ block: 'center', behavior: 'smooth' });
});
clientList.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]'); if (!button) return;
  const panel = button.closest('.client-panel');
  const row = button.closest('.client-photo');
  const action = button.dataset.action;
  if (action === 'client-up' && panel.previousElementSibling) clientList.insertBefore(panel, panel.previousElementSibling);
  if (action === 'client-down' && panel.nextElementSibling) clientList.insertBefore(panel.nextElementSibling, panel);
  if (action === 'client-remove') {
    const previous = clientState.clients.find((item) => item.id === panel.dataset.id);
    if (previous?.projectIds.length) { clientStatus.textContent = 'This client has project associations and cannot be removed.'; return; }
    if (confirm('Remove this client record? Its media will remain in the library.')) panel.remove();
  }
  if (action === 'photo-add') {
    if (panel.querySelectorAll('.client-photo').length >= 30) { clientStatus.textContent = 'Maximum 30 photographs per client.'; return; }
    panel.querySelector('.client-photos').append(makePhoto({ id: `client-photo-${crypto.randomUUID()}`, mediaId: clientState.media[0].id, showInGallery: false, focalX: 50, focalY: 50 }));
  }
  if (action === 'photo-up' && row.previousElementSibling) row.parentElement.insertBefore(row, row.previousElementSibling);
  if (action === 'photo-down' && row.nextElementSibling) row.parentElement.insertBefore(row.nextElementSibling, row);
  if (action === 'photo-remove') row.remove();
  if (action === 'logo-upload' || action === 'photo-upload') {
    const file = panel.querySelector(action === 'logo-upload' ? '.client-logo-file' : '.client-photo-file').files[0];
    const alt = action === 'logo-upload' ? `${panel.querySelector('.client-name').value.trim()} logo` : panel.querySelector('.client-upload-alt').value.trim();
    if (!file || file.size > 8 * 1024 * 1024 || !alt) { clientStatus.textContent = 'Choose an image under 8 MB and provide alternative text.'; return; }
    clientStatus.textContent = 'Saving client, then importing image…';
    try {
      await saveClients({ quiet: true });
      const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
      await clientApi('/api/media', { method: 'POST', body: JSON.stringify({ name: file.name, alt, base64, kind: action === 'logo-upload' ? 'client-logo' : 'client-photo', clientId: panel.dataset.id }) });
      await loadClients(); await window.studioReload?.();
      document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now();
      clientStatus.textContent = 'Image imported, assigned and preview refreshed.';
    } catch (error) { clientStatus.textContent = error.message; }
  }
});
(async () => { try { clientSession = (await clientApi('/api/session')).token; await loadClients(); } catch (error) { clientStatus.textContent = error.message; } })();
