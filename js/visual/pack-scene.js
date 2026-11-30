import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { assetUrl } from '../assets.js';
import { getStickerImageUrl, getStickerRarity } from '../data.js';

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const smooth = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

// Matte-satin collector finishes: vivid artwork without mirror-like white glare
const RARITY_MATERIAL_PRESETS = {
  comun: {
    metalness: 0.02,
    roughness: 0.72,
    clearcoat: 0.04,
    clearcoatRoughness: 0.78,
    iridescence: 0,
    iridescenceIOR: 1.2,
    envMapIntensity: 0.14,
    edge: '#b8c8d4',
  },
  era: {
    metalness: 0.06,
    roughness: 0.64,
    clearcoat: 0.07,
    clearcoatRoughness: 0.68,
    iridescence: 0.1,
    iridescenceIOR: 1.24,
    envMapIntensity: 0.18,
    edge: '#8da6b8',
  },
  rara: {
    metalness: 0.11,
    roughness: 0.56,
    clearcoat: 0.1,
    clearcoatRoughness: 0.58,
    iridescence: 0.24,
    iridescenceIOR: 1.32,
    envMapIntensity: 0.21,
    edge: '#58b0de',
  },
  super_rara: {
    metalness: 0.14,
    roughness: 0.5,
    clearcoat: 0.13,
    clearcoatRoughness: 0.5,
    iridescence: 0.45,
    iridescenceIOR: 1.42,
    envMapIntensity: 0.24,
    edge: '#a296f8',
  },
  ultra_rara: {
    metalness: 0.17,
    roughness: 0.47,
    clearcoat: 0.15,
    clearcoatRoughness: 0.46,
    iridescence: 0.2,
    iridescenceIOR: 1.3,
    envMapIntensity: 0.26,
    edge: '#d2ad56',
  },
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

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function packArtwork() {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }
  const logo = await loadImage(assetUrl('assets/logo.png'));
  return canvasTexture((ctx, w, h) => {
    // Deep matte-navy base gradient
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#092234');
    gradient.addColorStop(0.48, '#0d3149');
    gradient.addColorStop(1, '#071b2a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Subtle Albiceleste side bands (rich mid-tones, never chalky white)
    ctx.fillStyle = 'rgba(116, 172, 223, 0.12)';
    ctx.fillRect(58, 0, 52, h);
    ctx.fillRect(w - 110, 0, 52, h);
    ctx.fillStyle = 'rgba(218, 236, 248, 0.05)';
    ctx.fillRect(110, 0, 26, h);
    ctx.fillRect(w - 136, 0, 26, h);

    // Subtle collector weave lines
    ctx.strokeStyle = 'rgba(125, 190, 224, 0.055)';
    ctx.lineWidth = 1.25;
    for (let i = -h; i < w + h; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
    }

    // Outer & inner brushed champagne-gold frames
    ctx.strokeStyle = '#c4ab6f';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 86, w - 64, h - 122);
    ctx.strokeStyle = 'rgba(196, 171, 111, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(42, 96, w - 84, h - 142);

    // Subtle top perforated tear seam guide
    ctx.save();
    ctx.strokeStyle = 'rgba(216, 192, 134, 0.58)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.moveTo(22, 54);
    ctx.lineTo(w - 22, 54);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(224, 202, 151, 0.78)';
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px Arial';
    ctx.fillText('▸ CORTAR AQUÍ', 34, 42);
    ctx.textAlign = 'right';
    ctx.fillText('WCOP 2026 ◂', w - 34, 42);

    // Header typography
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d3be88';
    ctx.font = 'bold 20px Arial';
    ctx.fillText('ASOCIACIÓN DE POKÉMON ARGENTINA', w / 2, 136);

    ctx.fillStyle = '#e4f1f8';
    ctx.font = 'bold 88px Arial';
    ctx.fillText('APA', w / 2, 232);

    ctx.fillStyle = '#8cc6e3';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('W O R L D  C U P  2 0 2 6', w / 2, 268);

    // Dark obsidian medallion behind logo so emblem stays crisp
    const cx = w / 2;
    const cy = 535;
    const halo = ctx.createRadialGradient(cx, cy, 40, cx, cy, 240);
    halo.addColorStop(0, 'rgba(6, 22, 34, 0.92)');
    halo.addColorStop(0.75, 'rgba(9, 32, 48, 0.55)');
    halo.addColorStop(1, 'rgba(9, 32, 48, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(196, 171, 111, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 212, 0, Math.PI * 2);
    ctx.stroke();

    const logoW = w * 0.72;
    const logoH = (logoW * logo.height) / logo.width;
    ctx.drawImage(logo, (w - logoW) / 2, cy - logoH / 2, logoW, logoH);

    // Footer slogan & badge
    ctx.fillStyle = '#ebdfc2';
    ctx.font = 'bold 26px Arial';
    ctx.fillText('UNA PASIÓN. UNA COLECCIÓN.', w / 2, 874);

    ctx.fillStyle = '#bfa468';
    drawRoundedRect(ctx, w / 2 - 98, 902, 196, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#0b1e2d';
    ctx.font = 'bold 18px "Silkscreen", "Courier New", monospace';
    ctx.fillText('PAUANINI', w / 2, 928);
  });
}

function packBackArtwork() {
  return canvasTexture((ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#071926');
    gradient.addColorStop(0.5, '#0b2538');
    gradient.addColorStop(1, '#061520');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Subtle heat-seal back seam shading drawn behind typography so text stays 100% legible
    ctx.fillStyle = 'rgba(4, 12, 19, 0.32)';
    ctx.fillRect(w / 2 - 18, 0, 36, h);
    ctx.fillStyle = 'rgba(130, 175, 200, 0.1)';
    ctx.fillRect(w / 2 - 1, 0, 2, h);

    ctx.strokeStyle = 'rgba(196, 171, 111, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(36, 46, w - 72, h - 92);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8cc6e3';
    ctx.font = 'bold 54px Arial';
    ctx.fillText('APA · WCOP 2026', w / 2, 190);

    ctx.fillStyle = '#d3be88';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('EDICIÓN OFICIAL DE COLECCIÓN', w / 2, 236);

    // Center info card
    ctx.fillStyle = 'rgba(7, 25, 38, 0.85)';
    drawRoundedRect(ctx, 118, 370, w - 236, 260, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(158, 216, 238, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#e4f1f8';
    ctx.font = 'bold 28px Arial';
    ctx.fillText('SOBRE COLECCIONABLE', w / 2, 438);
    ctx.fillStyle = '#9bb8c9';
    ctx.font = '22px Arial';
    ctx.fillText('Contiene 2 a 4 figuritas', w / 2, 490);
    ctx.fillText('5 acabados · 68 en el álbum', w / 2, 530);
    ctx.fillStyle = '#d3be88';
    ctx.font = '26px Arial';
    ctx.fillText('★   ★   ★', w / 2, 588);

    // Subtle decorative barcode bottom
    ctx.fillStyle = 'rgba(220, 234, 242, 0.72)';
    const startX = w / 2 - 90;
    for (let i = 0; i < 36; i++) {
      const bw = i % 3 === 0 ? 4 : i % 2 === 0 ? 2 : 3;
      ctx.fillRect(startX + i * 5, 790, bw, 56);
    }

    ctx.fillStyle = '#b4c9d6';
    ctx.font = 'bold 18px "Silkscreen", "Courier New", monospace';
    ctx.fillText('PAUANINI® ARGENTINA', w / 2, 910);
  });
}

function cardBackArtwork() {
  return canvasTexture((ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, h * 0.65);
    grad.addColorStop(0, '#13364c');
    grad.addColorStop(1, '#071926');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(120, 180, 210, 0.14)';
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
    }

    ctx.strokeStyle = '#bfa468';
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.strokeStyle = 'rgba(158, 216, 238, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 58, w - 116, h - 116);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8ccbe6';
    ctx.font = 'bold 142px Arial';
    ctx.fillText('APA', w / 2, h * 0.49);

    ctx.fillStyle = '#d3be88';
    ctx.font = '30px Arial';
    ctx.fillText('★  ★  ★', w / 2, h * 0.57);

    ctx.fillStyle = '#d3e3ec';
    ctx.font = '23px Arial';
    ctx.fillText('ARGENTINA · WCOP 2026', w / 2, h * 0.78);
    ctx.fillStyle = '#c4ab6f';
    ctx.font = 'bold 19px "Silkscreen", "Courier New", monospace';
    ctx.fillText('PAUANINI', w / 2, h * 0.87);
  });
}

function createCrimpTexture() {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#1b3141';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = '#0f202c';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = '#335368';
      ctx.fillRect(x + 3, 0, 2, h);
    }
  }, 512, 64);
}

