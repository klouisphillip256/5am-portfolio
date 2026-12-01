let visionSession = '';
let visionState;
const visionEscape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const visionApi = async (path, options = {}) => {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', 'X-Studio-Token': visionSession, ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
};

document.querySelector('aside nav a[href="#projects"]').insertAdjacentHTML('afterend', '<a href="#vision">Vision</a>');
document.querySelector('#projects').insertAdjacentHTML('afterend', `<section id="vision"><div class="section-heading"><div><small>OFFICIAL WORDING & VISUAL SCENES</small><h2>Vision</h2></div><button id="save-vision" type="button">Save Vision</button></div><p>The company statements below are official and protected. Scene headlines and presentation are editable.</p><fieldset class="vision-official"><legend>Official protected statements</legend><label>Our Purpose <textarea id="vision-purpose" rows="2" readonly></textarea></label><label>Our Vision <textarea id="vision-statement-one" rows="3" readonly></textarea></label><label>Additional vision statement <textarea id="vision-statement-two" rows="3" readonly></textarea></label></fieldset><div class="vision-settings"><label>Section heading <input id="vision-heading" maxlength="120"></label><div class="vision-settings-grid"><label>Scroll distance (viewport %) <input id="vision-distance" type="number" min="120" max="500" step="10"></label><label>Scene transition range <input id="vision-range" type="number" min="0.15" max="0.7" step="0.05"></label><label>Image width (px) <input id="vision-width" type="number" min="420" max="1100" step="10"></label><label class="vision-check"><input id="vision-visible" type="checkbox"> Show Vision section</label><label class="vision-check"><input id="vision-approved" type="checkbox"> Visual presentation approved</label></div></div><div class="vision-subhead"><h3>Visual scenes</h3><button id="add-vision-scene" type="button">Add scene</button></div><div id="vision-scene-list"></div><p id="vision-status" role="status" aria-live="polite"></p></section>`);

