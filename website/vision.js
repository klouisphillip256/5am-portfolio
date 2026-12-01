const visionScroll = document.querySelector('.vision-scroll');
if (visionScroll) {
  const scenes = [...visionScroll.querySelectorAll('.vision-scene')];
  const markers = [...visionScroll.querySelectorAll('.vision-progress span')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 701px)');
  const range = Number.parseFloat(getComputedStyle(visionScroll).getPropertyValue('--vision-range')) || 0.35;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let animated = false;
  let queued = false;
  const update = () => {
    queued = false;
    if (!animated) return;
    const scrollable = Math.max(1, visionScroll.offsetHeight - window.innerHeight);
    const position = clamp(-visionScroll.getBoundingClientRect().top / scrollable, 0, 1) * (scenes.length - 1);
    const active = clamp(Math.round(position), 0, scenes.length - 1);
    visionScroll.dataset.activeVisionId = scenes[active].dataset.visionId;
    const exponent = 0.35 / range;
    scenes.forEach((scene, index) => {
      const distance = Math.abs(index - position);
      const opacity = Math.pow(clamp(1 - distance, 0, 1), exponent);
      const progress = clamp(index - position, -1, 1);
      scene.style.opacity = opacity.toFixed(3);
      scene.querySelector('.vision-copy').style.transform = `translateY(${Math.round(progress * 28)}px)`;
      scene.querySelector('.vision-visual').style.transform = `translateY(${Math.round(progress * 44)}px) scale(${(1.02 + Math.abs(progress) * 0.03).toFixed(3)})`;
      scene.classList.toggle('is-active', index === active);
    });
    markers.forEach((marker, index) => marker.classList.toggle('is-active', index === active));
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  const setMode = () => {
    animated = desktop.matches && !reduced.matches && scenes.length > 1;
    visionScroll.classList.toggle('is-animated', animated);
    if (animated) update();
    else {
      delete visionScroll.dataset.activeVisionId;
      scenes.forEach((scene) => {
        scene.classList.remove('is-active'); scene.style.removeProperty('opacity');
        scene.querySelector('.vision-copy').style.removeProperty('transform');
        scene.querySelector('.vision-visual').style.removeProperty('transform');
      });
    }
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  desktop.addEventListener('change', setMode);
  reduced.addEventListener('change', setMode);
  setMode();
}
