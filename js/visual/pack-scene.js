import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { assetUrl } from '../assets.js';
import { getStickerImageUrl, getStickerRarity } from '../data.js';

const clamp = THREE.MathUtils.clamp;
const smooth = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

const RARITY_MATERIAL_PRESETS = {
  comun: { metalness: 0.08, roughness: 0.38, iridescence: 0, edge: '#e5e9e8' },
  era: { metalness: 0.24, roughness: 0.32, iridescence: 0.28, edge: '#b7c8d6' },
  rara: { metalness: 0.45, roughness: 0.26, iridescence: 0.55, edge: '#74acdf' },
  super_rara: { metalness: 0.52, roughness: 0.22, iridescence: 0.92, iridescenceIOR: 1.45, edge: '#c5c8ff' },
  ultra_rara: { metalness: 0.72, roughness: 0.22, clearcoat: 1.0, iridescence: 0.3, edge: '#e5c470' },
};

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar el arte'));
    img.src = url;
  });
}

function canvasTexture(draw, width = 768, height = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

async function packArtwork() {
  const logo = await loadImage(assetUrl('assets/logo.png'));
  return canvasTexture((ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#123d56');
    gradient.addColorStop(0.45, '#071e32');
    gradient.addColorStop(1, '#0c4b6b');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#79c5df24';
    ctx.lineWidth = 1.5;
    for (let i = -h; i < w + h; i += 23) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
    }

    ctx.fillStyle = '#b8e2ed';
    ctx.beginPath();
    ctx.moveTo(w * 0.94, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(w * 0.52, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#dfc88c';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 32, w - 68, h - 64);

    ctx.fillStyle = '#e0cf9b';
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('ASOCIACIÓN DE POKÉMON ARGENTINA', w / 2, 84);

    ctx.fillStyle = '#effaff';
    ctx.font = 'bold 92px Arial';
    ctx.fillText('APA', w / 2, 194);
    ctx.font = '24px Arial';
    ctx.fillText('W O R L D  C U P  2 0 2 6', w / 2, 239);

    const size = w * 0.82;
    ctx.drawImage(logo, (w - size) / 2, 258, size, (size * logo.height) / logo.width);

    ctx.fillStyle = '#f4e9ce';
    ctx.font = 'bold 28px Arial';
    ctx.fillText('UNA PASIÓN. UNA COLECCIÓN.', w / 2, 922);

    ctx.fillStyle = '#d7bd7d';
    ctx.fillRect(w / 2 - 94, 948, 188, 39);
    ctx.fillStyle = '#11273b';
    ctx.font = 'bold 22px Georgia';
    ctx.fillText('PAUANINI', w / 2, 975);
  });
}

function backArtwork() {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#0b2539';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#43809a66';
    for (let i = -h; i < w + h; i += 45) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
    }
    ctx.strokeStyle = '#c6af73';
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a4dcef';
    ctx.font = 'bold 145px Arial';
    ctx.fillText('APA', w / 2, h * 0.49);
    ctx.fillStyle = '#dbc68e';
    ctx.font = '30px Arial';
    ctx.fillText('★  ★  ★', w / 2, h * 0.57);
    ctx.fillStyle = '#deeaf0';
    ctx.font = '23px Arial';
    ctx.fillText('ARGENTINA · WCOP 2026', w / 2, h * 0.8);
    ctx.font = 'bold 24px Georgia';
    ctx.fillText('PAUANINI', w / 2, h * 0.88);
  });
}

