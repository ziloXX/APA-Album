// Punto de entrada SPA: enrutado de 4 vistas, barra superior e hidratación de estado
import { STICKERS } from './data.js';
import { initAuth, getCurrentUser, onUserChange } from './auth.js';
import { initAlbum } from './album.js';
import { initSobres, disposeSobres } from './sobres.js';
import { initTradeos } from './tradeos.js';
import { renderLeaderboard } from './leaderboard.js';
import { getAlbum } from './store.js';

let currentPage = 'sobres';

export function showPage(pageName) {
  if (pageName !== 'sobres') disposeSobres();

  document.querySelectorAll('.page').forEach((p) => p.classList.add('hidden'));
  document.querySelectorAll('.nav-link').forEach((l) => l.classList.remove('active'));

  const page = document.getElementById(`page-${pageName}`);
  const link = document.querySelector(`.nav-link[data-page="${pageName}"]`);
  if (page) {
    page.classList.remove('hidden');
    page.classList.add('page-enter');
    setTimeout(() => page.classList.remove('page-enter'), 350);
  }
  if (link) link.classList.add('active');

  currentPage = pageName;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (pageName === 'sobres') initSobres();
  if (pageName === 'album') initAlbum();
  if (pageName === 'tradeos') initTradeos();
  if (pageName === 'leaderboard') renderLeaderboard();
}

async function syncNavProgress() {
  const user = getCurrentUser();
  const badge = document.getElementById('nav-progress');
  if (!user || !badge) return;
  try {
    const pasted = await getAlbum(user.uid);
    badge.textContent = `${pasted.length} / ${STICKERS.length}`;
  } catch {
    // noop
  }
}

function showAuth() {
  disposeSobres();
  document.querySelectorAll('.page').forEach((p) => p.classList.add('hidden'));
  document.getElementById('page-auth')?.classList.remove('hidden');
  document.getElementById('main-nav')?.classList.add('hidden');
}

function showApp() {
  document.getElementById('page-auth')?.classList.add('hidden');
  document.getElementById('main-nav')?.classList.remove('hidden');

  const urlParams = new URLSearchParams(window.location.search);
  showPage(urlParams.has('viewUserId') ? 'album' : currentPage);
  syncNavProgress();
}

function initNavigation() {
  document.querySelectorAll('.nav-link, .nav-brand').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      const urlParams = new URLSearchParams(window.location.search);
      const viewingOther = urlParams.has('viewUserId');
      if (viewingOther) {
        const url = new URL(window.location.href);
        url.searchParams.delete('viewUserId');
        window.history.replaceState({}, '', url);
      }
      if (page && (page !== currentPage || viewingOther)) {
        showPage(page);
      }
    });
  });
}

function initAuthTabs() {
  const tabs = document.querySelectorAll('.auth-tab');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const isLogin = tab.dataset.tab === 'login';
      document.getElementById('form-login')?.classList.toggle('hidden', !isLogin);
      document.getElementById('form-register')?.classList.toggle('hidden', isLogin);
    });
  });
}

function init() {
  initNavigation();
  initAuthTabs();
  window.addEventListener('apa:state-changed', syncNavProgress);

  onUserChange((user) => {
    if (user) {
      const nameEl = document.getElementById('nav-username');
      const avatarEl = document.getElementById('nav-user-avatar');
      if (nameEl) nameEl.textContent = user.username || 'Coleccionista';
      if (avatarEl) {
        if (user.photoURL) {
          avatarEl.src = user.photoURL;
          avatarEl.alt = user.username || 'Avatar';
          avatarEl.classList.remove('hidden');
        } else {
          avatarEl.removeAttribute('src');
          avatarEl.classList.add('hidden');
        }
      }
      showApp();
    } else {
      showAuth();
    }
  });

  initAuth();
}

init();