function satinFoil(map, extra = {}) {
  return new THREE.MeshPhysicalMaterial({
    map,
    metalness: 0.14,
    roughness: 0.62,
    clearcoat: 0.08,
    clearcoatRoughness: 0.65,
    envMapIntensity: 0.22,
    ...extra,
  });
}

function buildCardMaterial(texture, preset) {
  return satinFoil(texture, {
    metalness: preset.metalness,
    roughness: preset.roughness,
    clearcoat: preset.clearcoat,
    clearcoatRoughness: preset.clearcoatRoughness,
    iridescence: preset.iridescence,
    iridescenceIOR: preset.iridescenceIOR,
    envMapIntensity: preset.envMapIntensity,
  });
}

function createCoverCardTexture(img, width = 768, height = 1024) {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#071926';
    ctx.fillRect(0, 0, w, h);
    const imgRatio = img.width / (img.height || 1);
    const boxRatio = w / h;
    let drawW = w;
    let drawH = h;
    let dx = 0;
    let dy = 0;
    if (imgRatio > boxRatio) {
      drawH = h;
      drawW = h * imgRatio;
      dx = (w - drawW) / 2;
    } else {
      drawW = w;
      drawH = w / imgRatio;
      dy = (h - drawH) / 2;
    }
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }, width, height);
}