function studio(host, { quality = 'auto' } = {}) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: quality !== 'low',
    powerPreference: 'low-power',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 'low' ? 1 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
  camera.position.set(0, 0, 7.4);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xd9f1ff, 0x203644, 3));
  const key = new THREE.DirectionalLight(0xc7ebff, 4);
  key.position.set(-3, 5, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffdfa0, 2.5);
  rim.position.set(4, 1, -2);
  scene.add(rim);

  host.append(renderer.domElement);

  const resize = new ResizeObserver(() => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  });
  resize.observe(host);

  let frame = 0;
  let disposed = false;
  let visible = true;
  let update = () => {};
  const startTime = performance.now();

  function loop(now) {
    frame = 0;
    if (disposed || document.hidden || !visible) return;
    update((now - startTime) / 1000);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  }
  function resume() {
    if (!frame && !disposed && visible && !document.hidden) frame = requestAnimationFrame(loop);
  }
  function visibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      resume();
    }
  }
  document.addEventListener('visibilitychange', visibility);

  const observer = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (!visible) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      resume();
    }
  });
  observer.observe(host);

  const lost = (event) => {
    event.preventDefault();
    host.dispatchEvent(new Event('scene-unavailable'));
  };
  renderer.domElement.addEventListener('webglcontextlost', lost);

  return {
    scene,
    camera,
    run(fn) {
      update = fn;
      resume();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      const materials = new Set();
      const geometries = new Set();
      const textures = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) {
          (Array.isArray(object.material) ? object.material : [object.material]).forEach((m) =>
            materials.add(m),
          );
        }
      });
      materials.forEach((m) => {
        Object.values(m).forEach((v) => {
          if (v?.isTexture) textures.add(v);
        });
        m.dispose();
      });
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      environment.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

function foil(map, extra = {}) {
  return new THREE.MeshPhysicalMaterial({
    map,
    metalness: 0.48,
    roughness: 0.31,
    clearcoat: 0.85,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.85,
    ...extra,
  });
}

export async function createPackScene(host, options = {}) {
  const artwork = await packArtwork();
  let view;
  try {
    view = studio(host, options);
  } catch (error) {
    artwork.dispose();
    throw error;
  }

  const group = new THREE.Group();
  const body = new THREE.Group();
  const strip = new THREE.Group();
  group.add(body, strip);
  view.scene.add(group);

  const geometry = new THREE.PlaneGeometry(2.35, 3.2, 48, 60);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const bulge = Math.cos((x / 2.35) * Math.PI) * Math.cos((y / 3.2) * Math.PI);
    positions.setZ(i, 0.075 + 0.14 * bulge + 0.012 * Math.sin(x * 35 + y * 8) * (1 - bulge));
  }
  geometry.computeVertexNormals();

  body.add(new THREE.Mesh(geometry, foil(artwork)));
  const back = new THREE.Mesh(geometry.clone(), foil(backArtwork()));
  back.rotation.y = Math.PI;
  body.add(back);
  body.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(2.33, 3.19, 0.13),
      new THREE.MeshStandardMaterial({ color: '#729caf', metalness: 0.7, roughness: 0.4 }),
    ),
  );

  const crimpTexture = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#bccdd1';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = '#547482';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = '#e8f4f6';
      ctx.fillRect(x + 3, 0, 2, h);
    }
  }, 512, 64);

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.19, 0.16), foil(crimpTexture, { metalness: 0.8 }));
  strip.add(top);
  strip.position.y = 1.68;

  const bottom = top.clone();
  bottom.position.y = -1.68;
  body.add(bottom);

  const tear = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 0.1, 30, 1),
    foil(null, { color: '#d2e9f0', side: THREE.DoubleSide }),
  );
  const tp = tear.geometry.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setY(i, tp.getY(i) + (i % 2 ? 0.028 : -0.016));
  tear.position.y = -0.12;
  strip.add(tear);

  const particleGeometry = new THREE.BufferGeometry();
  const points = new Float32Array(90 * 3);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = (Math.random() - 0.5) * 7;
    points[i + 1] = (Math.random() - 0.5) * 5;
    points[i + 2] = -1 - Math.random() * 2;
  }
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({ color: '#b7d8e8', size: 0.017, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  view.scene.add(particles);

  let pointer = { x: 0, y: 0 };
  let opening = null;
  let finished = false;
  let disposed = false;
  let deadline;

  const move = (event) => {
    const r = host.getBoundingClientRect();
    pointer.x = (event.clientX - r.left) / r.width - 0.5;
    pointer.y = (event.clientY - r.top) / r.height - 0.5;
  };
  const leave = () => {
    pointer = { x: 0, y: 0 };
  };
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerleave', leave);

  function finish() {
    clearTimeout(deadline);
    if (opening) {
      opening.resolve();
      opening = null;
    }
    finished = true;
    group.visible = false;
  }

  view.run((time) => {
    if (!opening && !finished) {
      group.rotation.y +=
        ((options.reducedMotion ? -0.14 : -0.14 + pointer.x * 0.8) - group.rotation.y) * 0.065;
      group.rotation.x += ((options.reducedMotion ? 0.02 : pointer.y * 0.3) - group.rotation.x) * 0.065;
      group.rotation.z = -0.065;
      group.position.y = options.reducedMotion ? 0 : Math.sin(time * 1.25) * 0.065;
    }
    if (!options.reducedMotion) particles.rotation.z = Math.sin(time * 0.1) * 0.1;
    if (opening) {
      const t = (performance.now() - opening.start) / 1000;
      const rip = smooth((t - 0.45) / 0.85);
      const drop = smooth((t - 1.45) / 1.15);
      group.rotation.y *= 0.94;
      group.rotation.z *= 0.94;
      group.position.z = smooth(t / 0.5) * 0.65;
      strip.position.x = rip * 1.8;
      strip.position.y = 1.68 + rip * 0.9 - drop * 4;
      strip.rotation.z = -rip * 0.9;
      strip.rotation.y = rip * 1.6;
      body.position.y = -drop * 6;
      body.rotation.z = drop * 0.16;
      if (t > 2.65) finish();
    }
  });

  return {
    open() {
      if (disposed || finished || options.reducedMotion) {
        finish();
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        opening = { start: performance.now(), resolve };
        deadline = setTimeout(finish, 2800);
      });
    },
    skip: finish,
    dispose() {
      disposed = true;
      finish();
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
      view.dispose();
    },
  };
}

