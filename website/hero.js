const journey = document.querySelector('.hero-journey');
const scenes = [...document.querySelectorAll('.hero-scene')];
const indicators = [...document.querySelectorAll('.hero-progress span')];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const menu = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('.mobile-nav');

menu?.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  mobileNav.hidden = !open;
});
mobileNav?.addEventListener('click', (event) => {
  if (event.target.closest('a')) { mobileNav.hidden = true; menu.setAttribute('aria-expanded', 'false'); }
});

if (journey && !reduced.matches && window.matchMedia('(min-width: 601px)').matches && scenes.length === 3) {
  let queued = false;
  const update = () => {
    queued = false;
    const distance = Math.max(1, journey.offsetHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, -journey.getBoundingClientRect().top / distance)) * 2;
    const active = Math.min(2, Math.floor(progress + 0.5));
    scenes.forEach((scene, index) => {
      const opacity = Math.max(0, 1 - Math.abs(progress - index));
      const copyOpacity = Math.max(0, Math.min(1, (0.5 - Math.abs(progress - index)) * 4));
      scene.style.opacity = opacity.toFixed(3);
      scene.style.transform = `scale(${(1.05 - opacity * 0.05).toFixed(3)})`;
      scene.querySelector('.hero-copy').style.opacity = copyOpacity.toFixed(3);
      scene.classList.toggle('is-active', index === active);
      scene.setAttribute('aria-hidden', String(index !== active));
    });
    indicators.forEach((item, index) => item.classList.toggle('is-active', index === active));
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}
