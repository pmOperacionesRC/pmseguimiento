// Utilidades de pantalla compartidas por todas las secciones.
// No toca el DOM al importarse: todo se resuelve cuando se llama.
import { ETAPAS, K, ESTADOS } from '../logica.js';

export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtFecha = d => d ? d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const fmtHora = d => d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
export const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
export const corto = n => n.replace(/^residencial\s+/i, 'Res. ').replace(/^parque\s+/i, 'Pq. ');
export const etapaActualTxt = r => r.actual >= K ? 'Entregado' : ETAPAS[r.actual].label;
export const chip = k => { const e = ESTADOS[k]; return `<span class="chip sev-${e.sev}"><i></i>${e.label}</span>`; };
export const muestra = i => `var(--s${i + 1})`;          // color de la etapa i (rampa de marca)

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
