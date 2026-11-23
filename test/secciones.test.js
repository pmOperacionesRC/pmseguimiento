// Contrato del registro de secciones y prueba de dibujo de cada una con datos sintéticos (sin navegador).
// Si agregas una sección (MANUAL §15), esta prueba confirma que se registra bien y que dibuja sin errores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { TABLA, POA } from './fixture.js';

const dom = new JSDOM('<!doctype html><div id="tip" hidden></div>', { url: 'https://tablero.test/' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, location: dom.window.location, innerWidth: 1280, innerHeight: 900 });
// /api/registrar simulado: API.estado responde la consulta (el nombre solo con clave) · API.post responde el registro
const API = { estado: { activo: false, falta: ['REGISTRO_URL'] }, post: null, ultimo: null };
globalThis.fetch = async (url, opts = {}) => {
  if (opts.method === 'POST') { API.ultimo = JSON.parse(opts.body); return new Response(JSON.stringify(API.post || { ok: true, mensaje: 'Torre Norte · Criticidad 100% · Validado y enviado' })); }
  const e = { ...API.estado }; if (!opts.headers?.['x-clave']) delete e.nombre;
  return new Response(JSON.stringify(e), { status: opts.headers?.['x-clave'] && !e.nombre ? 401 : 200 });
};
const espera = () => new Promise(r => setTimeout(r, 10));
const campo = (f, n) => f.elements.namedItem(n);
const evento = (el, tipo) => el.dispatchEvent(new dom.window.Event(tipo, { bubbles: true, cancelable: true }));

const { CONFIG } = await import('../public/assets/config.js');
const { SECCIONES } = await import('../public/assets/secciones/index.js');
const { construir, filtrar, analizar, aplicarCriterios, indicesDe } = await import('../public/assets/logica.js');

// Mismo orden que app.js › contexto(): criterios → alcance → análisis.
const ctxDe = (alcance = 'todos', hojas = {}, claves = null, tabla = TABLA, hoy = new Date(2026, 9, 12)) => {
  const D = construir(tabla, hoy);
  const sel = indicesDe(claves);
  const todas = aplicarCriterios(D.rows, sel);
  const filas = filtrar(todas, alcance);
  return { CONFIG, D, todas, filas, A: analizar(filas, sel), sel, alcance, hojas, errores: {}, secciones: SECCIONES, pestanas: CONFIG.pestanas };
};
// Pestaña «Proyectos»: dos activos en Torre Norte (desordenados), uno terminado, uno con condominio que no existe
const PROY = [['Condominio', 'Número', 'Título', 'Estado'],
  ['torre norte', 'P-02', 'Bombas', ''], ['Torre Norte', 'P-01', 'Impermeabilización', 'Activo'],
  ['Parque Sur', 'P-03', 'Elevadores', 'Terminado'], ['Plaza Oeste', 'P-04', 'Pintura', 'En pausa'], ['Torre Nueva', 'P-09', 'Cisterna', 'Activo']];
const HIST = [['Fecha', ...TABLA[0]], ...['2026-09-25', '2026-10-02', '2026-10-09'].flatMap(f => TABLA.slice(1).map(r => [f, ...r]))];

test('cada sección cumple el contrato del registro', () => {
  const ids = new Set();
  const pestanas = new Set(CONFIG.pestanas.map(p => p.id));
  for (const s of SECCIONES) {
    assert.match(s.id, /^[a-z0-9-]+$/, `id inválido: ${s.id}`);
    assert.ok(!ids.has(s.id), `id repetido: ${s.id}`); ids.add(s.id);
    assert.ok(pestanas.has(s.pestana), `«${s.id}»: la pestaña «${s.pestana}» no está en CONFIG.pestanas`);
    assert.equal(typeof s.render, 'function', `«${s.id}» no tiene render()`);
    assert.ok(s.titulo, `«${s.id}» no tiene título`);
    assert.ok(!s.ancho || ['completo', 'medio'].includes(s.ancho), `«${s.id}»: ancho inválido`);
    assert.ok(!s.hojas || s.hojas.every(h => typeof h === 'string' && h), `«${s.id}»: hojas debe ser una lista de nombres`);
  }
});

