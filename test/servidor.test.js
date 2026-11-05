// Pruebas de /api/hoja con la hoja publicada simulada, y del acceso opcional. Ejecuta: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { CSV } from './fixture.js';

const URL_SEG = 'https://docs.google.com/spreadsheets/d/e/SEG/pub?gid=0&single=true&output=csv';
const URL_HIS = 'https://docs.google.com/spreadsheets/d/e/SEG/pub?gid=9&single=true&output=csv';
const G = { modo: 'ok', pedidas: [] };
globalThis.fetch = async (url) => {
  G.pedidas.push(String(url));
  if (G.modo === 'html') return new Response('<html>Inicia sesión</html>', { status: 200 });
  if (G.modo === '404') return new Response('no', { status: 404 });
  if (String(url) === URL_HIS) return new Response('Fecha,Condominio\n2026-10-09,Condominio A\n');
  return new Response(CSV);
};
Object.assign(process.env, { CSV_URL: URL_SEG });

const { GET: hoja, enlaceDe, leerCSV } = await import('../api/hoja.js');
const get = q => hoja(new Request('https://x/api/hoja' + q));

test('leerCSV respeta comillas, comillas dobles y saltos de Windows', () => {
  assert.deepEqual(leerCSV('﻿a,"b, c","d ""x"""\r\n1,2,3'), [['a', 'b, c', 'd "x"'], ['1', '2', '3']]);
});

test('/api/hoja lee la hoja publicada en el servidor y la entrega como filas', async () => {
  const r = await get('');
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.values.length, 9);
  assert.equal(j.values[8][1], 'Condominio H, Torre 1');   // respeta comillas
  assert.equal(G.pedidas.at(-1), URL_SEG);
  assert.ok(!JSON.stringify(j).includes('docs.google.com'), 'el enlace no llega al navegador');
  assert.match(r.headers.get('cache-control'), /s-maxage=60/);
});

test('historial sin enlace responde vacío y dice qué variable falta; con enlace lo lee', async () => {
  const sin = await (await get('?nombre=historial')).json();
  assert.deepEqual([sin.configurado, sin.variable, sin.values.length], [false, 'CSV_HISTORIAL_URL', 0]);
  process.env.CSV_HISTORIAL_URL = URL_HIS;
  const con = await (await get('?nombre=historial')).json();
  assert.equal(con.values[1][0], '2026-10-09');
  delete process.env.CSV_HISTORIAL_URL;
});

test('errores claros: pestaña no publicada, enlace caído, nombre inválido, enlace ajeno', async () => {
  G.modo = 'html'; assert.match((await (await get('')).json()).error, /no está publicada en la web/);
  G.modo = '404'; assert.equal((await get('')).status, 502);
  G.modo = 'ok';
  assert.equal((await get('?nombre=../x')).status, 400);
  process.env.CSV_URL = 'https://otro-sitio.com/x.csv';
  assert.equal((await get('')).status, 500);
  process.env.CSV_URL = URL_SEG;
});

test('sin CSV_URL se usa el enlace publicado por omisión', () => {
  assert.match(enlaceDe('', {}), /^https:\/\/docs\.google\.com\/spreadsheets\/d\/e\/2PACX-/);
  assert.equal(enlaceDe('bloqueos', { CSV_BLOQUEOS_URL: URL_HIS }), URL_HIS);
});

test('middleware: sin variables deja pasar; con variables pide usuario y contraseña', async () => {
  const { default: mw } = await import('../middleware.js');
  const pedir = auth => mw(new Request('https://x/', { headers: auth ? { authorization: 'Basic ' + Buffer.from(auth).toString('base64') } : {} }));
  delete process.env.DASH_USER; delete process.env.DASH_PASS;
  assert.notEqual(pedir().status, 401);
  process.env.DASH_USER = 'direccion'; process.env.DASH_PASS = 'clave:con:dos-puntos';
  assert.equal(pedir().status, 401);
  assert.equal(pedir('direccion:mala').status, 401);
  assert.notEqual(pedir('direccion:clave:con:dos-puntos').status, 401);
  delete process.env.DASH_USER; delete process.env.DASH_PASS;
});
