// Utilidades de pantalla compartidas por todas las secciones.
// No toca el DOM al importarse: todo se resuelve cuando se llama.
import { ACTORES } from '../config.js';
import { ETAPAS, ESTADOS, nivelAlcanzado } from '../logica.js';

export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtFecha = d => d ? d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const fmtHora = d => d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
export const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
export const unir = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : (l[0] || '');
export const corto = n => n.replace(/^residencial\s+/i, 'Res. ').replace(/^parque\s+/i, 'Pq. ');
export const chip = k => { const e = ESTADOS[k]; return `<span class="chip sev-${e.sev}"><i></i>${e.label}</span>`; };
export const muestra = i => `var(--s${i + 1})`;          // color del criterio i (rampa de marca)

// Quién decide en las puertas de aprobación (se resaltan para que Dirección las vea primero).
const APROBADORES = new Set([ACTORES.dirOps, ACTORES.mesa, ACTORES.gerencias]);
/** Etiqueta de quién hace o decide algo. Las de aprobadores van resaltadas. */
export const actorTag = actor => actor ? `<span class="tag-actor${APROBADORES.has(actor) ? ' aprueba' : ''}">${esc(actor)}</span>` : '';

/** Siguiente paso de un condominio en texto: «Comparativos: Matriz llena». */
export const pasoTxt = r => r.paso ? `${r.paso.etapa.label}: ${r.paso.nivel.hito}` : 'Entregables completos';

/** Nombre del hito alcanzado por el criterio i con valor v («Ruta crítica», «Sin iniciar»…). */
export const hitoTxt = (i, v) => (v > 0 ? (nivelAlcanzado(ETAPAS[i], v) || { hito: 'Iniciado' }).hito : 'Sin iniciar');

/** Días a la fecha límite, sin juicio de color: «faltan 12 días», «hoy», «pasó hace 3 días». */
export function diasTxt(d) {
  if (d == null) return '';
  if (d === 0) return 'fecha límite hoy';
  return d > 0 ? `faltan ${plural(d, 'día', 'días')}` : `pasó hace ${plural(-d, 'día', 'días')}`;
}

export const store = {
  get(k) { try { return localStorage.getItem('rc-tablero-' + k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('rc-tablero-' + k, v); } catch (e) { /* sin almacenamiento */ } },
};

// ---------- Tooltip único para toda la página ----------
const tip = () => document.getElementById('tip');
export function mostrarTip(html, cx, cy) {
  const t = tip(); if (!t || !html) return;
  t.innerHTML = html; t.hidden = false;
  const r = t.getBoundingClientRect(), pad = 14;
  let x = cx + pad, y = cy + pad;
  if (x + r.width > innerWidth - 8) x = cx - r.width - pad;
  if (y + r.height > innerHeight - 8) y = cy - r.height - pad;
  t.style.left = Math.max(8, x) + 'px'; t.style.top = Math.max(8, y) + 'px';
}
export function ocultarTip() { const t = tip(); if (t) t.hidden = true; }

// Muestra contenido(clave) al pasar el cursor o enfocar cualquier elemento con data-tip="clave" dentro de container.
export function enlazarTips(container, contenido) {
  container.addEventListener('pointermove', ev => { const el = ev.target.closest('[data-tip]'); if (!el) { ocultarTip(); return; } mostrarTip(contenido(el.dataset.tip), ev.clientX, ev.clientY); });
  container.addEventListener('pointerleave', ocultarTip);
  container.addEventListener('focusin', ev => { const el = ev.target.closest('[data-tip]'); if (!el) return; const b = el.getBoundingClientRect(); mostrarTip(contenido(el.dataset.tip), b.left + 40, b.bottom - 6); });
  container.addEventListener('focusout', ocultarTip);
}