const CASOS = [
  ...['todos', 'activos', 'avance'].map(a => [a, null]),
  ['todos', ['comparativos', 'presupuesto']],
  ['avance', ['presupuesto']],
  ['todos', null, POA],
  ['activos', ['criticidad'], POA],
];
for (const [alcance, claves, tabla] of CASOS) {
  test(`todas las secciones dibujan sin errores (hoja: ${tabla ? 'POA' : 'básica'}, alcance: ${alcance}, criterios: ${claves ? claves.join('+') : 'todos'})`, () => {
    const ctx = tabla ? ctxDe(alcance, {}, claves, tabla, new Date(2026, 10, 6)) : ctxDe(alcance, { [CONFIG.hojaHistorial]: HIST }, claves);
    for (const s of SECCIONES) {
      const el = document.createElement('div');
      document.body.appendChild(el);
      s.montar?.(el, ctx);
      s.render(el, ctx);
      s.alMostrar?.(el, ctx);
      assert.ok(el.innerHTML.length > 0, `«${s.id}» quedó vacía`);
      assert.ok(!/undefined|NaN/.test(el.textContent), `«${s.id}» muestra undefined o NaN`);
    }
  });
}

test('el veredicto y la banda de cifras reflejan la hoja', () => {
  const ctx = ctxDe();
  const el = document.createElement('div');
  SECCIONES.find(s => s.id === 'cifras').render(el, ctx);
  assert.match(el.textContent, /33\.5%/);                       // 2.68 / 8 del fixture
  assert.match(el.textContent, /Planes aprobados\s*1\s*de 8/);
  assert.match(el.textContent, /Cuello de botella\s*Comparativos\s*4 condominios con criticidad lista esperan aquí · lo lleva Administrador/);
  SECCIONES.find(s => s.id === 'veredicto').render(el, ctx);
  assert.match(el.textContent, /De 8 condominios del programa, 1 tiene su plan aprobado; el avance ponderado es 33\.5%/);
  assert.match(el.textContent, /El mayor atasco está en comparativos \(Administrador\): 4 condominios esperan con criticidad lista/);
});

test('Dirección ve primero lo que espera su aprobación, ordenado por fecha límite', () => {
  const ctx = ctxDe('todos', {}, null, POA, new Date(2026, 10, 6));
  const el = document.createElement('div');
  SECCIONES.find(s => s.id === 'veredicto').render(el, ctx);
  assert.match(el.textContent, /3 esperan una aprobación: 1 de Dirección de Operaciones, 1 de la mesa directiva y 1 de las gerencias/);
  assert.match(el.textContent, /La fecha límite más próxima es la de Plaza Oeste \(faltan 7 días\)/);
  SECCIONES.find(s => s.id === 'decisiones').render(el, ctx);
  const grupos = [...el.querySelectorAll('.att-group h3')].map(h => h.textContent.replace(/\s+/g, ' ').trim());
  assert.deepEqual(grupos.slice(0, 3), [
    'Dirección de Operaciones Validación del análisis 1',
    'Mesa directiva Decisión sobre comparativos 1',
    'Gerencias contable y de operaciones Aprobación del presupuesto 1',
  ]);
  assert.match(el.textContent, /Torre Norte · Admin Uno\s*Criticidad · faltan 14 días/);
  SECCIONES.find(s => s.id === 'cifras').render(el, ctx);
  assert.match(el.textContent, /En manos de\s*5 condominios con trabajo abierto/);
});

