const about = document.querySelector('.about-visual');
if (about) {
  const slides = [...about.querySelectorAll('.about-slide')];
  const count = about.querySelector('.about-count');
  const pause = about.querySelector('.about-pause');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let paused = reduced.matches;
  let timer;

  function show(index) {
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === active);
      slide.setAttribute('aria-hidden', String(i !== active));
    });
    count.textContent = `${String(active + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
  }
  function start() {
    clearInterval(timer);
    if (!paused && !document.hidden && slides.length > 1) {
      timer = setInterval(() => show(active + 1), Number(about.dataset.duration));
    }
  }
  about.querySelector('.about-previous').addEventListener('click', () => { show(active - 1); start(); });
  about.querySelector('.about-next').addEventListener('click', () => { show(active + 1); start(); });
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-pressed', String(paused));
    start();
  });
  about.addEventListener('mouseenter', () => clearInterval(timer));
  about.addEventListener('mouseleave', start);
  about.addEventListener('focusin', () => clearInterval(timer));
  about.addEventListener('focusout', (event) => { if (!about.contains(event.relatedTarget)) start(); });
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-pressed', String(paused));
    start();
  });
  if (reduced.matches) { pause.textContent = 'Play'; pause.setAttribute('aria-pressed', 'true'); }
  show(0);
  start();
}
