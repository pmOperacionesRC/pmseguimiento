// Pruebas de /api/hoja con Google simulado, y del acceso opcional. Ejecuta: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { CSV, POA } from './fixture.js';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const ID = 'HOJA123';
const URL_EDIT = `https://docs.google.com/spreadsheets/d/${ID}/edit#gid=0`;
const URL_PUB = 'https://docs.google.com/spreadsheets/d/e/SEG/pub?gid=0&single=true&output=csv';
const URL_HIS = `https://docs.google.com/spreadsheets/d/${ID}/edit?gid=123#gid=123`;
// G.html: las URL que coincidan responden la página de inicio de sesión de Google (hoja no compartida).
// G.csv: hoja que responde la descarga (por omisión, la básica) · G.script: respuesta del Apps Script · G.enviado: lo que recibió
const G = { html: null, error404: false, pedidas: [], csv: null, script: { ok: true }, enviado: null };
globalThis.fetch = async (url, opts = {}) => {
  url = String(url); G.pedidas.push(url);
  if (url.startsWith('https://script.google.com/')) { G.enviado = JSON.parse(opts.body); return new Response(JSON.stringify(G.script)); }
  if (G.error404) return new Response('no', { status: 404 });
  if (G.csv) return new Response(G.csv);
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
  // Pestañas de la misma hoja declaradas en config.js › pestanasHoja: sin variable, con el gid escrito ahí
  const P = { hallazgos: 123 };
  assert.match(enlaceDe('hallazgos', {}, P), /^https:\/\/docs\.google\.com\/spreadsheets\/d\/1o8DJnbz[\w-]+\/edit#gid=123$/);
  assert.equal(enlaceDe('hallazgos', { CSV_URL: URL_EDIT }, P), `https://docs.google.com/spreadsheets/d/${ID}/edit#gid=123`);
  assert.equal(enlaceDe('hallazgos', { CSV_HALLAZGOS_URL: URL_HIS }, P), URL_HIS);
  assert.equal(enlaceDe('hallazgos', { CSV_URL: URL_PUB }, P), '');               // con el enlace publicado no hay hoja de dónde tomarla
  assert.equal(enlaceDe('historial', {}), '');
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

// ---------- Registro de hitos: api/registrar.js ----------
const { GET: estadoReg, POST: registrar, personas, faltan, hoyMX } = await import('../api/registrar.js');
const aCSV = t => t.map(r => r.map(c => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n');
const REG = {
  REGISTRO_URL: 'https://script.google.com/macros/s/AKfyc-prueba/exec',
  REGISTRO_SECRETO: 'secreto-de-prueba',
  REGISTRO_CLAVES: 'Aldo (PM)=clave-del-pm-123; Admin Uno=clave-admin-456; Corta=123',
};
const conRegistro = () => Object.assign(process.env, REG);
const sinRegistro = () => Object.keys(REG).forEach(k => delete process.env[k]);
const post = async (cuerpo, clave = 'clave-del-pm-123') => {
  const r = await registrar(new Request('https://x/api/registrar', { method: 'POST', headers: clave ? { 'x-clave': clave } : {}, body: JSON.stringify(cuerpo) }));
  return { r, j: await r.json() };
};
// Torre Norte: fila 2 · Criticidad en la columna H (8) al 75% → su siguiente hito es la validación de Dirección
const TORRE = { condominio: 'Torre Norte', clave: 'RC-001', criterio: 'criticidad', valor: 1, anterior: 0.75, fecha: '2026-11-03', evidencia: 'Correo de validación', nota: '' };

test('registro: claves por persona y variables que faltan', () => {
  assert.deepEqual(personas(REG.REGISTRO_CLAVES).map(p => p.nombre), ['Aldo (PM)', 'Admin Uno']);   // «Corta» se ignora (< 8)
  assert.deepEqual(faltan({}), ['REGISTRO_URL', 'REGISTRO_SECRETO', 'REGISTRO_CLAVES']);
  assert.deepEqual(faltan({ ...REG, REGISTRO_URL: 'https://otro.com/x' }), ['REGISTRO_URL']);
  assert.deepEqual(faltan(REG), []);
  assert.match(hoyMX(new Date('2026-11-09T05:00:00Z')), /^2026-11-08$/);                            // 23:00 en México
});

test('registro sin activar: lo dice y no escribe', async () => {
  sinRegistro();
  const e = await (await estadoReg(new Request('https://x/api/registrar'))).json();
  assert.deepEqual([e.activo, e.falta.length], [false, 3]);
  const { r, j } = await post(TORRE);
  assert.equal(r.status, 503);
  assert.match(j.error, /no está activado/);
});

test('registro: identifica a la persona por su clave', async () => {
  conRegistro();
  const ok = await (await estadoReg(new Request('https://x/api/registrar', { headers: { 'x-clave': 'clave-admin-456' } }))).json();
  assert.deepEqual([ok.activo, ok.nombre], [true, 'Admin Uno']);
  assert.equal((await estadoReg(new Request('https://x/api/registrar', { headers: { 'x-clave': 'mala-clave-000' } }))).status, 401);
  assert.equal((await post(TORRE, 'mala-clave-000')).r.status, 401);
  sinRegistro();
});

test('registro: escribe fila, columna y bitácora correctas, y el texto nunca es fórmula', async () => {
  conRegistro(); G.csv = aCSV(POA); G.script = { ok: true }; G.enviado = null;
  const { r, j } = await post({ ...TORRE, evidencia: '=HYPERLINK("x")', nota: 'Revisado en junta' });
  assert.equal(r.status, 200, j.error);
  assert.equal(j.mensaje, 'Torre Norte · Criticidad 100% · Validado y enviado');
  const p = G.enviado;
  assert.deepEqual([p.secreto, p.gid, p.fila, p.columna, p.columnaNombre, p.encabezado, p.esperado, p.valor, p.hojaBitacora, p.etiqueta],
    ['secreto-de-prueba', 0, 2, 8, 3, 'Criticidad', 0.75, 1, 'Hitos', '100% · Validado y enviado ★ (Dir. Ops.)']);
  const [registrado, ...resto] = p.bitacora;
  assert.match(registrado, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.deepEqual(resto, ["'RC-001", "'Torre Norte", "'Criticidad", "'Validado y enviado", '100%', '75%', '2026-11-03',
    "'Dirección de Operaciones", "'Aldo (PM)", `'=HYPERLINK("x")`, "'Revisado en junta"]);
  G.csv = null; sinRegistro();
});

test('registro: rechaza lo que rompe las reglas del plan, sin escribir', async () => {
  conRegistro(); G.csv = aCSV(POA); G.enviado = null;
  const casos = [
    [{ ...TORRE, evidencia: '' }, 422, /evidencia/],                                                       // aprobación sin evidencia
    [{ ...TORRE, anterior: 0.5 }, 409, /cambió a 75%/],                                                    // la hoja cambió
    [{ ...TORRE, valor: 0.5, evidencia: '' }, 422, /motivo/],                                              // hacia atrás sin motivo
    [{ ...TORRE, valor: 0.6 }, 422, /no es un hito/],
    [{ ...TORRE, condominio: 'No existe' }, 404, /No encontré/],
    [{ ...TORRE, fecha: '2999-01-01' }, 400, /no posterior a hoy/],
    [{ ...TORRE, criterio: 'otro' }, 400, /Criterio desconocido/],
  ];
  for (const [cuerpo, estado, msg] of casos) {
    const { r, j } = await post(cuerpo);
    assert.equal(r.status, estado, JSON.stringify(cuerpo));
    assert.match(j.error, msg);
  }
  assert.equal(G.enviado, null, 'ningún caso llegó a la hoja');
  const t = POA.map(f => f.slice()); t.push(t[1].slice());                                                 // nombre repetido
  G.csv = aCSV(t);
  assert.equal((await post({ ...TORRE, clave: '' })).r.status, 409);
  G.csv = null; sinRegistro();
});

test('registro: respeta lo que responde la hoja y exige el enlace al instante', async () => {
  conRegistro(); G.csv = aCSV(POA);
  G.script = { ok: false, codigo: 409, error: 'Alguien más cambió este dato mientras registrabas.' };
  const { r, j } = await post(TORRE);
  assert.deepEqual([r.status, j.error], [409, 'Alguien más cambió este dato mientras registrabas.']);
  G.script = { ok: false, codigo: 401, error: 'secreto' };
  assert.equal((await post(TORRE)).r.status, 502);
  G.script = { ok: true };
  process.env.CSV_URL = URL_PUB;
  assert.match((await post(TORRE)).j.error, /enlace normal de la hoja/);
  process.env.CSV_URL = URL_EDIT; G.csv = null; sinRegistro();
});

// ---------- Registro de hitos: hoja/Registro.gs (Apps Script, simulado) ----------
const GS = readFileSync(new URL('../hoja/Registro.gs', import.meta.url), 'utf8');
function hojaSimulada(celdas, gid = 0) {
  return {
    celdas, getSheetId: () => gid,
    getRange: (f, c) => ({
      getValue: () => celdas[f - 1]?.[c - 1] ?? '',
      getDisplayValue: () => String(celdas[f - 1]?.[c - 1] ?? ''),
      setValue(v) { (celdas[f - 1] ||= [])[c - 1] = v; return this; },
      setNumberFormat() { return this; },
    }),
  };
}
function appsScript({ celdas, bitacora = { filas: [] }, secreto = 'secreto-de-prueba', consola = [] }) {
  const props = { SECRETO: secreto };
  const libro = { hojas: [hojaSimulada(celdas)], getSheets() { return this.hojas; },
    getSheetByName: n => (bitacora && n === 'Hitos' ? bitacora : null),
    insertSheet(n) { bitacora = { nueva: n, filas: [], appendRow(f) { this.filas.push(f); }, setFrozenRows() {} }; return bitacora; } };
  if (bitacora && !bitacora.appendRow) bitacora.appendRow = f => { if (bitacora.falla) throw new Error('cuota'); bitacora.filas.push(f); };
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => libro, flush() {} },
    LockService: { getDocumentLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    Utilities: { getUuid: () => crypto.randomUUID() },
    console: { log: l => consola.push(l) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
  };
  vm.createContext(ctx); vm.runInContext(GS, ctx);
  libro.getName = () => 'BD-Segumiento-PM';
  return { llamar: p => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(p) } }).s), activar: () => ctx.activarRegistro(), props, consola, libro, get bitacora() { return bitacora; } };
}
const PEDIDO = { secreto: 'secreto-de-prueba', gid: 0, fila: 2, columna: 3, columnaNombre: 2, encabezado: 'Criticidad', condominio: 'Torre Norte',
  esperado: 0.75, valor: 1, hojaBitacora: 'Hitos', bitacora: ['2026-11-09 10:00', "'RC-001", "'Torre Norte", '=1+1'] };
const celdasBase = () => [['Activo PM', 'Condominio', 'Criticidad'], [true, 'Torre  Norte ', 0.75]];

test('Apps Script: escribe el porcentaje y la bitácora; un texto con «=» queda como texto', () => {
  const gs = appsScript({ celdas: celdasBase() });
  assert.deepEqual(gs.llamar(PEDIDO), { ok: true });
  assert.equal(gs.libro.hojas[0].celdas[1][2], 1);
  const conEtiqueta = appsScript({ celdas: [['a', 'Condominio', 'Criticidad'], [true, 'Torre Norte', '75% · Ruta crítica (PM)']] });
  assert.deepEqual(conEtiqueta.llamar({ ...PEDIDO, etiqueta: '100% · Validado y enviado ★ (Dir. Ops.)' }), { ok: true });   // lee la etiqueta actual
  assert.equal(conEtiqueta.libro.hojas[0].celdas[1][2], '100% · Validado y enviado ★ (Dir. Ops.)');                       // y escribe la nueva
  assert.deepEqual(JSON.parse(JSON.stringify(gs.bitacora.filas)), [['2026-11-09 10:00', "'RC-001", "'Torre Norte", "'=1+1"]]);   // otro «realm»: se compara como JSON
  assert.match(gs.llamar({ ...PEDIDO, secreto: 'otro' }).error, /no coincide/);
});

test('Apps Script: si algo cambió no escribe; si la bitácora falla, deshace', () => {
  const gs = appsScript({ celdas: celdasBase() });
  assert.equal(gs.llamar({ ...PEDIDO, esperado: 0.5 }).codigo, 409);                   // otro valor en la celda
  assert.equal(gs.llamar({ ...PEDIDO, encabezado: 'Fichas' }).codigo, 409);            // columna movida
  assert.equal(gs.llamar({ ...PEDIDO, condominio: 'Otro' }).codigo, 409);              // fila movida
  assert.equal(gs.libro.hojas[0].celdas[1][2], 0.75);
  assert.equal(appsScript({ celdas: [['a', 'Condominio', 'Criticidad'], [true, 'Torre Norte', 0.125]] }).llamar({ ...PEDIDO, esperado: 0.13 }).ok, true);   // redondeo de la celda
  const falla = appsScript({ celdas: celdasBase(), bitacora: { filas: [], falla: true } });
  assert.equal(falla.llamar(PEDIDO).codigo, 500);
  assert.equal(falla.libro.hojas[0].celdas[1][2], 0.75, 'el porcentaje se deshizo');
  const sinBitacora = appsScript({ celdas: celdasBase(), bitacora: null });
  assert.equal(sinBitacora.llamar(PEDIDO).ok, true);
  assert.equal(sinBitacora.bitacora.nueva, 'Hitos');
  assert.equal(sinBitacora.bitacora.filas[0][0], 'Registrado');                        // la crea con encabezados
});

test('Apps Script: activarRegistro crea un secreto fuerte una sola vez y lo muestra para copiarlo', () => {
  const gs = appsScript({ celdas: celdasBase(), secreto: null });
  const s1 = gs.activar();
  assert.match(s1, /^[0-9a-f]{64}$/);
  assert.equal(gs.props.SECRETO, s1);
  assert.ok(gs.consola.includes(s1));
  assert.match(gs.consola[0], /se creó el SECRETO/);
  assert.equal(gs.activar(), s1, 'volver a ejecutarla no lo cambia');
  assert.match(gs.consola.at(-5), /ya existía/);
  assert.deepEqual(gs.llamar({ ...PEDIDO, secreto: s1 }), { ok: true });                // y con él se escribe
  assert.match(appsScript({ celdas: celdasBase(), secreto: null }).llamar(PEDIDO).error, /Falta la propiedad SECRETO/);
});
