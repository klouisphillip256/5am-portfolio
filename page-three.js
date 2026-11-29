// One WebGL canvas renders the visual layout. The HTML remains the accessible fallback.
const stage = document.querySelector('.page-webgl');
const hero = document.querySelector('.hero');
const work = document.querySelector('.work');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const smallScreen = window.matchMedia('(max-width: 700px)');

if (stage && hero && work && !reducedMotion.matches && !smallScreen.matches &&
    'IntersectionObserver' in window && 'ResizeObserver' in window) {
  const start = () => initPageScene();
  if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 1200 });
  else window.setTimeout(start, 250);
}

async function initPageScene() {
  let THREE;
  try {
    THREE = await import('./vendor/three/three.module.js');
  } catch (error) {
    document.body.dataset.webglError = `import: ${error.message}`;
    return;
  }
  if (reducedMotion.matches || smallScreen.matches) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (error) {
    document.body.dataset.webglError = `renderer: ${error.message}`;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 3000);
  const cameraDistance = 1000;
  camera.position.z = cameraDistance;
  const planeGeometry = new THREE.PlaneGeometry(1, 1);
  const resources = [];
  const surfaces = [
    ['.hero', 0x101216], ['.ticker', 0x99ca3c], ['.intro', 0xffffff],
    ['.work', 0x181b21], ['.services', 0xffffff],
    ['.contact', 0x99ca3c], ['.footer', 0x101216]
  ].map(([selector, color]) => {
    const element = document.querySelector(selector);
    const material = new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(planeGeometry, material);
    mesh.renderOrder = -10;
    scene.add(mesh);
    resources.push(material);
    return { element, mesh };
  });

  scene.add(new THREE.AmbientLight(0xdff2ba, 1.35));
  const key = new THREE.DirectionalLight(0xeaffc7, 3);
  key.position.set(-300, 300, 500);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x99ca3c, 2);
  rim.position.set(300, -100, -200);
  scene.add(rim);

  function createOrb(color, ringColor) {
    const group = new THREE.Group();
    const sphereGeometry = new THREE.SphereGeometry(1.42, 48, 32);
    const sphereMaterial = new THREE.MeshStandardMaterial({
      color, metalness: 0.18, roughness: 0.42,
      emissive: color === 0x101216 ? 0x102013 : 0x233b15,
      emissiveIntensity: 0.18
    });
    group.add(new THREE.Mesh(sphereGeometry, sphereMaterial));
    const ringGeometry = new THREE.TorusGeometry(2.05, 0.013, 6, 120);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: ringColor, transparent: true, opacity: 0.62, depthWrite: false
    });
    [[1.05, 0.22, -0.18], [1.28, -0.35, 0.5], [0.8, 0.48, -0.55]].forEach(([x, y, z]) => {
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.set(x, y, z);
      group.add(ring);
    });
    resources.push(sphereGeometry, sphereMaterial, ringGeometry, ringMaterial);
    scene.add(group);
    return group;
  }

  const heroOrb = createOrb(0x99ca3c, 0xc9e899);
  const contactOrb = createOrb(0x101216, 0xd9dce1);

  const knotGeometry = new THREE.TorusKnotGeometry(1, 0.2, 96, 8, 2, 3);
  const knotMaterial = new THREE.MeshStandardMaterial({ color: 0x99ca3c, wireframe: true });
  const introKnot = new THREE.Mesh(knotGeometry, knotMaterial);
  scene.add(introKnot);
  resources.push(knotGeometry, knotMaterial);

  const iconGeometry = new THREE.IcosahedronGeometry(1, 0);
  const iconMaterial = new THREE.MeshStandardMaterial({ color: 0x99ca3c, flatShading: true });
  const icons = [...document.querySelectorAll('.service-icon')].map((element) => {
    const mesh = new THREE.Mesh(iconGeometry, iconMaterial);
    scene.add(mesh);
    return { element, mesh };
  });
  resources.push(iconGeometry, iconMaterial);

  const images = [...document.querySelectorAll('.photo-art img')].map((image) => {
    const material = new THREE.MeshBasicMaterial({
      transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(planeGeometry, material);
    mesh.renderOrder = 5;
    mesh.visible = false;
    scene.add(mesh);
    resources.push(material);
    return { image, card: image.closest('.project'), frame: image.closest('.photo-art'), mesh,
      material, texture: null, targetX: 0, targetY: 0 };
  });

  let disposed = false;
  let layoutDirty = true;
  let heroBaseY = 0;
  let contactBaseY = 0;
  let heroScroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  const unitsPerPixel = () => 2 * cameraDistance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / window.innerHeight;
  const pointFromRect = (rect) => ({
    x: (rect.left + rect.width / 2 - window.innerWidth / 2) * unitsPerPixel(),
    y: (window.innerHeight / 2 - rect.top - rect.height / 2) * unitsPerPixel()
  });
  const positionPlane = (mesh, rect, z = 0) => {
    const point = pointFromRect(rect);
    mesh.position.set(point.x, point.y, z);
    mesh.scale.set(rect.width * unitsPerPixel(), rect.height * unitsPerPixel(), 1);
  };
  const cropTexture = (texture, rect) => {
    const sourceAspect = texture.image.width / texture.image.height;
    const frameAspect = rect.width / rect.height;
    if (sourceAspect > frameAspect) {
      texture.repeat.set(frameAspect / sourceAspect, 1);
      texture.offset.set((1 - texture.repeat.x) / 2, 0);
    } else {
      texture.repeat.set(1, sourceAspect / frameAspect);
      texture.offset.set(0, (1 - texture.repeat.y) / 2);
    }
    texture.needsUpdate = true;
  };

  function layout() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    surfaces.forEach(({ element, mesh }) => {
      if (element) positionPlane(mesh, element.getBoundingClientRect());
    });

    const heroAnchor = document.querySelector('.hero-three').getBoundingClientRect();
    const heroPoint = pointFromRect(heroAnchor);
    heroOrb.position.set(heroPoint.x, heroPoint.y, 10);
    heroOrb.scale.setScalar(heroAnchor.width * unitsPerPixel() / 4.5);
    heroBaseY = heroPoint.y;
    heroScroll = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight));

    const intro = document.querySelector('.intro').getBoundingClientRect();
    const introSize = Math.min(intro.width * 0.13, 160);
    const introPoint = pointFromRect({ left: intro.left + intro.width * 0.82,
      top: intro.top + intro.height * 0.7, width: introSize, height: introSize });
    introKnot.position.set(introPoint.x, introPoint.y, 5);
    introKnot.scale.setScalar(introSize * unitsPerPixel() / 3.2);

    const contact = document.querySelector('.contact').getBoundingClientRect();
    const contactSize = Math.min(contact.width * 0.29, contact.height * 0.48);
    const contactPoint = pointFromRect({ left: contact.left + contact.width * 0.73,
      top: contact.top + contact.height * 0.38, width: contactSize, height: contactSize });
    contactOrb.position.set(contactPoint.x, contactPoint.y, 5);
    contactOrb.scale.setScalar(contactSize * unitsPerPixel() / 4.5);
    contactBaseY = contactPoint.y;

    icons.forEach(({ element, mesh }) => {
      const rect = element.getBoundingClientRect();
      const point = pointFromRect(rect);
      mesh.position.set(point.x, point.y, 5);
      mesh.scale.setScalar(Math.max(10, rect.width * 0.52) * unitsPerPixel());
    });
    images.forEach((item) => {
      const rect = item.image.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      positionPlane(item.mesh, rect, 1);
      if (item.texture) cropTexture(item.texture, rect);
    });
    layoutDirty = false;
  }

  const loader = new THREE.TextureLoader();
  const imageObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    imageObserver.disconnect();
    images.forEach((item) => {
      loader.load(item.image.src, (texture) => {
        if (disposed) { texture.dispose(); return; }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
        item.texture = texture;
        item.material.map = texture;
        item.material.needsUpdate = true;
        item.mesh.visible = true;
        const rect = item.image.getBoundingClientRect();
        cropTexture(texture, rect);
        item.material.opacity = item.card.classList.contains('visible') ? 1 : 0;
        item.frame.classList.add('webgl-image-ready');
        layoutDirty = true;
      });
    });
  }, { rootMargin: '600px 0px' });
  imageObserver.observe(work);

  const onHeroPointer = (event) => {
    const rect = hero.getBoundingClientRect();
    pointerX = (event.clientX - rect.left) / rect.width - 0.5;
    pointerY = (event.clientY - rect.top) / rect.height - 0.5;
  };
  hero.addEventListener('pointermove', onHeroPointer, { passive: true });
  const imagePointerHandlers = images.map((item) => {
    const move = (event) => {
      const rect = item.frame.getBoundingClientRect();
      item.targetY = ((event.clientX - rect.left) / rect.width - 0.5) * 0.09;
      item.targetX = -((event.clientY - rect.top) / rect.height - 0.5) * 0.09;
    };
    const leave = () => { item.targetX = 0; item.targetY = 0; };
    item.frame.addEventListener('pointermove', move, { passive: true });
    item.frame.addEventListener('pointerleave', leave);
    return { item, move, leave };
  });
  const markDirty = () => { layoutDirty = true; };
  const onResize = () => { if (smallScreen.matches) dispose(); else markDirty(); };
  window.addEventListener('scroll', markDirty, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  const resizeObserver = new ResizeObserver(markDirty);
  resizeObserver.observe(document.body);
  document.fonts?.ready.then(markDirty);

  const render = (time) => {
    if (layoutDirty) layout();
    const seconds = time * 0.001;
    heroOrb.rotation.y = seconds * 0.09 + pointerX * 0.28;
    heroOrb.rotation.x = -0.12 + pointerY * 0.2;
    heroOrb.position.y = heroBaseY + Math.sin(seconds * 0.7) * 0.08 * heroOrb.scale.x - heroScroll * 0.25 * heroOrb.scale.x;
    introKnot.rotation.x = seconds * 0.13;
    introKnot.rotation.y = seconds * 0.2;
    contactOrb.rotation.y = -seconds * 0.07;
    contactOrb.rotation.x = 0.28;
    contactOrb.position.y = contactBaseY + Math.sin(seconds * 0.55) * 0.06 * contactOrb.scale.x;
    icons.forEach(({ mesh }, index) => { mesh.rotation.y = seconds * 0.7 + index * 0.6; });
    images.forEach((item) => {
      if (!item.texture) return;
      const target = item.card.classList.contains('visible') ? 1 : 0;
      item.material.opacity += (target - item.material.opacity) * 0.12;
      item.mesh.rotation.x += (item.targetX - item.mesh.rotation.x) * 0.1;
      item.mesh.rotation.y += (item.targetY - item.mesh.rotation.y) * 0.1;
    });
    renderer.render(scene, camera);
  };
  const updateLoop = () => renderer.setAnimationLoop(!disposed && !document.hidden ? render : null);
  const onMotionChange = () => { if (reducedMotion.matches) dispose(); };

  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    imageObserver.disconnect();
    resizeObserver.disconnect();
    hero.removeEventListener('pointermove', onHeroPointer);
    imagePointerHandlers.forEach(({ item, move, leave }) => {
      item.frame.removeEventListener('pointermove', move);
      item.frame.removeEventListener('pointerleave', leave);
    });
    window.removeEventListener('scroll', markDirty);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', updateLoop);
    reducedMotion.removeEventListener('change', onMotionChange);
    images.forEach(({ frame, texture }) => { frame.classList.remove('webgl-image-ready'); texture?.dispose(); });
    resources.forEach((resource) => resource.dispose());
    planeGeometry.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    document.body.classList.remove('webgl-ready');
  }

  reducedMotion.addEventListener('change', onMotionChange);
  document.addEventListener('visibilitychange', updateLoop);
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    dispose();
  }, { once: true });
  window.addEventListener('pagehide', dispose, { once: true });
  try {
    layout();
    renderer.render(scene, camera);
    document.body.classList.add('webgl-ready');
    updateLoop();
  } catch (error) {
    document.body.dataset.webglError = `scene: ${error.message}`;
    dispose();
  }
}
