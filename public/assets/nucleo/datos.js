// Lee pestañas de la hoja (a través de /api/hoja) y guarda la última lectura en este navegador.
import { CONFIG } from '../config.js';
import { store } from './ui.js';

// nombre vacío = pestaña de seguimiento · fresco = pedir datos nuevos (botón «Actualizar»)
export async function leerHoja(nombre = '', fresco = false) {
  const u = new URL('/api/hoja', location.href);
  if (nombre) u.searchParams.set('nombre', nombre);
  if (fresco) u.searchParams.set('t', Date.now());
  const r = await fetch(u, { cache: fresco ? 'no-store' : 'default' });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !Array.isArray(j.values)) throw new Error((j && j.error) || `la lectura falló (código ${r.status})`);
  return j;
}

export function guardarCache(resp) {
  if (CONFIG.cacheLocal) store.set('ultima-lectura', JSON.stringify({ values: resp.values, leido: resp.leido || new Date().toISOString() }));
}

export function leerCache() {
  if (!CONFIG.cacheLocal) return null;
  try { const c = JSON.parse(store.get('ultima-lectura') || 'null'); return c && Array.isArray(c.values) ? c : null; } catch (e) { return null; }
}
