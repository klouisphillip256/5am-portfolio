const capabilities = document.querySelector('.capabilities');
if (capabilities) {
  const items = [...capabilities.querySelectorAll('.capability-item')];
  const panelImages = [...capabilities.querySelectorAll('.capability-panel-image')];
  if (items.length) {
    capabilities.classList.add('is-interactive');
    const select = (index) => {
      items.forEach((item, position) => {
        const active = position === index;
        const detail = item.querySelector('.capability-detail');
        item.classList.toggle('is-active', active);
        item.querySelector('.capability-trigger').setAttribute('aria-expanded', String(active));
        detail.setAttribute('aria-hidden', String(!active));
        detail.inert = !active;
      });
      panelImages.forEach((image, position) => image.classList.toggle('is-active', position === index));
    };
    items.forEach((item, index) => {
      const trigger = item.querySelector('.capability-trigger');
      trigger.addEventListener('click', () => select(index));
      trigger.addEventListener('keydown', (event) => {
        const next = event.key === 'ArrowDown' ? (index + 1) % items.length : event.key === 'ArrowUp' ? (index - 1 + items.length) % items.length : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : null;
        if (next !== null) { event.preventDefault(); items[next].querySelector('.capability-trigger').focus(); select(next); }
      });
    });
    select(0);
  }
}
