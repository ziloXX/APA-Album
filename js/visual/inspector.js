import { CATEGORIES, RARITY_META, getStickerImageUrl, getStickerRarity } from '../data.js';
import { getVisualQuality } from './preferences.js';

export const RARITY_LABELS = Object.fromEntries(
  Object.entries(RARITY_META).map(([k, v]) => [k, v.label]),
);

let closeCurrent = null;

export function inspectSticker(sticker) {
  if (!sticker) return;
  closeCurrent?.();

  const previousFocus = document.activeElement;
  const rarity = sticker.rarity || getStickerRarity(sticker);
  const categoryLabel = CATEGORIES[sticker.category] || 'COLECCIÓN';
  const numLabel = sticker.number ? `#${String(sticker.number).padStart(2, '0')}` : '';

  const dialog = document.createElement('dialog');
  dialog.className = 'v-inspector';
  dialog.setAttribute('aria-labelledby', 'inspector-name');
  dialog.innerHTML = [
    '<button class="v-close" aria-label="Cerrar visor">×</button>',
    '<div class="v-inspector-stage">',
    '<div class="v-card-fallback">',
    '<img alt="">',
    '<div class="v-card-back"><b>APA</b><span>★ ★ ★</span><small>ARGENTINA · 2026</small></div>',
    '</div>',
    '</div>',
    '<div class="v-inspector-meta">',
    '<div class="v-inspector-pills"><span class="v-eyebrow"></span><span class="v-inspector-cat"></span></div>',
    '<h2 id="inspector-name"></h2>',
    '<p class="v-inspector-description"></p>',
    '<button class="v-button v-button-ghost v-flip">Ver reverso ↻</button>',
    '<p class="v-hint">Arrastrá para girar · Esc para cerrar</p>',
    '</div>',
  ].join('');

  dialog.dataset.rarity = rarity;
  dialog.querySelector('.v-eyebrow').textContent = RARITY_LABELS[rarity] || RARITY_META.comun.label;
  dialog.querySelector('.v-inspector-cat').textContent = `${numLabel} · ${categoryLabel}`.replace(/^ · /, '');
  dialog.querySelector('h2').textContent = sticker.name;
  dialog.querySelector('.v-inspector-description').textContent = sticker.description || sticker.tier || '';

  const fallback = dialog.querySelector('.v-card-fallback');
  const imgUrl = getStickerImageUrl(sticker);
  fallback.querySelector('img').src = imgUrl;
  fallback.querySelector('img').alt = sticker.name;

  document.body.append(dialog);
  const overflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  let closed = false;
  let scene = null;
  let flipped = false;

  function close() {
    if (closed) return;
    closed = true;
    scene?.dispose();
    dialog.close();
    dialog.remove();
    document.body.style.overflow = overflow;
    previousFocus?.focus?.();
    if (closeCurrent === close) closeCurrent = null;
  }

  closeCurrent = close;
  dialog.querySelector('.v-close').onclick = close;
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  const flip = dialog.querySelector('.v-flip');
  flip.onclick = () => {
    flipped = !flipped;
    scene?.flip();
    fallback.classList.toggle('is-flipped', flipped);
    flip.textContent = flipped ? 'Ver frente ↻' : 'Ver reverso ↻';
  };

  const host = dialog.querySelector('.v-inspector-stage');
  host.addEventListener('scene-unavailable', () => {
    scene?.dispose();
    scene = null;
    fallback.hidden = false;
    dialog.querySelector('.v-hint').textContent = 'Vista simplificada · Usá el botón para girar';
  });

  dialog.showModal();
  const quality = getVisualQuality();
  if (quality === 'flat') {
    dialog.querySelector('.v-hint').textContent = 'Vista simplificada · Usá el botón para girar';
    return;
  }

  import('./pack-scene.js')
    .then((m) =>
      closed
        ? null
        : m.createCardScene(host, sticker, {
            quality,
            reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
          }),
    )
    .then((result) => {
      if (!result) return;
      if (closed) return result.dispose();
      scene = result;
      fallback.hidden = true;
      if (flipped) scene.flip();
    })
    .catch(() => {
      if (!closed) dialog.querySelector('.v-hint').textContent = 'Vista simplificada · Usá el botón para girar';
    });
}
