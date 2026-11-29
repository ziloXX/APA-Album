import { assetUrl } from '../assets.js';
import { RARITY_META, getStickerImageUrl } from '../data.js';
import { PackSession } from './pack-session.js';
import { inspectSticker, RARITY_LABELS } from './inspector.js';
import { playSound, setSound } from './sound.js';
import { getVisualQuality, setVisualQuality } from './preferences.js';

export function mountPackExperience(host, options) {
  let session = new PackSession();
  let scene = null;
  let disposed = false;
  let busy = false;
  let generation = 0;
  let sound = false;
  setSound(false);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  let receiptEvents = new AbortController();

  const scenarios = Array.isArray(options.scenarios) ? options.scenarios : null;
  const scenarioPickerHtml = scenarios
    ? `<div class="v-scenario-bar"><label for="v-scenario-select">Sobre de prueba</label><select id="v-scenario-select" class="v-scenario-select">${scenarios
        .map((s) => `<option value="${s.id}">${s.label}</option>`)
        .join('')}</select></div>`
    : '';

  host.classList.add('v-experience');
  host.innerHTML = [
    '<div class="v-workbench">',
    '<div class="v-stage-tools"><span class="v-edition"><i></i> COLECCIÓN WCOP 2026</span><div class="v-settings"><button type="button" class="v-sound" aria-pressed="false">Sonido: apagado</button><label>Calidad <select class="v-quality" aria-label="Calidad visual"><option value="auto">Alta</option><option value="low">Ligera</option><option value="flat">Sin 3D</option></select></label></div></div>',
    '<div class="v-pack-hero"><div class="v-pack-copy"><span class="v-eyebrow">EL EQUIPO. LA PASIÓN. TU ÁLBUM.</span><h1>La ilusión viene<br><em>en un sobre.</em></h1><p class="v-lead">Figuritas históricas y actuales de la Selección Argentina.<br>Abrí sobres en 3D, inspeccioná los acabados y completá el álbum.</p><div class="v-pack-details"><span>68 <small>FIGURITAS</small></span><span>5 <small>ACABADOS</small></span><span>9 <small>SECCIONES</small></span></div>',
    scenarioPickerHtml,
    '<div class="v-opening-actions"><button type="button" class="v-button v-button-gold v-open">Abrir sobre <span>↗</span></button><button type="button" class="v-button v-button-ghost v-skip" hidden>Saltar animación →</button></div><p class="v-open-note">Mové el cursor sobre el sobre y descubrí qué te toca.</p></div>',
    `<div class="v-pack-art"><div class="v-orbit v-orbit-one"></div><div class="v-orbit v-orbit-two"></div><span class="v-stage-year">20<br>26</span><div class="v-pack-shadow"></div><div class="v-pack-canvas"><div class="v-pack-fallback"><span>WORLD CUP 2026</span><b>APA</b><img src="${assetUrl('assets/logo.png')}" alt="Sobre Team Argentina"><small>UNA PASIÓN. UNA COLECCIÓN.</small><strong>PAUANINI</strong></div></div><span class="v-stage-caption"><i></i> TEAM ARGENTINA · EDICIÓN 2026</span></div></div>`,
    '<div class="v-results" hidden><div class="v-results-header"><div><span class="v-eyebrow">EL SOBRE ES TUYO</span><h2>Tus próximas historias.</h2><p class="v-result-status" role="status" aria-live="polite"></p></div><button type="button" class="v-button v-button-ghost v-reveal-all">Revelar todas ↗</button></div><div class="v-reveal-grid"></div><div class="v-result-actions"><button type="button" class="v-button v-button-gold v-paste" hidden>Pegar al álbum ↗</button><button type="button" class="v-button v-button-ghost v-again" hidden>Abrir otro sobre →</button></div></div>',
    '<p class="v-error" role="alert" hidden></p><div class="v-stage-footer"><span>★ &nbsp; ★ &nbsp; ★</span><span>ASOCIACIÓN DE POKÉMON ARGENTINA</span><span>PAUANINI®</span></div></div>',
  ].join('');

  const $ = (selector) => host.querySelector(selector);
  const hero = $('.v-pack-hero');
  const canvas = $('.v-pack-canvas');
  const fallback = $('.v-pack-fallback');
  const open = $('.v-open');
  const skip = $('.v-skip');
  const quality = $('.v-quality');
  const status = $('.v-result-status');
  const scenarioSelect = $('.v-scenario-select');
  quality.value = getVisualQuality();

  const on = (target, type, callback, signal = events.signal) =>
    target?.addEventListener(type, callback, { signal });

  function fail(error) {
    const errEl = $('.v-error');
    if (!errEl) return;
    errEl.textContent = error?.message || 'No se pudo abrir el sobre. Volvé a intentarlo.';
    errEl.hidden = false;
  }

  async function loadScene() {
    const ownGeneration = ++generation;
    scene?.dispose();
    scene = null;
    fallback.hidden = false;
    if (quality.value === 'flat' || disposed) return;
    try {
      const module = await import('./pack-scene.js');
      if (disposed || ownGeneration !== generation) return;
      const result = await module.createPackScene(canvas, {
        quality: quality.value,
        reducedMotion: reduced.matches,
      });
      if (disposed || ownGeneration !== generation) {
        result.dispose();
        return;
      }
      scene = result;
      fallback.hidden = true;
    } catch {
      if (!disposed && ownGeneration === generation) {
        $('.v-open-note').textContent = 'Vista simplificada. Podés abrir tu sobre igual.';
      }
    }
  }

  on(canvas, 'scene-unavailable', () => {
    scene?.dispose();
    scene = null;
    fallback.hidden = false;
  });

  on(quality, 'change', () => {
    if (!busy && session.state === 'ready') {
      setVisualQuality(quality.value);
      loadScene();
    }
  });

  on($('.v-sound'), 'click', () => {
    sound = !sound;
    setSound(sound);
    $('.v-sound').setAttribute('aria-pressed', String(sound));
    $('.v-sound').textContent = `Sonido: ${sound ? 'encendido' : 'apagado'}`;
    playSound();
  });

  on(skip, 'click', () => scene?.skip());

  on(open, 'click', async () => {
    if (busy || session.state !== 'ready') return;
    generation++;
    busy = true;
    open.disabled = true;
    quality.disabled = true;
    if (scenarioSelect) scenarioSelect.disabled = true;
    open.textContent = 'Preparando tu sobre…';
    $('.v-error').hidden = true;

    try {
      const scenarioId = scenarioSelect?.value || 'random';
      const receipt = await session.open(() => options.draw(scenarioId));
      if (disposed || !receipt) return;
      open.hidden = true;
      skip.hidden = false;
      hero.classList.add('is-opening');
      playSound('tear');
      if (scene) {
        await scene.open();
      } else if (!reduced.matches) {
        fallback.classList.add('is-opening');
        await new Promise((resolve) => setTimeout(resolve, 650));
      }
      if (disposed) return;
      scene?.dispose();
      scene = null;
      hero.hidden = true;
      skip.hidden = true;
      renderReceipt(receipt);
    } catch (error) {
      if (disposed) return;
      fail(error);
      open.hidden = false;
      open.textContent = 'Volver a intentar ↗';
      open.disabled = false;
      quality.disabled = false;
      if (scenarioSelect) scenarioSelect.disabled = false;
      if (!scene) loadScene();
    } finally {
      busy = false;
    }
  });

  function renderReceipt(receipt) {
    receiptEvents.abort();
    receiptEvents = new AbortController();
    $('.v-results').hidden = false;
    const grid = $('.v-reveal-grid');
    grid.innerHTML = '';
    grid.style.setProperty('--card-count', String(receipt.stickers.length));

    receipt.stickers.forEach((sticker, index) => {
      const item = document.createElement('div');
      item.className = 'v-reveal-item';
      item.dataset.rarity = sticker.rarity;

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'v-reveal-card';
      button.setAttribute('aria-label', `Revelar figurita ${index + 1}`);
      button.innerHTML =
        '<span class="v-card-turn"><span class="v-card-back"><small>COLECCIÓN OFICIAL</small><b>APA</b><span>★ ★ ★</span><small>ARGENTINA · 2026</small><i>TOCÁ PARA REVELAR</i></span><span class="v-card-front"><img alt=""><span class="v-card-foil"></span></span></span>';

      const img = button.querySelector('img');
      img.src = getStickerImageUrl(sticker);
      img.alt = '';

      const caption = document.createElement('div');
      caption.className = 'v-card-caption';
      caption.innerHTML = '<span class="v-rarity-label"></span><h3></h3><small></small>';
      caption.querySelector('.v-rarity-label').textContent = `FIGURITA ${String(index + 1).padStart(2, '0')}`;
      caption.querySelector('h3').textContent = '¿Quién será?';
      caption.querySelector('small').textContent = 'Dala vuelta para descubrirla';

      item.append(button, caption);
      grid.append(item);

      on(
        button,
        'click',
        () => {
          if (session.revealed.has(index)) {
            inspectSticker(sticker);
            return;
          }
          reveal(index);
        },
        receiptEvents.signal,
      );

      on(
        button,
        'pointermove',
        (event) => {
          if (reduced.matches || event.pointerType !== 'mouse') return;
          const r = button.getBoundingClientRect();
          button.style.setProperty('--rx', `${((event.clientY - r.top) / r.height - 0.5) * -10}deg`);
          button.style.setProperty('--ry', `${((event.clientX - r.left) / r.width - 0.5) * 12}deg`);
          button.style.setProperty('--shine', `${((event.clientX - r.left) / r.width) * 100}%`);
        },
        receiptEvents.signal,
      );

      on(
        button,
        'pointerleave',
        () => {
          button.style.setProperty('--rx', '0deg');
          button.style.setProperty('--ry', '0deg');
        },
        receiptEvents.signal,
      );
    });

    const prefix =
      receipt.type === 'chetado'
        ? '¡Sobre chetado! Te tocaron 4 figuritas. '
        : receipt.type === 'fallido'
          ? 'Sobre fallido: esta vez vinieron 2 figuritas. '
          : '';
    status.textContent = `${prefix}Tocá cada figurita para revelarla.`;
    $('.v-reveal-all').focus({ preventScroll: true });
  }

  function reveal(index) {
    if (!session.reveal(index)) return;
    const sticker = session.receipt.stickers[index];
    const item = $('.v-reveal-grid').children[index];
    const button = item.querySelector('button');

    item.classList.add('is-revealed');
    button.querySelector('img').alt = sticker.name;
    button.setAttribute('aria-label', `Inspeccionar ${sticker.name}`);
    item.querySelector('.v-rarity-label').textContent =
      RARITY_LABELS[sticker.rarity] || RARITY_META.comun.label;
    item.querySelector('h3').textContent = sticker.name;
    item.querySelector('.v-card-caption > small').textContent = sticker.isNew
      ? 'NUEVA EN TU COLECCIÓN'
      : 'REPETIDA · PARA TRADEAR O LICUAR';

    playSound(sticker.rarity === 'ultra_rara' ? 'gold' : 'reveal');
    const count = session.revealed.size;
    status.textContent = `${count} de ${session.receipt.stickers.length} reveladas. Tocá cualquier figurita abierta para girarla en 3D.`;

    if (session.state === 'complete') {
      $('.v-reveal-all').hidden = true;
      $('.v-again').hidden = !options.repeatable;
      $('.v-paste').hidden = !options.onPaste;
      if (options.onPaste) {
        const hasNew = session.receipt.stickers.some((s) => s.isNew);
        $('.v-paste').hidden = !hasNew;
        $('.v-paste').textContent = 'Pegar nuevas al álbum ↗';
      }
      options.onComplete?.(session.receipt);
      if (document.activeElement === $('.v-reveal-all')) {
        $('.v-reveal-card')?.focus({ preventScroll: true });
      }
    }
  }

  on($('.v-reveal-all'), 'click', () => {
    session.receipt?.stickers.forEach((_, index) => reveal(index));
  });

  on($('.v-paste'), 'click', async () => {
    if (busy || session.state !== 'complete' || !options.onPaste) return;
    busy = true;
    $('.v-again').disabled = true;
    const button = $('.v-paste');
    button.disabled = true;
    $('.v-error').hidden = true;
    try {
      const result = await options.onPaste(session.receipt);
      if (disposed) return;
      playSound('paste');
      $('.v-reveal-grid').classList.add('is-pasting');
      button.textContent = result?.length ? `${result.length} pegadas. ¡Vamos Argentina!` : 'Ya están en tu álbum';
    } catch (error) {
      if (!disposed) {
        fail(error);
        button.disabled = false;
      }
    } finally {
      busy = false;
      if (!disposed) $('.v-again').disabled = false;
    }
  });

  on($('.v-again'), 'click', () => {
    if (busy || session.state !== 'complete') return;
    session = new PackSession();
    hero.hidden = false;
    hero.classList.remove('is-opening');
    $('.v-results').hidden = true;
    $('.v-reveal-all').hidden = false;
    $('.v-paste').disabled = false;
    $('.v-reveal-grid').classList.remove('is-pasting');
    $('.v-error').hidden = true;
    open.hidden = false;
    open.disabled = false;
    open.textContent = 'Abrir sobre ↗';
    quality.disabled = false;
    if (scenarioSelect) scenarioSelect.disabled = false;
    fallback.classList.remove('is-opening');
    options.onReset?.();
    loadScene();
    open.focus({ preventScroll: true });
  });

  loadScene();

  return {
    dispose() {
      disposed = true;
      generation++;
      events.abort();
      receiptEvents.abort();
      scene?.dispose();
      scene = null;
    },
    get busy() {
      return busy;
    },
  };
}
