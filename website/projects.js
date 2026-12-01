const projectJourney = document.querySelector('.project-journey');
if (projectJourney) {
  const projectScenes = [...projectJourney.querySelectorAll('.project-scene')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 701px)');
  const foreground = Number.parseFloat(getComputedStyle(projectJourney).getPropertyValue('--project-foreground')) || 1.5;
  const spacing = Number.parseFloat(getComputedStyle(projectJourney).getPropertyValue('--project-depth')) || 260;
  const range = Number.parseFloat(getComputedStyle(projectJourney).getPropertyValue('--project-range')) || 0.35;
  const fade = projectJourney.dataset.fade === 'true';
  const captionTransition = projectJourney.dataset.captionTransition === 'true';
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let queued = false;
  let animated = false;
  const update = () => {
    queued = false;
    if (!animated) return;
    const scrollable = Math.max(1, projectJourney.offsetHeight - window.innerHeight);
    const position = clamp(-projectJourney.getBoundingClientRect().top / scrollable, 0, 1) * (projectScenes.length - 1);
    const active = clamp(Math.round(position), 0, projectScenes.length - 1);
    projectJourney.dataset.activeProjectId = projectScenes[active].dataset.projectId;
    projectJourney.style.setProperty('--project-progress', String(position));
    projectScenes.forEach((scene, index) => {
      const distance = index - position;
      const approach = clamp(1 - Math.abs(distance), 0, 1);
      const scale = 1 + (foreground - 1) * approach;
      const depth = -Math.max(0, distance) * spacing;
      const retreat = Math.min(0, distance) * spacing * 0.35;
      const image = scene.querySelector('.project-image');
      const caption = scene.querySelector('.project-caption');
      image.style.transform = `translateY(-42%) translate3d(0, 0, ${Math.round(depth + retreat)}px) scale(${scale.toFixed(3)})`;
      image.style.opacity = String(distance < 0 ? (fade ? clamp(1 + distance / range, 0, 1) : Number(index === active)) : clamp(1 - distance * 0.55, 0, 1));
      caption.style.opacity = String(captionTransition ? clamp(1 - Math.abs(distance), 0, 1) : Number(index === active));
      scene.classList.toggle('is-active', index === active);
      scene.style.zIndex = String(projectScenes.length - index);
      const link = caption.querySelector('a');
      if (link) link.tabIndex = index === active ? 0 : -1;
    });
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  const setMode = () => {
    animated = desktop.matches && !reducedMotion.matches && projectScenes.length > 1;
    projectJourney.classList.toggle('is-animated', animated);
    if (animated) update();
    else {
      delete projectJourney.dataset.activeProjectId;
      projectJourney.style.removeProperty('--project-progress');
      projectScenes.forEach((scene) => {
        scene.classList.remove('is-active'); scene.style.removeProperty('z-index');
        scene.querySelector('.project-image').style.removeProperty('transform');
        scene.querySelector('.project-image').style.removeProperty('opacity');
        scene.querySelector('.project-caption').style.removeProperty('opacity');
        const link = scene.querySelector('.project-caption a'); if (link) link.removeAttribute('tabindex');
      });
    }
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  desktop.addEventListener('change', setMode);
  reducedMotion.addEventListener('change', setMode);
  setMode();
}
