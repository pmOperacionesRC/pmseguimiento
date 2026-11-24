// Lee la hoja de Google y se la entrega al tablero.
//   /api/hoja                  → pestaña de seguimiento (enlace en la variable CSV_URL)
//   /api/hoja?nombre=historial → otra pestaña (enlace en CSV_HISTORIAL_URL; en general CSV_<NOMBRE>_URL)
// El enlace se usa aquí, en el servidor: nunca aparece en la página.
//
// Dos formas de leer, según el enlace:
//   Al instante → enlace normal de la hoja (…/spreadsheets/d/<ID>/edit#gid=<pestaña>).
//                 Requiere compartir la hoja como «Cualquier persona con el enlace: Lector».
//   Con retraso → enlace «Publicar en la web» (…/spreadsheets/d/e/…/pub?…output=csv). Google tarda unos 5 min.
// Si la lectura al instante falla en la pestaña de seguimiento, se usa la versión publicada como respaldo.

import { CONFIG } from '../public/assets/config.js';

const POR_OMISION = {
  alInstante: 'https://docs.google.com/spreadsheets/d/1o8DJnbzGgEhvObL3ZDt0LAOc3GnRcLn0FBnvStAWMEQ/edit#gid=0',
  publicado: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRZdswBYJCJAg2qDo0sL5gTRPTLucSOxcmKu-S-d2JeSK44PhQpGxaIsCfRYiMdVpy6ZDqUtotgJBuS/pub?gid=0&single=true&output=csv',
};

export function variableDe(nombre = '') {
  const n = String(nombre).trim().toLowerCase();
  if (!n) return 'CSV_URL';
  return /^[a-z0-9_]+$/.test(n) ? `CSV_${n.toUpperCase()}_URL` : null;
}

// Enlace de una pestaña: su variable CSV_<NOMBRE>_URL; si no hay, la principal usa la escrita arriba y las
// declaradas en config.js › pestanasHoja usan la misma hoja que CSV_URL con su gid.
export function enlaceDe(nombre = '', env = process.env, pestanas = CONFIG.pestanasHoja || {}) {
  const v = variableDe(nombre);
  if (!v) return '';
  if (env[v]) return env[v].trim();
  if (v === 'CSV_URL') return POR_OMISION.alInstante;
  const gid = pestanas[String(nombre).trim().toLowerCase()];
  const base = String(env.CSV_URL || POR_OMISION.alInstante).trim().match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/(?!e\/)[\w-]+/);
  return gid != null && base ? `${base[0]}/edit#gid=${gid}` : '';
}

// Enlace normal de la hoja → descarga directa en CSV (al instante). Enlace publicado → se usa tal cual.
export function aDescarga(url) {
  const m = url.match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/(?!e\/)([\w-]+)/);
  if (!m) return { url, alInstante: false };
  const gid = (url.match(/[#?&]gid=(\d+)/) || [])[1] || '0';
  return { url: `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv&gid=${gid}`, alInstante: true };
}

// Convierte el texto CSV en filas (respeta comillas y saltos de línea de Windows).
export function leerCSV(texto) {
  const filas = []; let fila = [], campo = '', comillas = false;
  const t = String(texto).replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else comillas = false; }
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') { fila.push(campo); campo = ''; }
    else if (c === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; }
    else if (c !== '\r') campo += c;
  }
  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}

// Descarga un enlace y devuelve sus filas, o lanza un error con un mensaje para el usuario.
// También la usa api/registrar.js para releer la hoja justo antes de escribir.
export async function descargar({ url, alInstante }) {
  const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(10000) });
  const texto = await r.text();
  if (!r.ok || /^\s*</.test(texto)) {
    throw new Error(alInstante
      ? 'la hoja no está compartida como «Cualquier persona con el enlace: Lector»'
      : 'la hoja no está publicada en la web: Archivo › Compartir › Publicar en la web');
  }
  return leerCSV(texto);
}

// La CDN de Vercel guarda la respuesta 60 s; el botón «Actualizar» la salta.
const responder = (cuerpo, estado = 200, guardar = false) => Response.json(cuerpo, {
  status: estado,
  headers: { 'Cache-Control': guardar ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=240' : 'no-store' },
});

export async function GET(request) {
  const nombre = new URL(request.url).searchParams.get('nombre') || '';
  const variable = variableDe(nombre);
  if (!variable) return responder({ error: 'Nombre de pestaña inválido.' }, 400);
  const url = enlaceDe(nombre);
  if (!url) return responder({ values: [], configurado: false, variable }, 200, true);
  if (!url.startsWith('https://docs.google.com/spreadsheets/')) return responder({ error: 'el enlace configurado para esta pestaña no es de Google Sheets' }, 500);

  const fuente = aDescarga(url);
  const ok = (values, alInstante, aviso) => responder({ values, alInstante, aviso, leido: new Date().toISOString(), configurado: true }, 200, true);
  const motivo = e => e.name === 'TimeoutError' ? 'la hoja tardó más de 10 segundos en responder' : e.message;
  try {
    return ok(await descargar(fuente), fuente.alInstante);
  } catch (e) {
    // Respaldo solo para la pestaña de seguimiento leída al instante: la versión publicada (con retraso).
    if (!nombre && fuente.alInstante) {
      try { return ok(await descargar({ url: POR_OMISION.publicado, alInstante: false }), false, motivo(e)); } catch { /* sigue al error original */ }
    }
    return responder({ error: motivo(e) }, 502);
  }
}
