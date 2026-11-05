// Lee la hoja de Google publicada en la web y se la entrega al tablero.
//   /api/hoja                  → pestaña de seguimiento (enlace en la variable CSV_URL)
//   /api/hoja?nombre=historial → otra pestaña (enlace en CSV_HISTORIAL_URL; en general CSV_<NOMBRE>_URL)
// El enlace se usa aquí, en el servidor: nunca aparece en la página.

// Enlace actual de la pestaña de seguimiento: el tablero funciona aunque no se haya configurado CSV_URL.
const ENLACE_POR_OMISION = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRZdswBYJCJAg2qDo0sL5gTRPTLucSOxcmKu-S-d2JeSK44PhQpGxaIsCfRYiMdVpy6ZDqUtotgJBuS/pub?gid=0&single=true&output=csv';

export function variableDe(nombre = '') {
  const n = String(nombre).trim().toLowerCase();
  if (!n) return 'CSV_URL';
  return /^[a-z0-9_]+$/.test(n) ? `CSV_${n.toUpperCase()}_URL` : null;
}

export function enlaceDe(nombre = '', env = process.env) {
  const v = variableDe(nombre);
  if (!v) return '';
  return (env[v] || (v === 'CSV_URL' ? ENLACE_POR_OMISION : '')).trim();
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
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(10000) });
    const texto = await r.text();
    if (!r.ok || /^\s*</.test(texto)) return responder({ error: 'la hoja no está publicada en la web: Archivo › Compartir › Publicar en la web' }, 502);
    return responder({ values: leerCSV(texto), leido: new Date().toISOString(), configurado: true }, 200, true);
  } catch (e) {
    return responder({ error: e.name === 'TimeoutError' ? 'la hoja tardó más de 10 segundos en responder' : 'no se pudo leer la hoja: ' + e.message }, 502);
  }
}
