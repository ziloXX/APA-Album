// Ranking de coleccionistas con podio y enlace directo al álbum de cada jugador
import { getAllUsersProgress } from './store.js';
import { getCurrentUser } from './auth.js';
import { showPage } from './app.js';
import { STICKERS } from './data.js';

export async function renderLeaderboard() {
  const podium = document.getElementById('leaderboard-podium');
  const tbody = document.getElementById('leaderboard-tbody');
  if (!tbody) return;

  tbody.innerHTML =
    '<tr><td colspan="4" class="leaderboard-loading">Cargando ranking…</td></tr>';

  try {
    const users = await getAllUsersProgress();
    const me = getCurrentUser();
    const total = STICKERS.length;

    if (users.length === 0) {
      if (podium) podium.innerHTML = '';
      tbody.innerHTML =
        '<tr><td colspan="4" class="leaderboard-loading">Todavía no hay coleccionistas en el ranking.</td></tr>';
      return;
    }

    if (podium) {
      const medals = ['1.º', '2.º', '3.º'];
      podium.innerHTML = users
        .slice(0, 3)
        .map((u, idx) => {
          const pct = Math.round((u.pastedCount / total) * 100);
          const isMe = me && u.uid === me.uid;
          return `
          <article class="podium-card podium-card--${idx + 1} ${isMe ? 'podium-card--me' : ''}">
            <span class="podium-rank">${medals[idx]}</span>
            <h3 class="podium-name">${u.username}${isMe ? ' <em>(Vos)</em>' : ''}</h3>
            <p class="podium-count">${u.pastedCount} <span>/ ${total} · ${pct}%</span></p>
            <div class="podium-bar"><div style="width:${pct}%"></div></div>
            <button type="button" class="btn btn-sm btn-outline btn-view-album" data-uid="${u.uid}">Ver álbum →</button>
          </article>
        `;
        })
        .join('');
    }

    tbody.innerHTML = users
      .map((u, idx) => {
        const pct = Math.round((u.pastedCount / total) * 100);
        const isMe = me && u.uid === me.uid;
        const rankClass = idx < 3 ? `leaderboard-rank--${idx + 1}` : '';
        return `
        <tr class="${isMe ? 'leaderboard-row--me' : ''}">
          <td class="leaderboard-rank ${rankClass}">${idx + 1}</td>
          <td class="leaderboard-username">${u.username}${isMe ? ' <span class="me-tag">Vos</span>' : ''}</td>
          <td>
            <div class="leaderboard-progress-wrap">
              <div class="leaderboard-mini-bar"><div style="width:${pct}%"></div></div>
              <span class="leaderboard-progress-badge">${u.pastedCount}/${total}</span>
            </div>
          </td>
          <td>
            <button type="button" class="btn btn-sm btn-outline btn-view-album" data-uid="${u.uid}">Ver álbum</button>
          </td>
        </tr>
      `;
      })
      .join('');

    document.querySelectorAll('#page-leaderboard .btn-view-album').forEach((btn) => {
      btn.addEventListener('click', () => {
        const viewUid = btn.dataset.uid;
        const url = new URL(window.location.href);
        url.searchParams.set('viewUserId', viewUid);
        window.history.pushState({}, '', url);
        showPage('album');
      });
    });
  } catch (err) {
    console.error('Error al cargar ranking:', err);
    tbody.innerHTML =
      '<tr><td colspan="4" class="leaderboard-loading">Error al cargar el ranking.</td></tr>';
  }
}