test('Detalle muestra siguiente paso, quién lo hace, asambleas, proyectos y complejidad', () => {
  const ctx = ctxDe('todos', { proyectos: PROY }, null, POA, new Date(2026, 10, 6));
  const el = document.createElement('div');
  const det = SECCIONES.find(s => s.id === 'detalle');
  det.montar(el, ctx); det.render(el, ctx);
  const titulos = [...el.querySelectorAll('th')].map(t => t.textContent);
  ['ID', 'Siguiente paso', 'Lo hace', 'Próxima asamblea', 'Proyectos activos', 'Complejidad', 'Administrador'].forEach(t => assert.ok(titulos.includes(t), `falta la columna ${t}`));
  const primera = el.querySelector('tbody tr').textContent;
  assert.match(primera, /Plaza Oeste/);                                  // orden inicial: fecha límite más próxima
  assert.match(primera, /Criticidad: Ruta crítica/);
  assert.match(primera, /20 nov 2026 límite en 7 días/);                 // asamblea 20 nov − 7 días = 13 nov; hoy es 6 nov
  const torre = [...el.querySelectorAll('tbody tr')].find(tr => /Torre Norte/.test(tr.textContent));
  assert.equal(torre.querySelector('td.r span[title]').getAttribute('title'), 'P-01 · Impermeabilización\nP-02 · Bombas');
  assert.equal(el.querySelector('.filtro-comp').hidden, false);
});

test('la Guía muestra la escala de cada criterio desde la configuración', () => {
  const ctx = ctxDe();
  const el = document.createElement('div');
  SECCIONES.find(s => s.id === 'guia').render(el, ctx);
  assert.equal(el.querySelectorAll('.escala').length, CONFIG.etapas.length);
  assert.equal(el.querySelectorAll('.escala tr.es-aprob').length, 3);   // tres puertas de aprobación
  assert.match(el.textContent, /Decisión de la mesa directiva/);
  assert.ok(!/Vencido|Atrasado/.test(el.textContent), 'con estados de tiempo apagados, no se listan');
});

test('el botón «Criterios» reponderá cifras y veredicto con los criterios elegidos', () => {
  const ctx = ctxDe('todos', {}, ['comparativos', 'presupuesto']);   // pesos 25 + 30 → 45% / 55%
  const el = document.createElement('div');
  SECCIONES.find(s => s.id === 'cifras').render(el, ctx);
  assert.match(el.textContent, /Avance · 2 de 5 criterios/);
  assert.match(el.textContent, /Comparativos 45% · Presupuesto 55%/);
  assert.match(el.textContent, /Criterios cerrados\s*1\s*de 8/);   // solo el condominio H tiene ambos al 100%
  SECCIONES.find(s => s.id === 'veredicto').render(el, ctx);
  assert.match(el.textContent, /Solo Comparativos y Presupuesto/);
  assert.match(el.textContent, /esos criterios cerrados/);
});