export async function createCardScene(host, sticker, options = {}) {
  const art = await loadImage(getStickerImageUrl(sticker));
  const texture = new THREE.Texture(art);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  texture.anisotropy = 8;

  let view;
  try {
    view = studio(host, options);
  } catch (error) {
    texture.dispose();
    throw error;
  }

  const rarity = sticker.rarity || getStickerRarity(sticker);
  const preset = RARITY_MATERIAL_PRESETS[rarity] || RARITY_MATERIAL_PRESETS.comun;
  const material = foil(texture, {
    metalness: preset.metalness,
    roughness: preset.roughness,
    clearcoat: preset.clearcoat ?? 0.88,
    iridescence: preset.iridescence,
    iridescenceIOR: preset.iridescenceIOR ?? 1.3,
  });

  const card = new THREE.Group();
  view.scene.add(card);
  const width = 2.4;
  const height = (width * art.height) / art.width;

  const front = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  front.position.z = 0.026;
  card.add(front);

  const back = new THREE.Mesh(new THREE.PlaneGeometry(width, height), foil(backArtwork()));
  back.position.z = -0.026;
  back.rotation.y = Math.PI;
  card.add(back);

  card.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.045),
      new THREE.MeshStandardMaterial({ color: preset.edge, metalness: 0.38, roughness: 0.45 }),
    ),
  );

  let targetX = 0;
  let targetY = -0.12;
  let flipped = false;
  let drag = null;

  const down = (event) => {
    drag = { x: event.clientX, y: event.clientY, rotation: targetY };
    host.setPointerCapture(event.pointerId);
  };
  const move = (event) => {
    if (drag) {
      targetY = drag.rotation + (event.clientX - drag.x) * 0.012;
      targetX = clamp((event.clientY - drag.y) * 0.006, -0.5, 0.5);
    } else if (event.pointerType === 'mouse' && !options.reducedMotion) {
      const r = host.getBoundingClientRect();
      targetX = ((event.clientY - r.top) / r.height - 0.5) * 0.5;
      targetY = (flipped ? Math.PI : 0) + ((event.clientX - r.left) / r.width - 0.5) * 0.65;
    }
  };
  const up = () => {
    drag = null;
  };

  host.addEventListener('pointerdown', down);
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', up);
  host.addEventListener('pointercancel', up);

  view.run(() => {
    card.rotation.y += (targetY - card.rotation.y) * (options.reducedMotion ? 1 : 0.12);
    card.rotation.x += (targetX - card.rotation.x) * 0.12;
  });

  return {
    flip() {
      flipped = !flipped;
      targetY = flipped ? Math.PI : 0;
      targetX = 0;
    },
    dispose() {
      host.removeEventListener('pointerdown', down);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerup', up);
      host.removeEventListener('pointercancel', up);
      view.dispose();
    },
  };
}