function buildCardMesh(sticker, frontTexture, backTexture, targetWidth = 2.08) {
  const rarity = sticker.rarity || getStickerRarity(sticker);
  const preset = RARITY_MATERIAL_PRESETS[rarity] || RARITY_MATERIAL_PRESETS.comun;
  const height = targetWidth * (1024 / 765);

  const group = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(targetWidth, height), buildCardMaterial(frontTexture, preset));
  front.position.z = 0.025;
  group.add(front);

  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(targetWidth, height),
    satinFoil(backTexture, { roughness: 0.66, metalness: 0.08, envMapIntensity: 0.16 }),
  );
  back.position.z = -0.025;
  back.rotation.y = Math.PI;
  group.add(back);

  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(targetWidth, height, 0.044),
    new THREE.MeshStandardMaterial({ color: preset.edge, metalness: 0.34, roughness: 0.48 }),
  );
  group.add(edge);

  return { group, width: targetWidth, height, rarity };
}

function disposeObjectSubtree(root) {
  const materials = new Set();
  const geometries = new Set();
  const textures = new Set();
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      (Array.isArray(object.material) ? object.material : [object.material]).forEach((m) => materials.add(m));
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
  renderer.toneMappingExposure = 0.92;
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
  camera.position.set(0, 0, 7.4);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.16;
  room.dispose();
  pmrem.dispose();

  // Balanced low-glare studio lighting: crisp artwork with subtle edge dimensionality
  scene.add(new THREE.AmbientLight(0xe4eff8, 0.78));

  const key = new THREE.DirectionalLight(0xf6f9fc, 0.75);
  key.position.set(-5.2, 3.8, 4.5);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x82c7e6, 0.26);
  fill.position.set(5.2, -2.5, 3.5);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xe5c470, 0.48);
  rim.position.set(3.2, 2.8, -5.0);
  scene.add(rim);

  host.append(renderer.domElement);

  const applySize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = camera.aspect < 0.85 ? 8.3 : 7.4;
    camera.updateProjectionMatrix();
  };
  applySize();

  const resize = new ResizeObserver(applySize);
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
    renderNow() {
      if (!disposed) renderer.render(scene, camera);
    },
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
      disposeObjectSubtree(scene);
      environment.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export async function createPackScene(host, options = {}) {
  const artwork = await packArtwork();
  const packBack = packBackArtwork();
  const sharedCardBack = cardBackArtwork();
  let view;
  try {
    view = studio(host, options);
  } catch (error) {
    artwork.dispose();
    packBack.dispose();
    sharedCardBack.dispose();
    throw error;
  }

  const root = new THREE.Group();
  const packGroup = new THREE.Group();
  const body = new THREE.Group();
  const strip = new THREE.Group();
  const cardsGroup = new THREE.Group();
  cardsGroup.visible = false;
  packGroup.add(body, strip);
  root.add(cardsGroup, packGroup);
  view.scene.add(root);

  // Softly cushioned 3D pack faces (low ripple amplitude to avoid specular striping)
  const faceGeometry = new THREE.PlaneGeometry(2.35, 3.16, 44, 56);
  const pos = faceGeometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const bulge = Math.cos((x / 2.35) * Math.PI) * Math.cos((y / 3.16) * Math.PI);
    pos.setZ(i, 0.068 + 0.13 * bulge + 0.005 * Math.sin(x * 26 + y * 5) * (1 - bulge));
  }
  faceGeometry.computeVertexNormals();

  body.add(new THREE.Mesh(faceGeometry, satinFoil(artwork, { roughness: 0.64, metalness: 0.12 })));

  const backFace = new THREE.Mesh(
    faceGeometry.clone(),
    satinFoil(packBack, { roughness: 0.68, metalness: 0.1 }),
  );
  backFace.rotation.y = Math.PI;
  body.add(backFace);

  // Inner core + dark interior mouth visible as strip peels
  body.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(2.33, 3.14, 0.125),
      new THREE.MeshStandardMaterial({ color: '#132d3f', metalness: 0.3, roughness: 0.55 }),
    ),
  );
  const mouthCavity = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.08, 0.11),
    new THREE.MeshBasicMaterial({ color: '#030b12' }),
  );
  mouthCavity.position.set(0, 1.54, 0);
  body.add(mouthCavity);

  // Brushed dark-slate top & bottom crimps
  const crimpTexture = createCrimpTexture();
  const crimpMaterial = satinFoil(crimpTexture, {
    metalness: 0.34,
    roughness: 0.56,
    clearcoat: 0.08,
    envMapIntensity: 0.24,
  });
  const topCrimp = new THREE.Mesh(new THREE.BoxGeometry(2.39, 0.22, 0.155), crimpMaterial);
  strip.add(topCrimp);

  const bottomCrimp = new THREE.Mesh(new THREE.BoxGeometry(2.39, 0.22, 0.155), crimpMaterial);
  bottomCrimp.position.y = -1.66;
  body.add(bottomCrimp);

  // Zigzag foil collar at bottom of removable strip
  const tearEdge = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 0.085, 32, 1),
    new THREE.MeshStandardMaterial({
      color: '#2c4a5e',
      metalness: 0.28,
      roughness: 0.54,
      side: THREE.DoubleSide,
    }),
  );
  const tp = tearEdge.geometry.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    tp.setY(i, tp.getY(i) + (i % 2 ? 0.022 : -0.015));
  }
  tearEdge.position.y = -0.125;
  strip.add(tearEdge);

  // Subtle glowing slice tracer bar along the tear line during swipe-to-open
  const sliceTracerMat = new THREE.MeshBasicMaterial({
    color: '#9ed8ee',
    transparent: true,
    opacity: 0,
    depthTest: false,
  });
  const sliceTracer = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 0.032), sliceTracerMat);
  sliceTracer.position.set(0, 1.54, 0.24);
  packGroup.add(sliceTracer);

  strip.position.y = 1.66;

  // Ambient dust particles
  const particleGeometry = new THREE.BufferGeometry();
  const points = new Float32Array(70 * 3);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = (Math.random() - 0.5) * 7;
    points[i + 1] = (Math.random() - 0.5) * 5;
    points[i + 2] = -1.2 - Math.random() * 2;
  }
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({ color: '#9ed8ee', size: 0.014, transparent: true, opacity: 0.34, depthWrite: false }),
  );
  view.scene.add(particles);

  let phase = 'idle'; // idle | tearing | emerging | flipping | stack | done
  let canOpen = options.canOpen !== false;
  let disposed = false;

  // Pack inspection & manual tear state
  let packTargetRotX = 0.02;
  let packTargetRotY = -0.14;
  let tearProgress = 0;
  let tearTarget = 0;
  let tearDir = 1;
  let pointerHover = { x: 0, y: 0 };

  // Reveal animation state
  let phaseStart = 0;
  let revealDeadline = 0;
  let emergePromiseResolve = null;

  // Stack interaction state
  let cardEntries = [];
  let activeIndex = 0;
  let activeSwipeY = 0; // world units dragged up (>= 0)
  let stashingCard = null; // { index, startTime, fromY }
  let activeTilt = { x: 0, y: 0 };

  // Active pointer gesture state
  let drag = null;

  function getPackScreenBounds() {
    const rect = host.getBoundingClientRect();
    const corners = [
      new THREE.Vector3(-1.2, 1.82, 0.2),
      new THREE.Vector3(1.2, 1.82, 0.2),
      new THREE.Vector3(-1.2, -1.78, 0.2),
      new THREE.Vector3(1.2, -1.78, 0.2),
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    corners.forEach((v) => {
      v.applyMatrix4(packGroup.matrixWorld).project(view.camera);
      const sx = rect.left + (v.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-v.y * 0.5 + 0.5) * rect.height;
      minX = Math.min(minX, sx);
      maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy);
      maxY = Math.max(maxY, sy);
    });
    return { minX, maxX, minY, maxY, width: Math.max(80, maxX - minX), height: Math.max(120, maxY - minY) };
  }

  function isPointInTopTearZone(clientX, clientY) {
    if (!canOpen) return false;
    const b = getPackScreenBounds();
    const padX = 28;
    const zoneTop = b.minY - 24;
    const zoneBottom = b.minY + b.height * 0.34;
    return clientX >= b.minX - padX && clientX <= b.maxX + padX && clientY >= zoneTop && clientY <= zoneBottom;
  }

  const onPointerDown = (event) => {
    if (disposed || phase === 'done') return;
    if (phase === 'idle') {
      if (isPointInTopTearZone(event.clientX, event.clientY)) {
        const bounds = getPackScreenBounds();
        drag = {
          mode: 'tear',
          startX: event.clientX,
          startY: event.clientY,
          span: Math.max(bounds.width * 0.68, 90),
          committed: false,
        };
        host.setPointerCapture?.(event.pointerId);
        host.dataset.gesture = 'tear';
        return;
      }
      drag = {
        mode: 'rotate-pack',
        startX: event.clientX,
        startY: event.clientY,
        rotX: packTargetRotX,
        rotY: packTargetRotY,
      };
      host.setPointerCapture?.(event.pointerId);
      host.dataset.gesture = 'rotate';
    } else if (phase === 'stack' && !stashingCard && activeIndex < cardEntries.length) {
      drag = {
        mode: 'swipe-card',
        startX: event.clientX,
        startY: event.clientY,
        lastY: event.clientY,
        lastTime: performance.now(),
        vy: 0,
      };
      host.setPointerCapture?.(event.pointerId);
      host.dataset.gesture = 'swipe';
    }
  };

  const onPointerMove = (event) => {
    const r = host.getBoundingClientRect();
    if (r.width && r.height) {
      pointerHover.x = (event.clientX - r.left) / r.width - 0.5;
      pointerHover.y = (event.clientY - r.top) / r.height - 0.5;
    }

    if (!drag) {
      if (phase === 'idle' && canOpen) {
        host.dataset.hoverZone = isPointInTopTearZone(event.clientX, event.clientY) ? 'tear' : 'pack';
      } else {
        delete host.dataset.hoverZone;
      }
      if (phase === 'stack' && !stashingCard && event.pointerType === 'mouse' && !options.reducedMotion) {
        activeTilt.x = clamp(-pointerHover.y * 0.22, -0.18, 0.18);
        activeTilt.y = clamp(pointerHover.x * 0.28, -0.22, 0.22);
      }
      return;
    }

    if (drag.mode === 'tear' && phase === 'idle' && !drag.committed) {
      const dx = event.clientX - drag.startX;
      tearDir = dx >= 0 ? 1 : -1;
      const progress = clamp(Math.abs(dx) / drag.span, 0, 1);
      tearProgress = progress;
      tearTarget = progress;
      options.onPhaseChange?.('tearing', { progress });
      if (progress >= 0.58) {
        drag.committed = true;
        commitManualTear();
      }
    } else if (drag.mode === 'rotate-pack' && phase === 'idle') {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      packTargetRotY = drag.rotY + dx * 0.011;
      packTargetRotX = clamp(drag.rotX + dy * 0.007, -0.46, 0.46);
    } else if (drag.mode === 'swipe-card' && phase === 'stack' && !stashingCard) {
      const now = performance.now();
      const dt = Math.max(8, now - drag.lastTime);
      drag.vy = (event.clientY - drag.lastY) / dt;
      drag.lastY = event.clientY;
      drag.lastTime = now;

      const dy = event.clientY - drag.startY;
      const dx = event.clientX - drag.startX;
      const rectHeight = Math.max(r.height || 460, 280);
      const pxPerWorld = rectHeight / 4.2;
      activeSwipeY = dy < 0 ? clamp(-dy / pxPerWorld, 0, 3.2) : 0;
      activeTilt.y = clamp(dx * 0.002, -0.22, 0.22);
      activeTilt.x = clamp(-activeSwipeY * 0.07, -0.14, 0.12);
    }
  };

  const onPointerUp = (event) => {
    if (!drag) return;
    const ended = drag;
    drag = null;
    delete host.dataset.gesture;
    host.releasePointerCapture?.(event.pointerId);

    if (ended.mode === 'tear' && phase === 'idle' && !ended.committed) {
      const dx = event.clientX - ended.startX;
      const progress = clamp(Math.abs(dx) / ended.span, 0, 1);
      if (progress >= 0.45) {
        commitManualTear();
      } else {
        tearTarget = 0;
        options.onPhaseChange?.('idle', { progress: 0 });
      }
    } else if (ended.mode === 'rotate-pack' && phase === 'idle') {
      packTargetRotX = 0.02;
      packTargetRotY = -0.14;
    } else if (ended.mode === 'swipe-card' && phase === 'stack' && !stashingCard) {
      const dy = event.clientY - ended.startY;
      if (dy <= -68 || ended.vy <= -0.55) {
        stashCurrentCard();
      } else {
        activeSwipeY = 0;
        activeTilt = { x: 0, y: 0 };
      }
    }
  };

  const onPointerLeave = () => {
    pointerHover = { x: 0, y: 0 };
    delete host.dataset.hoverZone;
    if (!drag && phase === 'stack') {
      activeTilt = { x: 0, y: 0 };
    }
  };

  function commitManualTear() {
    if (phase !== 'idle' || !canOpen) return;
    options.onRequestOpen?.();
  }

  host.addEventListener('pointerdown', onPointerDown);
  host.addEventListener('pointermove', onPointerMove);
  host.addEventListener('pointerup', onPointerUp);
  host.addEventListener('pointercancel', onPointerUp);
  host.addEventListener('pointerleave', onPointerLeave);

  function clearStackMeshes() {
    for (const entry of cardEntries) {
      cardsGroup.remove(entry.mesh);
      disposeObjectSubtree(entry.mesh);
    }
    cardEntries = [];
    activeIndex = 0;
    activeSwipeY = 0;
    stashingCard = null;
  }

  function finishStackImmediate() {
    clearTimeout(revealDeadline);
    if (emergePromiseResolve) {
      emergePromiseResolve();
      emergePromiseResolve = null;
    }
    phase = 'done';
    packGroup.visible = false;
    cardsGroup.visible = false;
    options.onStackComplete?.();
  }

  function beginTear() {
    if (disposed || phase !== 'idle') return;
    phase = 'tearing';
    tearTarget = 1;
    phaseStart = performance.now();
    options.onPhaseChange?.('tearing', { progress: tearProgress });
  }

  function cancelTear() {
    if (disposed) return;
    clearTimeout(revealDeadline);
    phase = 'idle';
    tearTarget = 0;
    tearProgress = 0;
    packGroup.visible = true;
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    strip.visible = true;
    cardsGroup.visible = false;
    clearStackMeshes();
    options.onPhaseChange?.('idle', { progress: 0 });
  }

  async function revealStack(orderedStickers) {
    if (disposed) return;
    if (options.reducedMotion || !orderedStickers?.length) {
      finishStackImmediate();
      return;
    }

    const loaded = await Promise.all(
      orderedStickers.map(async (sticker) => {
        const img = await loadImage(getStickerImageUrl(sticker));
        const tex = createCoverCardTexture(img);
        return { sticker, tex };
      }),
    );

    if (disposed) {
      loaded.forEach((l) => l.tex.dispose());
      return;
    }

    clearStackMeshes();
    const total = loaded.length;
    cardEntries = loaded.map(({ sticker, tex }, idx) => {
      const built = buildCardMesh(sticker, tex, sharedCardBack, 2.08);
      const zPos = idx === 0 ? 0.06 : -idx * 0.14;
      built.group.position.set(0, -idx * 0.025, zPos);
      built.group.rotation.z = (idx % 2 ? 1 : -1) * idx * 0.01;
      cardsGroup.add(built.group);
      return {
        index: idx,
        sticker,
        mesh: built.group,
        restZ: zPos,
      };
    });

    // Stack begins inside pack showing APA card backs before sliding out and flipping
    cardsGroup.visible = true;
    cardsGroup.position.set(0, -0.55, 0.02);
    cardsGroup.rotation.set(0, Math.PI, 0);
    cardsGroup.scale.setScalar(0.84);

    phase = 'emerging';
    phaseStart = performance.now();
    options.onPhaseChange?.('emerging', { total });

    return new Promise((resolve) => {
      emergePromiseResolve = resolve;
      clearTimeout(revealDeadline);
      revealDeadline = setTimeout(() => {
        if (emergePromiseResolve) {
          emergePromiseResolve();
          emergePromiseResolve = null;
        }
        if (!disposed && phase !== 'stack' && phase !== 'done') {
          enterStackPhase();
        }
      }, 2800);
    });
  }

  function enterStackPhase() {
    clearTimeout(revealDeadline);
    if (emergePromiseResolve) {
      emergePromiseResolve();
      emergePromiseResolve = null;
    }
    phase = 'stack';
    packGroup.visible = false;
    cardsGroup.position.set(0, 0.02, 0.88);
    cardsGroup.rotation.set(0, 0, 0);
    cardsGroup.scale.setScalar(1);
    activeIndex = 0;
    activeSwipeY = 0;
    stashingCard = null;
    options.onPhaseChange?.('stack', { total: cardEntries.length });
    if (cardEntries[0]) {
      options.onActiveCardChange?.(0, cardEntries[0].sticker, cardEntries.length);
    }
  }

  function stashCurrentCard() {
    if (disposed || phase !== 'stack' || stashingCard || activeIndex >= cardEntries.length) return false;
    const activeMesh = cardEntries[activeIndex]?.mesh;
    stashingCard = {
      index: activeIndex,
      start: performance.now(),
      fromY: activeMesh ? activeMesh.position.y : activeSwipeY,
      fromZ: activeMesh ? activeMesh.position.z : 0.06,
    };
    activeSwipeY = 0;
    return true;
  }

  function applyStripTransform(p) {
    const k = smooth(p);
    strip.position.x = tearDir * k * 1.45;
    strip.position.y = 1.66 + k * 0.62;
    strip.position.z = k * 0.22;
    strip.rotation.z = -tearDir * k * 0.68;
    strip.rotation.y = tearDir * k * 0.95;
    strip.rotation.x = -k * 0.24;

    // Luminous slice indicator across seam while partially torn
    sliceTracerMat.opacity = p > 0.02 && p < 0.98 ? Math.sin(clamp(p, 0, 1) * Math.PI) * 0.85 : 0;
    sliceTracer.scale.x = clamp(p, 0.05, 1);
    sliceTracer.position.x = tearDir * (-1.15 + clamp(p, 0, 1) * 1.15);
  }

  view.run((time) => {
    if (!options.reducedMotion) {
      particles.rotation.z = Math.sin(time * 0.08) * 0.08;
    }

    if (phase === 'idle') {
      tearProgress = lerp(tearProgress, tearTarget, 0.22);
      applyStripTransform(tearProgress);

      if (drag?.mode === 'rotate-pack') {
        packGroup.rotation.y = lerp(packGroup.rotation.y, packTargetRotY, 0.18);
        packGroup.rotation.x = lerp(packGroup.rotation.x, packTargetRotX, 0.18);
      } else if (drag?.mode === 'tear') {
        packGroup.rotation.y = lerp(packGroup.rotation.y, -0.04, 0.16);
        packGroup.rotation.x = lerp(packGroup.rotation.x, 0.05, 0.16);
      } else {
        const hoverY = options.reducedMotion ? -0.14 : -0.14 + pointerHover.x * 0.55;
        const hoverX = options.reducedMotion ? 0.02 : 0.02 + pointerHover.y * 0.22;
        packGroup.rotation.y = lerp(packGroup.rotation.y, hoverY, 0.07);
        packGroup.rotation.x = lerp(packGroup.rotation.x, hoverX, 0.07);
      }
      packGroup.rotation.z = lerp(packGroup.rotation.z, -0.045, 0.08);
      packGroup.position.y = -0.12 + (options.reducedMotion ? 0 : Math.sin(time * 1.25) * 0.045);
      return;
    }

    if (phase === 'tearing') {
      tearProgress = lerp(tearProgress, 1, 0.18);
      applyStripTransform(tearProgress);
      packGroup.rotation.y = lerp(packGroup.rotation.y, 0, 0.12);
      packGroup.rotation.x = lerp(packGroup.rotation.x, 0.04, 0.12);
      packGroup.rotation.z = lerp(packGroup.rotation.z, 0, 0.12);
      packGroup.position.y = lerp(packGroup.position.y, 0, 0.12);
      packGroup.position.z = lerp(packGroup.position.z, 0.25, 0.1);
      return;
    }

    if (phase === 'emerging') {
      const elapsed = (performance.now() - phaseStart) / 1000;
      const stripFly = smooth(elapsed / 0.5);
      const slide = smooth(elapsed / 1.15);

      strip.position.y = 2.28 + stripFly * 2.8;
      strip.position.x = tearDir * (1.45 + stripFly * 1.6);
      strip.rotation.z = -tearDir * (0.68 + stripFly * 0.6);
      sliceTracerMat.opacity = 0;

      // Pack slides downward smoothly while cards emerge upward showing APA backs
      packGroup.rotation.y = lerp(packGroup.rotation.y, 0, 0.15);
      packGroup.rotation.z = lerp(packGroup.rotation.z, 0, 0.15);
      body.position.y = -slide * 7.2;
      body.rotation.z = slide * 0.08;
      body.rotation.x = slide * 0.12;
      if (slide > 0.96) packGroup.visible = false;

      cardsGroup.position.y = lerp(-0.55, 0.02, slide);
      cardsGroup.position.z = lerp(0.02, 0.88, slide);
      cardsGroup.scale.setScalar(lerp(0.84, 1.0, slide));

      if (elapsed >= 1.3) {
        phase = 'flipping';
        phaseStart = performance.now();
        options.onPhaseChange?.('flipping', { total: cardEntries.length });
      }
      return;
    }

    if (phase === 'flipping') {
      const elapsed = (performance.now() - phaseStart) / 1000;
      const flip = smooth(elapsed / 0.65);
      cardsGroup.rotation.y = Math.PI * (1 - flip);
      cardsGroup.position.z = 0.88 + Math.sin(flip * Math.PI) * 0.22;
      cardsGroup.scale.setScalar(1 + Math.sin(flip * Math.PI) * 0.04);

      if (elapsed >= 0.67) {
        enterStackPhase();
      }
      return;
    }

    if (phase === 'stack') {
      // Animate actively swiped / stashing card & smooth bring-forward of remaining cards
      const now = performance.now();
      if (stashingCard) {
        const p = clamp((now - stashingCard.start) / 340, 0, 1);
        const eased = p * p;
        const entry = cardEntries[stashingCard.index];
        if (entry) {
          entry.mesh.position.y = lerp(stashingCard.fromY, 6.4, eased);
          entry.mesh.position.z = lerp(stashingCard.fromZ, 0.85, eased);
          entry.mesh.rotation.x = lerp(0, -0.35, eased);
          entry.mesh.scale.setScalar(lerp(1, 0.78, eased));
        }
        if (p >= 1) {
          const stashedIdx = stashingCard.index;
          const stashedSticker = cardEntries[stashedIdx]?.sticker;
          if (cardEntries[stashedIdx]) cardEntries[stashedIdx].mesh.visible = false;
          stashingCard = null;
          activeIndex = stashedIdx + 1;
          options.onCardStashed?.(stashedIdx, stashedSticker);
          if (activeIndex < cardEntries.length) {
            options.onActiveCardChange?.(activeIndex, cardEntries[activeIndex].sticker, cardEntries.length);
          } else {
            finishStackImmediate();
            return;
          }
        }
      }

      for (let i = activeIndex; i < cardEntries.length; i++) {
        const entry = cardEntries[i];
        const offsetIndex = i - activeIndex;
        const pullBoost = offsetIndex === 1 && activeSwipeY > 0 ? clamp(activeSwipeY / 1.4, 0, 1) * 0.06 : 0;
        const targetZ = -offsetIndex * 0.14 + pullBoost;
        const targetScale = clamp(1 - offsetIndex * 0.03 + pullBoost * 0.35, 0.85, 1);

        if (i === activeIndex && !stashingCard) {
          const activeTargetZ = activeSwipeY > 0 ? 0.28 + activeSwipeY * 0.16 : 0.06;
          entry.mesh.position.y = lerp(entry.mesh.position.y, activeSwipeY, drag?.mode === 'swipe-card' ? 0.55 : 0.22);
          entry.mesh.position.z = lerp(entry.mesh.position.z, activeTargetZ, 0.28);
          entry.mesh.rotation.x = lerp(entry.mesh.rotation.x, activeTilt.x, 0.18);
          entry.mesh.rotation.y = lerp(entry.mesh.rotation.y, activeTilt.y, 0.18);
          entry.mesh.rotation.z = lerp(entry.mesh.rotation.z, 0, 0.18);
          entry.mesh.scale.setScalar(lerp(entry.mesh.scale.x, clamp(1 - activeSwipeY * 0.035, 0.88, 1), 0.25));
        } else if (!stashingCard || i !== stashingCard.index) {
          entry.mesh.position.y = lerp(entry.mesh.position.y, -offsetIndex * 0.025, 0.18);
          entry.mesh.position.z = lerp(entry.mesh.position.z, targetZ, 0.18);
          entry.mesh.scale.setScalar(lerp(entry.mesh.scale.x, targetScale, 0.18));
        }
      }
    }
  });

  return {
    setCanOpen(flag) {
      canOpen = Boolean(flag);
      if (!canOpen && phase === 'idle' && tearTarget < 0.45) {
        tearTarget = 0;
      }
    },
    beginTear,
    cancelTear,
    revealStack,
    stashCurrentCard,
    skip: finishStackImmediate,
    dispose() {
      disposed = true;
      clearTimeout(revealDeadline);
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerup', onPointerUp);
      host.removeEventListener('pointercancel', onPointerUp);
      host.removeEventListener('pointerleave', onPointerLeave);
      delete host.dataset.gesture;
      delete host.dataset.hoverZone;
      clearStackMeshes();
      view.dispose();
    },
  };
}

