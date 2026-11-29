// The CSS sunrise remains visible until the 3D scene renders successfully.
const hero = document.querySelector('.hero');
const mount = document.querySelector('.hero-three');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const smallScreen = window.matchMedia('(max-width: 700px)');

if (hero && mount && !reducedMotion.matches && !smallScreen.matches &&
    'IntersectionObserver' in window && 'ResizeObserver' in window) {
  const start = () => initHero();
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(start, { timeout: 1200 });
  } else {
    window.setTimeout(start, 250);
  }
}

async function initHero() {
  let THREE;
  try {
    THREE = await import('./vendor/three/three.module.js');
  } catch {
    return;
  }
  if (reducedMotion.matches || smallScreen.matches) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 30);
  camera.position.z = 8;

  const sculpture = new THREE.Group();
  scene.add(sculpture);

  const globeGeometry = new THREE.SphereGeometry(1.42, 48, 32);
  const globeMaterial = new THREE.MeshStandardMaterial({
    color: 0xe96539,
    metalness: 0.18,
    roughness: 0.42,
    emissive: 0x4d160e,
    emissiveIntensity: 0.18
  });
  sculpture.add(new THREE.Mesh(globeGeometry, globeMaterial));

  const ringGeometry = new THREE.TorusGeometry(2.05, 0.013, 6, 120);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xf2aa7d, transparent: true, opacity: 0.62 });
  const ringPositions = [
    [1.05, 0.22, -0.18],
    [1.28, -0.35, 0.5],
    [0.8, 0.48, -0.55]
  ];
  ringPositions.forEach(([x, y, z]) => {
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.set(x, y, z);
    sculpture.add(ring);
  });

  scene.add(new THREE.AmbientLight(0xffb98b, 1.3));
  const key = new THREE.PointLight(0xffc499, 55, 14);
  key.position.set(-3, 3, 4);
  scene.add(key);
  const edge = new THREE.DirectionalLight(0xff5c39, 2.5);
  edge.position.set(3, -1, -2);
  scene.add(edge);

  let pointerX = 0;
  let pointerY = 0;
  let scrollProgress = 0;
  let visible = true;
  let disposed = false;

  const resize = () => {
    const { width, height } = mount.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(mount);
  resize();

  const onPointerMove = (event) => {
    const bounds = hero.getBoundingClientRect();
    pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.35;
    pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.25;
  };
  const onScroll = () => {
    scrollProgress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight));
  };
  hero.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const render = (time) => {
    const seconds = time * 0.001;
    sculpture.rotation.y += (pointerX + seconds * 0.09 - sculpture.rotation.y) * 0.035;
    sculpture.rotation.x += (pointerY - 0.12 - sculpture.rotation.x) * 0.035;
    sculpture.position.y = Math.sin(seconds * 0.7) * 0.08 - scrollProgress * 0.35;
    renderer.render(scene, camera);
  };
  const updateLoop = () => {
    renderer.setAnimationLoop(visible && !document.hidden && !disposed ? render : null);
  };
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  }, { threshold: 0 });
  visibilityObserver.observe(hero);
  document.addEventListener('visibilitychange', updateLoop);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    visibilityObserver.disconnect();
    resizeObserver.disconnect();
    hero.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', updateLoop);
    reducedMotion.removeEventListener('change', onMotionChange);
    smallScreen.removeEventListener('change', onScreenChange);
    globeGeometry.dispose();
    globeMaterial.dispose();
    ringGeometry.dispose();
    ringMaterial.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    hero.classList.remove('three-ready');
  };
  const onMotionChange = () => { if (reducedMotion.matches) dispose(); };
  const onScreenChange = () => { if (smallScreen.matches) dispose(); };
  reducedMotion.addEventListener('change', onMotionChange);
  smallScreen.addEventListener('change', onScreenChange);
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    dispose();
  }, { once: true });
  window.addEventListener('pagehide', dispose, { once: true });

  try {
    renderer.render(scene, camera);
  } catch {
    dispose();
    return;
  }
  hero.classList.add('three-ready');
  updateLoop();
}
