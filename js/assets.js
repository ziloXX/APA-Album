/**
 * Resuelve rutas de `public/` respetando el `BASE_URL` configurado en Vite
 * (compatible con despliegue en subruta en GitHub Pages y pruebas en Node).
 * @param {string} relPath
 * @returns {string}
 */
export function assetUrl(relPath) {
  const base =
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = String(relPath || '').replace(/^\/+/, '');
  return `${cleanBase}${cleanPath}`;
}