export async function createCardScene(host, sticker, options = {}) {
  const art = await loadImage(getStickerImageUrl(sticker));
  const texture = createCoverCardTexture(art);

  const backTexture = cardBackArtwork();
  let view;
  try {
    view = studio(host, options);
  } catch (error) {
    texture.dispose();
    backTexture.dispose();
    throw error;
  }

  const built = buildCardMesh(sticker, texture, backTexture, 2.38);
  const card = built.group;
  view.scene.add(card);

  let targetX = 0;
  let targetY = -0.1;
  let flipped = false;
  let drag = null;

  const down = (event) => {
    drag = { x: event.clientX, y: event.clientY, rotation: targetY };
    host.setPointerCapture?.(event.pointerId);
  };
  const move = (event) => {
    if (drag) {
      targetY = drag.rotation + (event.clientX - drag.x) * 0.012;
      targetX = clamp((event.clientY - drag.y) * 0.006, -0.5, 0.5);
    } else if (event.pointerType === 'mouse' && !options.reducedMotion) {
      const r = host.getBoundingClientRect();
      targetX = ((event.clientY - r.top) / r.height - 0.5) * 0.36;
      targetY = (flipped ? Math.PI : 0) + ((event.clientX - r.left) / r.width - 0.5) * 0.48;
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
