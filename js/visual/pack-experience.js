import { assetUrl } from '../assets.js';
import { RARITY_META, getStickerImageUrl } from '../data.js';
import { PackSession, orderPackForReveal } from './pack-session.js';
import { inspectSticker, RARITY_LABELS } from './inspector.js';
import { playSound, setSound } from './sound.js';
import { getVisualQuality, setVisualQuality } from './preferences.js';

function soundForRarity(rarity) {
  if (rarity === 'ultra_rara') return 'gold';
  if (rarity === 'super_rara') return 'holo';
  return 'reveal';
}

export function mountPackExperience(host, options) {
  let session = new PackSession();
  let scene = null;
  let disposed = false;
  let busy = false;
  let generation = 0;
  let sound = false;
  let canOpen = options.canOpen !== false;
  let completedFired = false;
  let currentPhase = 'idle';
  let activeStackController = null;
  setSound(false);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  let receiptEvents = new AbortController();
  let stackEvents = new AbortController();

  host.classList.add('v-experience');
  host.innerHTML = [
    '<div class="v-workbench">',
    '<div class="v-stage-tools"><span class="v-edition"><i></i> COLECCIÓN WCOP 2026</span><div class="v-settings"><button type="button" class="v-sound" aria-pressed="false">Sonido: apagado</button><label>Calidad <select class="v-quality" aria-label="Calidad visual"><option value="auto">Alta</option><option value="low">Ligera</option><option value="flat">Sin 3D</option></select></label></div></div>',
    '<div class="v-pack-hero">',
    '<div class="v-pack-copy"><span class="v-eyebrow">EL EQUIPO. LA PASIÓN. TU ÁLBUM.</span><h1>La ilusión viene<br><em>en un sobre.</em></h1><p class="v-lead">Figuritas históricas y actuales de la Selección Argentina.<br>Deslizá para cortar el sobre, mirá tus figuritas y guardalas una por una.</p><div class="v-pack-details"><span>68 <small>FIGURITAS</small></span><span>5 <small>ACABADOS</small></span><span>9 <small>SECCIONES</small></span></div>',
    '<div class="v-opening-actions"><button type="button" class="v-button v-button-gold v-open">Abrir sobre <span>↗</span></button></div><p class="v-open-note">Arrastrá el borde superior para cortar o girá el sobre para inspeccionarlo.</p></div>',
    `<div class="v-pack-art"><div class="v-orbit v-orbit-one"></div><div class="v-orbit v-orbit-two"></div><span class="v-stage-year">20<br>26</span><div class="v-pack-shadow"></div><span class="v-tear-cue" aria-hidden="true">✂ Deslizá arriba para abrir →</span><div class="v-pack-canvas"><div class="v-pack-fallback"><span>WORLD CUP 2026</span><b>APA</b><img src="${assetUrl('assets/logo.png')}" alt="Sobre Team Argentina"><small>UNA PASIÓN. UNA COLECCIÓN.</small><strong>PAUANINI</strong></div></div><div class="v-stack-fallback" hidden></div><div class="v-stack-hud" hidden><div class="v-stack-meta"><span class="v-stack-rarity"></span><strong class="v-stack-name"></strong><span class="v-stack-badge"></span><small class="v-stack-counter"></small></div><div class="v-stack-actions"><button type="button" class="v-button v-button-gold v-stash-next" hidden>Guardar y ver siguiente ↑</button><button type="button" class="v-button v-button-ghost v-skip">Saltar animación →</button></div></div><span class="v-stage-caption"><i></i> TEAM ARGENTINA · EDICIÓN 2026</span></div></div>`,
    '<div class="v-results" hidden><div class="v-results-header"><div><span class="v-eyebrow">EL SOBRE ES TUYO</span><h2>Tus figuritas del sobre.</h2><p class="v-result-status" role="status" aria-live="polite"></p></div></div><div class="v-reveal-grid"></div><div class="v-result-actions"><button type="button" class="v-button v-button-gold v-paste" hidden>Pegar nuevas al álbum ↗</button><button type="button" class="v-button v-button-ghost v-again" hidden>Abrir otro sobre →</button></div></div>',
    '<p class="v-error" role="alert" hidden></p><div class="v-stage-footer"><span>★ &nbsp; ★ &nbsp; ★</span><span>ASOCIACIÓN DE POKÉMON ARGENTINA</span><span>PAUANINI®</span></div></div>',
  ].join('');

  const $ = (selector) => host.querySelector(selector);
  const hero = $('.v-pack-hero');
  const canvas = $('.v-pack-canvas');
  const fallback = $('.v-pack-fallback');
  const stackFallback = $('.v-stack-fallback');
  const stackHud = $('.v-stack-hud');
  const tearCue = $('.v-tear-cue');
  const open = $('.v-open');
  const stashNext = $('.v-stash-next');
  const skip = $('.v-skip');
  const quality = $('.v-quality');
  const status = $('.v-result-status');
  quality.value = getVisualQuality();

  const on = (target, type, callback, signal = events.signal) =>
    target?.addEventListener(type, callback, { signal });

  function fail(error) {
    const errEl = $('.v-error');
    if (!errEl) return;
    errEl.textContent = error?.message || 'No se pudo abrir el sobre. Volvé a intentarlo.';
    errEl.hidden = false;
  }

  function updateTearCue() {
    if (!tearCue) return;
    const show = canOpen && !busy && currentPhase === 'idle' && session.state === 'ready' && Boolean(scene);
    tearCue.hidden = !show;
  }

  function updateStackHudCard(index, sticker, total) {
    if (!sticker || !stackHud) return;
    const rarity = sticker.rarity || 'comun';
    const meta = RARITY_META[rarity] || RARITY_META.comun;
    const rarityEl = $('.v-stack-rarity');
    const nameEl = $('.v-stack-name');
    const badgeEl = $('.v-stack-badge');
    const counterEl = $('.v-stack-counter');

    if (rarityEl) {
      rarityEl.textContent = RARITY_LABELS[rarity] || meta.label;
      rarityEl.style.color = meta.accent;
    }
    if (nameEl) nameEl.textContent = sticker.name;
    if (badgeEl) {
      badgeEl.textContent = sticker.isNew ? 'NUEVA' : 'REPETIDA';
      badgeEl.className = `v-stack-badge ${sticker.isNew ? 'is-new' : 'is-repeated'}`;
    }
    if (counterEl) {
      counterEl.textContent = `${index + 1} de ${total} · Deslizá hacia arriba para guardar`;
    }
    if (stashNext) {
      stashNext.hidden = false;
      stashNext.textContent =
        index + 1 >= total ? 'Guardar y ver resumen ↑' : 'Guardar y ver siguiente ↑';
    }
    if (skip) skip.textContent = 'Saltar al resumen →';
  }

  function completeAndShowSummary(receipt) {
    if (disposed || !receipt) return;
    stackEvents.abort();
    activeStackController = null;
    session.revealAll();
    scene?.dispose();
    scene = null;
    hero.hidden = true;
    hero.classList.remove('is-opening', 'is-stage-focused');
    stackHud.hidden = true;
    stackFallback.hidden = true;
    stackFallback.innerHTML = '';
    currentPhase = 'done';
    renderReceipt(receipt);
  }

  function startFallbackStack(receipt) {
    stackEvents.abort();
    stackEvents = new AbortController();
    currentPhase = 'stack';
    const ordered = receipt.stickers;
    let activeIdx = 0;

    stackFallback.hidden = false;
    stackFallback.innerHTML = '';
    stackHud.hidden = false;
    skip.hidden = false;

    const cards = ordered.map((sticker, idx) => {
      const cardEl = document.createElement('button');
      cardEl.type = 'button';
      cardEl.className = 'v-stack-card';
      cardEl.dataset.rarity = sticker.rarity;
      cardEl.style.setProperty('--stack-i', String(idx));
      cardEl.style.zIndex = String(ordered.length - idx);
      cardEl.setAttribute('aria-label', `${sticker.name} — deslizá o presioná para guardar`);
      cardEl.innerHTML = `<span class="v-stack-card-front"><img src="${getStickerImageUrl(sticker)}" alt="${sticker.name}"><span class="v-card-foil"></span></span>`;
      stackFallback.append(cardEl);
      return cardEl;
    });

    function syncStackPositions() {
      cards.forEach((el, idx) => {
        const offset = idx - activeIdx;
        el.classList.toggle('is-active', offset === 0);
        el.classList.toggle('is-stashed', idx < activeIdx);
        el.style.setProperty('--stack-offset', String(Math.max(0, offset)));
        if (offset >= 0) {
          el.style.zIndex = String(ordered.length - offset);
        }
      });
      const current = ordered[activeIdx];
      if (current) {
        updateStackHudCard(activeIdx, current, ordered.length);
        playSound(soundForRarity(current.rarity));
      }
    }

    function stashOne() {
      if (disposed || activeIdx >= ordered.length) return;
      const doneIdx = activeIdx;
      const cardEl = cards[doneIdx];
      session.reveal(doneIdx);
      playSound('swipe');
      cardEl.style.removeProperty('--drag-y');
      cardEl.classList.add('is-stashing');
      activeIdx++;

      if (activeIdx >= ordered.length) {
        if (reduced.matches) {
          completeAndShowSummary(receipt);
        } else {
          setTimeout(() => completeAndShowSummary(receipt), 240);
        }
      } else {
        syncStackPositions();
      }
    }

    let swipe = null;
    on(
      stackFallback,
      'pointerdown',
      (event) => {
        const activeEl = cards[activeIdx];
        if (!activeEl || activeIdx >= ordered.length) return;
        swipe = { startY: event.clientY, el: activeEl };
        activeEl.setPointerCapture?.(event.pointerId);
      },
      stackEvents.signal,
    );
    on(
      stackFallback,
      'pointermove',
      (event) => {
        if (!swipe) return;
        const dy = event.clientY - swipe.startY;
        if (dy < 0) swipe.el.style.setProperty('--drag-y', `${Math.max(dy, -180)}px`);
      },
      stackEvents.signal,
    );
    on(
      stackFallback,
      'pointerup',
      (event) => {
        if (!swipe) return;
        const dy = event.clientY - swipe.startY;
        swipe.el.style.removeProperty('--drag-y');
        swipe.el.releasePointerCapture?.(event.pointerId);
        swipe = null;
        if (dy <= -60) stashOne();
      },
      stackEvents.signal,
    );
    on(
      stackFallback,
      'pointercancel',
      () => {
        if (swipe) swipe.el.style.removeProperty('--drag-y');
        swipe = null;
      },
      stackEvents.signal,
    );

    activeStackController = {
      stash: stashOne,
      skip: () => completeAndShowSummary(receipt),
    };

    syncStackPositions();
  }

  async function handleOpenPack() {
    if (busy || !canOpen || session.state !== 'ready') return;
    generation++;
    busy = true;
    open.disabled = true;
    quality.disabled = true;
    $('.v-error').hidden = true;
    currentPhase = 'tearing';
    updateTearCue();

    try {
      hero.classList.add('is-opening', 'is-stage-focused');
      stackHud.hidden = false;
      stashNext.hidden = true;
      skip.hidden = true;
      skip.textContent = 'Saltar animación →';
      $('.v-stack-rarity').textContent = 'SOBRE WCOP 2026';
      $('.v-stack-name').textContent = 'Abriendo tu sobre…';
      $('.v-stack-badge').textContent = '';
      $('.v-stack-badge').className = 'v-stack-badge';
      $('.v-stack-counter').textContent = '';

      scene?.beginTear();
      playSound('tear');

      const receipt = await session.open(() => options.draw());
      if (disposed || !receipt) return;
      receipt.stickers = orderPackForReveal(receipt.stickers);

      if (scene && !reduced.matches) {
        skip.hidden = false;
        activeStackController = {
          stash: () => {
            playSound('swipe');
            scene?.stashCurrentCard();
          },
          skip: () => scene?.skip(),
        };
        await scene.revealStack(receipt.stickers);
        if (disposed || !scene) return;
      } else {
        if (!reduced.matches) {
          skip.hidden = false;
          fallback.classList.add('is-opening');
          await new Promise((resolve) => setTimeout(resolve, 420));
        }
        if (disposed) return;
        fallback.hidden = true;
        startFallbackStack(receipt);
      }
    } catch (error) {
      if (disposed) return;
      scene?.cancelTear();
      hero.classList.remove('is-opening', 'is-stage-focused');
      stackHud.hidden = true;
      stackFallback.hidden = true;
      currentPhase = 'idle';
      fail(error);
      open.disabled = !canOpen;
      quality.disabled = false;
      updateTearCue();
      if (!scene) loadScene();
    } finally {
      busy = false;
    }
  }

  async function loadScene() {
    const ownGeneration = ++generation;
    scene?.dispose();
    scene = null;
    currentPhase = 'idle';
    fallback.hidden = false;
    updateTearCue();
    if (quality.value === 'flat' || disposed) return;
    try {
      const module = await import('./pack-scene.js');
      if (disposed || ownGeneration !== generation) return;
      const result = await module.createPackScene(canvas, {
        quality: quality.value,
        reducedMotion: reduced.matches,
        canOpen,
        onRequestOpen: () => handleOpenPack(),
        onPhaseChange: (nextPhase) => {
          currentPhase = nextPhase;
          updateTearCue();
          if (nextPhase === 'emerging') {
            $('.v-stack-name').textContent = 'Preparando tus figuritas…';
          } else if (nextPhase === 'flipping') {
            $('.v-stack-name').textContent = '¡Descubriendo el sobre!';
          }
        },
        onActiveCardChange: (index, sticker, total) => {
          updateStackHudCard(index, sticker, total);
          playSound(soundForRarity(sticker.rarity));
        },
        onCardStashed: (index) => {
          session.reveal(index);
          playSound('swipe');
        },
        onStackComplete: () => {
          if (session.receipt) completeAndShowSummary(session.receipt);
        },
      });
      if (disposed || ownGeneration !== generation) {
        result.dispose();
        return;
      }
      scene = result;
      fallback.hidden = true;
      updateTearCue();
    } catch {
      if (!disposed && ownGeneration === generation) {
        $('.v-open-note').textContent = 'Vista simplificada. Podés abrir tu sobre igual.';
        updateTearCue();
      }
    }
  }

  on(canvas, 'scene-unavailable', () => {
    scene?.dispose();
    scene = null;
    fallback.hidden = false;
    updateTearCue();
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

  on(open, 'click', () => handleOpenPack());
  on(stashNext, 'click', () => activeStackController?.stash());
  on(skip, 'click', () => {
    if (activeStackController) {
      activeStackController.skip();
    } else if (scene) {
      scene.skip();
    } else if (session.receipt) {
      completeAndShowSummary(session.receipt);
    }
  });

  on(document, 'keydown', (event) => {
    if (disposed || currentPhase !== 'stack' || !activeStackController) return;
    if (event.target?.tagName === 'INPUT' || event.target?.tagName === 'TEXTAREA') return;
    if (event.key === 'ArrowUp' || event.key === ' ') {
      event.preventDefault();
      activeStackController.stash();
    }
  });

  function renderReceipt(receipt) {
    receiptEvents.abort();
    receiptEvents = new AbortController();
    $('.v-results').hidden = false;
    const grid = $('.v-reveal-grid');
    grid.innerHTML = '';
    grid.style.setProperty('--card-count', String(receipt.stickers.length));

    receipt.stickers.forEach((sticker) => {
      const item = document.createElement('div');
      item.className = 'v-reveal-item is-revealed';
      item.dataset.rarity = sticker.rarity;

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'v-reveal-card';
      button.setAttribute('aria-label', `Inspeccionar ${sticker.name}`);
      button.innerHTML =
        '<span class="v-card-turn"><span class="v-card-back"><small>COLECCIÓN OFICIAL</small><b>APA</b><span>★ ★ ★</span><small>ARGENTINA · 2026</small></span><span class="v-card-front"><img alt=""><span class="v-card-foil"></span></span></span>';

      const img = button.querySelector('img');
      img.src = getStickerImageUrl(sticker);
      img.alt = sticker.name;

      const caption = document.createElement('div');
      caption.className = 'v-card-caption';
      caption.innerHTML = '<span class="v-rarity-label"></span><h3></h3><small></small>';
      caption.querySelector('.v-rarity-label').textContent =
        RARITY_LABELS[sticker.rarity] || RARITY_META.comun.label;
      caption.querySelector('h3').textContent = sticker.name;
      caption.querySelector('small').textContent = sticker.isNew
        ? 'NUEVA EN TU COLECCIÓN'
        : 'REPETIDA · PARA TRADEAR O LICUAR';

      item.append(button, caption);
      grid.append(item);

      on(button, 'click', () => inspectSticker(sticker), receiptEvents.signal);

      on(
        button,
        'pointermove',
        (event) => {
          if (reduced.matches || event.pointerType !== 'mouse') return;
          const r = button.getBoundingClientRect();
          button.style.setProperty('--rx', `${((event.clientY - r.top) / r.height - 0.5) * -8}deg`);
          button.style.setProperty('--ry', `${((event.clientX - r.left) / r.width - 0.5) * 10}deg`);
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
    status.textContent = `${prefix}Tocá cualquier figurita para girarla e inspeccionarla en 3D.`;

    if (!completedFired) {
      completedFired = true;
      const pasteBtn = $('.v-paste');
      const againBtn = $('.v-again');
      againBtn.hidden = !options.repeatable;
      if (options.onPaste) {
        const hasNew = receipt.stickers.some((s) => s.isNew);
        pasteBtn.hidden = !hasNew;
        pasteBtn.textContent = 'Pegar nuevas al álbum ↗';
      } else {
        pasteBtn.hidden = true;
      }
      options.onComplete?.(receipt);
    }

    (host.querySelector('.v-paste:not([hidden]), .v-again:not([hidden]), .v-reveal-card'))?.focus({
      preventScroll: true,
    });
  }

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
    completedFired = false;
    activeStackController = null;
    currentPhase = 'idle';
    hero.hidden = false;
    hero.classList.remove('is-opening', 'is-stage-focused');
    stackHud.hidden = true;
    stackFallback.hidden = true;
    stackFallback.innerHTML = '';
    $('.v-results').hidden = true;
    $('.v-paste').disabled = false;
    $('.v-reveal-grid').classList.remove('is-pasting');
    $('.v-error').hidden = true;
    open.disabled = !canOpen;
    quality.disabled = false;
    fallback.classList.remove('is-opening');
    options.onReset?.();
    loadScene();
    open.focus({ preventScroll: true });
  });

  loadScene();

  return {
    setCanOpen(flag) {
      canOpen = Boolean(flag);
      scene?.setCanOpen(canOpen);
      updateTearCue();
    },
    dispose() {
      disposed = true;
      generation++;
      events.abort();
      receiptEvents.abort();
      stackEvents.abort();
      scene?.dispose();
      scene = null;
    },
    get busy() {
      return busy;
    },
  };
}