const visionList = document.getElementById('vision-scene-list');
const visionStatus = document.getElementById('vision-status');
const visionMedia = (id) => visionState.media.find((item) => item.id === id);
const visionOptions = () => visionState.media.map((item) => `<option value="${visionEscape(item.id)}">${visionEscape(item.originalName)}${item.placeholder ? ' (placeholder)' : item.approved ? '' : ' (provisional)'}</option>`).join('');
function makeVisionScene(scene) {
  const row = document.createElement('article'); row.className = 'vision-editor-scene'; row.dataset.id = scene.id;
  row.innerHTML = `<div class="vision-editor-head"><h4>${visionEscape(scene.headline)}</h4><div class="vision-actions"><button type="button" data-action="scene-up">Up</button><button type="button" data-action="scene-down">Down</button><button type="button" data-action="scene-remove">Remove</button></div></div><div class="vision-scene-grid"><div><img class="vision-scene-preview" alt=""><label>Photograph <select class="vision-scene-media">${visionOptions()}</select></label><label>Alternative text <input class="vision-scene-alt" maxlength="300"></label></div><div><label>Scene headline <input class="vision-scene-headline" maxlength="150" value="${visionEscape(scene.headline)}"></label><label>Supporting text (optional) <textarea class="vision-scene-support" rows="3" maxlength="600">${visionEscape(scene.supportingText || '')}</textarea></label><div class="vision-coordinates"><label>Focal X <input class="vision-scene-x" type="number" min="0" max="100" value="${scene.focalX}"></label><label>Focal Y <input class="vision-scene-y" type="number" min="0" max="100" value="${scene.focalY}"></label></div><label class="vision-check"><input class="vision-scene-visible" type="checkbox" ${scene.visible ? 'checked' : ''}> Show this scene</label></div></div><div class="vision-import"><label>Import replacement photograph <input class="vision-upload-file" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Alternative text <input class="vision-upload-alt" maxlength="300"></label><button type="button" data-action="scene-upload">Import and replace</button></div>`;
  const select = row.querySelector('.vision-scene-media'); const alt = row.querySelector('.vision-scene-alt'); const image = row.querySelector('.vision-scene-preview');
  const selectMedia = (id) => {
    const media = visionMedia(id); select.value = id; alt.dataset.mediaId = id;
    const shared = [...visionList.querySelectorAll('.vision-scene-alt')].find((item) => item !== alt && item.dataset.mediaId === id);
    alt.value = shared?.value || media?.alt || '';
    image.src = media?.thumbnail || media?.path || ''; image.hidden = !media;
  };
  selectMedia(scene.mediaId);
  select.addEventListener('change', () => selectMedia(select.value));
  return row;
}
visionList.addEventListener('input', (event) => {
  if (!event.target.classList.contains('vision-scene-alt')) return;
  for (const other of visionList.querySelectorAll('.vision-scene-alt')) if (other !== event.target && other.dataset.mediaId === event.target.dataset.mediaId) other.value = event.target.value;
});
function renderVision() {
  const vision = visionState.vision;
  document.getElementById('vision-purpose').value = visionState.about.purpose;
  document.getElementById('vision-statement-one').value = vision.statements[0];
  document.getElementById('vision-statement-two').value = vision.statements[1];
  document.getElementById('vision-heading').value = vision.heading;
  document.getElementById('vision-distance').value = vision.scrollDistance;
  document.getElementById('vision-range').value = vision.transitionRange;
  document.getElementById('vision-width').value = vision.imageWidth;
  document.getElementById('vision-visible').checked = vision.visible;
  document.getElementById('vision-approved').checked = vision.approved;
  visionList.replaceChildren(); vision.scenes.forEach((scene) => visionList.append(makeVisionScene(scene)));
}
async function loadVision() { visionState = await visionApi('/api/site'); renderVision(); }
function collectVision() {
  const mediaAlt = {};
  const scenes = [...visionList.querySelectorAll('.vision-editor-scene')].map((row) => {
    const mediaId = row.querySelector('.vision-scene-media').value;
    const alt = row.querySelector('.vision-scene-alt').value.trim();
    if (mediaAlt[mediaId] && mediaAlt[mediaId] !== alt) throw new Error(`Shared media ${mediaId} needs matching alternative text.`);
    mediaAlt[mediaId] = alt;
    return { id: row.dataset.id, headline: row.querySelector('.vision-scene-headline').value.trim(), supportingText: row.querySelector('.vision-scene-support').value.trim() || null, mediaId, focalX: Number(row.querySelector('.vision-scene-x').value), focalY: Number(row.querySelector('.vision-scene-y').value), visible: row.querySelector('.vision-scene-visible').checked };
  });
  return { heading: document.getElementById('vision-heading').value.trim(), visible: document.getElementById('vision-visible').checked, approved: document.getElementById('vision-approved').checked, scrollDistance: Number(document.getElementById('vision-distance').value), transitionRange: Number(document.getElementById('vision-range').value), imageWidth: Number(document.getElementById('vision-width').value), scenes, mediaAlt };
}
async function saveVision({ quiet = false } = {}) {
  if (!quiet) visionStatus.textContent = 'Saving...';
  await visionApi('/api/vision', { method: 'PUT', body: JSON.stringify(collectVision()) });
  await loadVision(); await window.studioReload?.();
  document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now() + '#vision';
  if (!quiet) visionStatus.textContent = 'Vision saved. Website preview rebuilt.';
}
document.getElementById('save-vision').addEventListener('click', () => saveVision().catch((error) => { visionStatus.textContent = error.message; }));
document.getElementById('add-vision-scene').addEventListener('click', () => {
  if (visionList.children.length >= 12) { visionStatus.textContent = 'Maximum 12 scenes.'; return; }
  const placeholder = visionState.media.find((item) => item.id.startsWith('vision-placeholder-'));
  if (!placeholder) { visionStatus.textContent = 'Import a vision placeholder before adding a scene.'; return; }
  const scene = { id: `vision-scene-${crypto.randomUUID()}`, headline: 'New visual headline', supportingText: null, mediaId: placeholder.id, focalX: 50, focalY: 50, visible: false };
  visionList.append(makeVisionScene(scene)); visionList.lastElementChild.scrollIntoView({ block: 'center', behavior: 'smooth' });
});
visionList.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]'); if (!button) return;
  const row = button.closest('.vision-editor-scene'); const action = button.dataset.action;
  if (action === 'scene-up' && row.previousElementSibling) visionList.insertBefore(row, row.previousElementSibling);
  if (action === 'scene-down' && row.nextElementSibling) visionList.insertBefore(row.nextElementSibling, row);
  if (action === 'scene-remove') {
    if (visionList.children.length <= 1) { visionStatus.textContent = 'Keep at least one visual scene.'; return; }
    if (confirm('Remove this visual scene? Its media remains in the library.')) row.remove();
  }
  if (action === 'scene-upload') {
    const file = row.querySelector('.vision-upload-file').files[0]; const alt = row.querySelector('.vision-upload-alt').value.trim();
    if (!file || file.size > 8 * 1024 * 1024 || !alt) { visionStatus.textContent = 'Choose an image under 8 MB and provide alternative text.'; return; }
    const sceneId = row.dataset.id; visionStatus.textContent = 'Saving scene, then importing image...';
    try {
      await saveVision({ quiet: true });
      const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
      await visionApi('/api/media', { method: 'POST', body: JSON.stringify({ name: file.name, alt, base64, kind: 'vision-photo', sceneId }) });
      await loadVision(); await window.studioReload?.(); document.querySelector('.preview iframe').src = '/preview/?updated=' + Date.now() + '#vision';
      visionStatus.textContent = 'Photograph imported and assigned to the vision scene.';
    } catch (error) { visionStatus.textContent = error.message; }
  }
});
(async () => { try { visionSession = (await visionApi('/api/session')).token; await loadVision(); } catch (error) { visionStatus.textContent = error.message; } })();
