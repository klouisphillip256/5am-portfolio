window.initGalleryLoop = ({ root, rowSelector, trackSelector, setSelector, pauseSelector, pauseName }) => {
  if (!root) return;
  const rows = [...root.querySelectorAll(rowSelector)];
  const pause = root.querySelector(pauseSelector);
  const narrow = window.matchMedia('(max-width: 700px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let resizeFrame;
  const prepare = () => {
    rows.forEach((row) => {
      row.classList.remove('is-moving');
      row.querySelectorAll('[data-loop-copy]').forEach((copy) => copy.remove());
      row.style.removeProperty('--loop-distance');
      row.style.removeProperty('--loop-duration');
      if (narrow.matches || reduced.matches) return;
      const track = row.querySelector(trackSelector);
      const set = row.querySelector(setSelector);
      if (!track || !set) return;
      const originals = [...set.children];
      if (originals.length < 2) return;
      let loops = 0;
      while (set.scrollWidth < row.clientWidth + originals[0].getBoundingClientRect().width && loops++ < 30) {
        originals.forEach((item) => {
          const copy = item.cloneNode(true);
          copy.dataset.loopCopy = 'true'; copy.setAttribute('aria-hidden', 'true'); copy.inert = true;
          set.append(copy);
        });
      }
      const repeated = set.cloneNode(true);
      repeated.dataset.loopCopy = 'true'; repeated.setAttribute('aria-hidden', 'true'); repeated.inert = true;
      track.append(repeated);
      const distance = set.getBoundingClientRect().width;
      row.style.setProperty('--loop-distance', `${distance}px`);
      row.style.setProperty('--loop-duration', `${(distance / Number(root.dataset.speed)).toFixed(2)}s`);
      row.classList.add('is-moving');
    });
  };
  const schedule = () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(prepare); };
  window.addEventListener('resize', schedule);
  narrow.addEventListener('change', schedule);
  reduced.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', () => root.classList.toggle('is-tab-hidden', document.hidden));
  pause?.addEventListener('click', () => {
    const stopped = root.classList.toggle('is-paused');
    pause.setAttribute('aria-pressed', String(stopped));
    pause.textContent = stopped ? `Resume ${pauseName}` : `Pause ${pauseName}`;
  });
  prepare();
};