test('Registrar: sin activar es lista de verificación; activado, registra el siguiente hito con las reglas del plan', async () => {
  const reg = SECCIONES.find(s => s.id === 'registrar');
  const ctx = ctxDe('todos', {}, null, POA, new Date(2026, 10, 6));
  let recargas = 0; ctx.recargar = () => { recargas++; };

  API.estado = { activo: false, falta: ['REGISTRO_URL', 'REGISTRO_CLAVES'] };
  let el = document.createElement('div'); document.body.appendChild(el);
  reg.montar(el, ctx); reg.render(el, ctx); await espera();
  assert.match(el.textContent, /todavía no está activado\. Falta capturar en Vercel: REGISTRO_URL, REGISTRO_CLAVES/);
  const sel = el.querySelector('.reg-sel');
  assert.deepEqual([...sel.querySelectorAll('optgroup')].map(g => g.label), ['Frente activo', 'Resto']);
  sel.value = 'Torre Norte'; evento(sel, 'change');
  assert.equal(el.querySelectorAll('.reg-crit').length, 5);
  assert.match(el.textContent, /Siguiente: Validado y enviado/);
  assert.match(el.textContent, /Lo hace Dirección de Operaciones · lo registra PM/);
  assert.ok(el.querySelector('[data-accion="registrar"]').disabled, 'sin activar no se registra');

  // Activado: primero la clave
  API.estado = { activo: true, falta: [], nombre: 'Aldo (PM)' };
  el = document.createElement('div'); document.body.appendChild(el);
  reg.montar(el, ctx); reg.render(el, ctx); await espera();
  const entrar = el.querySelector('form[data-form="entrar"]');
  campo(entrar, 'clave').value = 'clave-del-pm-123'; evento(entrar, 'submit'); await espera();
  assert.match(el.textContent, /Registras como Aldo \(PM\)/);
  const sel2 = el.querySelector('.reg-sel'); sel2.value = 'Torre Norte'; evento(sel2, 'change');   // (en el navegador se recuerda)

  const tarjetas = [...el.querySelectorAll('.reg-crit')];
  const comparativos = tarjetas[2];
  assert.ok(comparativos.querySelector('[data-accion="registrar"]').disabled);
  assert.match(comparativos.textContent, /Requiere Criticidad al 100%/);

  // Puerta de aprobación: sin evidencia no se envía; con evidencia, sí
  tarjetas[0].querySelector('[data-accion="registrar"]').click();
  let form = el.querySelector('form[data-form="registro"]');
  assert.match(form.textContent, /Registrar Criticidad 100% · Validado y enviado/);
  assert.match(form.textContent, /obligatoria en aprobaciones/);
  evento(form, 'submit'); await espera();
  assert.equal(API.ultimo, null);
  assert.match(el.querySelector('.reg-msg.error').textContent, /evidencia/);
  form = el.querySelector('form[data-form="registro"]');
  campo(form, 'evidencia').value = 'Correo del 3 nov'; evento(campo(form, 'evidencia'), 'input');
  ctx.D && reg.render(el, ctx);                                   // la recarga automática no borra lo escrito
  form = el.querySelector('form[data-form="registro"]');
  assert.equal(campo(form, 'evidencia').value, 'Correo del 3 nov');
  evento(form, 'submit'); await espera();
  assert.deepEqual({ ...API.ultimo, fecha: 'hoy' }, { condominio: 'Torre Norte', clave: 'RC-001', criterio: 'criticidad', valor: 1, anterior: 0.75, fecha: 'hoy', evidencia: 'Correo del 3 nov', nota: '' });
  assert.match(el.querySelector('.reg-msg.ok').textContent, /Registrado: Torre Norte · Criticidad 100%/);
  assert.equal(recargas, 1);

  // Corregir hacia atrás exige motivo
  el.querySelectorAll('.reg-crit')[1].querySelector('[data-accion="corregir"]').click();
  form = el.querySelector('form[data-form="registro"]');
  assert.ok(campo(form, 'valor').querySelector('option[value="0.25"]').disabled, 'el hito actual no se ofrece');
  API.ultimo = null;
  campo(form, 'valor').value = '0'; evento(campo(form, 'valor'), 'change');
  form = el.querySelector('form[data-form="registro"]');
  assert.match(form.textContent, /Motivo de la corrección · obligatorio/);
  evento(form, 'submit'); await espera();
  assert.equal(API.ultimo, null);
  assert.match(el.querySelector('.reg-msg.error').textContent, /motivo/);
});

test('Proyectos activos: agrupa por condominio, respeta el alcance y avisa de condominios desconocidos', () => {
  const sec = SECCIONES.find(s => s.id === 'proyectos');
  const el = document.createElement('div');
  sec.render(el, ctxDe('todos', { proyectos: PROY }, null, POA, new Date(2026, 10, 6)));
  assert.match(el.querySelector('.proy-resumen').textContent, /2 proyectos activos en 1 condominio · 4 condominios del alcance sin proyectos activos/);
  assert.deepEqual([...el.querySelectorAll('.proy-grupo li')].map(li => li.textContent), ['P-01 Impermeabilización', 'P-02 Bombas']);
  assert.match(el.querySelector('.decide').textContent, /Torre Nueva — P-09 · Cisterna/);
  assert.doesNotMatch(el.textContent, /Elevadores|Pintura/);                      // terminado y en pausa no cuentan
  sec.render(el, ctxDe('todos', {}, null, POA));
  assert.match(el.textContent, /Falta la pestaña «Proyectos»/);
  sec.render(el, ctxDe('todos', { proyectos: [PROY[0]] }, null, POA));
  assert.match(el.textContent, /Aún no hay proyectos activos/);
});
