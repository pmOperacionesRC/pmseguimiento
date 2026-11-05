// Pruebas de /api/hoja con Google simulado, y del acceso opcional. Ejecuta: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { CSV } from './fixture.js';

const ID = 'HOJA123';
const URL_EDIT = `https://docs.google.com/spreadsheets/d/${ID}/edit#gid=0`;
const URL_PUB = 'https://docs.google.com/spreadsheets/d/e/SEG/pub?gid=0&single=true&output=csv';
const URL_HIS = `https://docs.google.com/spreadsheets/d/${ID}/edit?gid=123#gid=123`;
// G.html: las URL que coincidan responden la página de inicio de sesión de Google (hoja no compartida).
const G = { html: null, error404: false, pedidas: [] };
globalThis.fetch = async (url) => {
  url = String(url); G.pedidas.push(url);
  if (G.error404) return new Response('no', { status: 404 });
  if (G.html && G.html.test(url)) return new Response('<html>Inicia sesión</html>', { status: 200 });
  if (url.includes('gid=123')) return new Response('Fecha,Condominio\n2026-10-09,Condominio A\n');
  return new Response(CSV);
};
Object.assign(process.env, { CSV_URL: URL_EDIT });

const { GET: hoja, enlaceDe, leerCSV, aDescarga } = await import('../api/hoja.js');
const get = async q => { const r = await hoja(new Request('https://x/api/hoja' + q)); return { r, j: await r.json() }; };

test('leerCSV respeta comillas, comillas dobles y saltos de Windows', () => {
  assert.deepEqual(leerCSV('﻿a,"b, c","d ""x"""\r\n1,2,3'), [['a', 'b, c', 'd "x"'], ['1', '2', '3']]);
});

test('enlace normal → descarga al instante; enlace publicado → tal cual', () => {
  assert.deepEqual(aDescarga(URL_EDIT), { url: `https://docs.google.com/spreadsheets/d/${ID}/export?format=csv&gid=0`, alInstante: true });
  assert.equal(aDescarga(URL_HIS).url, `https://docs.google.com/spreadsheets/d/${ID}/export?format=csv&gid=123`);
  assert.deepEqual(aDescarga(URL_PUB), { url: URL_PUB, alInstante: false });
});

test('/api/hoja lee la hoja al instante en el servidor y la entrega como filas', async () => {
  const { r, j } = await get('');
  assert.equal(r.status, 200);
  assert.equal(j.alInstante, true);
  assert.equal(j.values.length, 9);
  assert.equal(j.values[8][1], 'Condominio H, Torre 1');   // respeta comillas
  assert.match(G.pedidas.at(-1), /\/export\?format=csv&gid=0$/);
  assert.ok(!JSON.stringify(j).includes('docs.google.com'), 'el enlace no llega al navegador');
  assert.match(r.headers.get('cache-control'), /s-maxage=60/);
});

test('si la hoja no está compartida, usa la versión publicada y lo avisa', async () => {
  G.html = /\/export\?/;
  const { r, j } = await get('');
  assert.equal(r.status, 200);
  assert.equal(j.alInstante, false);
  assert.match(j.aviso, /Cualquier persona con el enlace/);
  assert.match(G.pedidas.at(-1), /\/d\/e\/2PACX-.*\/pub\?/);
  G.html = /./;                                              // ni compartida ni publicada
  const ambos = await get('');
  assert.equal(ambos.r.status, 502);
  assert.match(ambos.j.error, /Cualquier persona con el enlace/);
  G.html = null;
});

test('con un enlace publicado configurado, lee con retraso y sin respaldo', async () => {
  process.env.CSV_URL = URL_PUB;
  const { j } = await get('');
  assert.equal(j.alInstante, false);
  assert.equal(G.pedidas.at(-1), URL_PUB);
  G.html = /./;
  assert.match((await get('')).j.error, /no está publicada en la web/);
  G.html = null;
  process.env.CSV_URL = URL_EDIT;
});

test('historial sin enlace responde vacío y dice qué variable falta; con enlace lo lee', async () => {
  const sin = (await get('?nombre=historial')).j;
  assert.deepEqual([sin.configurado, sin.variable, sin.values.length], [false, 'CSV_HISTORIAL_URL', 0]);
  process.env.CSV_HISTORIAL_URL = URL_HIS;
  const con = (await get('?nombre=historial')).j;
  assert.equal(con.values[1][0], '2026-10-09');
  G.html = /./;                                              // otras pestañas no usan respaldo
  assert.equal((await get('?nombre=historial')).r.status, 502);
  G.html = null;
  delete process.env.CSV_HISTORIAL_URL;
});

test('errores claros: enlace caído, nombre inválido, enlace ajeno', async () => {
  G.error404 = true; assert.equal((await get('')).r.status, 502); G.error404 = false;
  assert.equal((await get('?nombre=../x')).r.status, 400);
  process.env.CSV_URL = 'https://otro-sitio.com/x.csv';
  assert.equal((await get('')).r.status, 500);
  process.env.CSV_URL = URL_EDIT;
});

test('sin CSV_URL se lee al instante la hoja de la empresa', () => {
  assert.match(enlaceDe('', {}), /^https:\/\/docs\.google\.com\/spreadsheets\/d\/1o8DJnbz[\w-]+\/edit#gid=0$/);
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
