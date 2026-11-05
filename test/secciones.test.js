// Contrato del registro de secciones y prueba de dibujo de cada una con datos sintéticos (sin navegador).
// Si agregas una sección (MANUAL §15), esta prueba confirma que se registra bien y que dibuja sin errores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { TABLA } from './fixture.js';

const dom = new JSDOM('<!doctype html><div id="tip" hidden></div>', { url: 'https://tablero.test/' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, innerWidth: 1280, innerHeight: 900 });

const { CONFIG } = await import('../public/assets/config.js');
const { SECCIONES } = await import('../public/assets/secciones/index.js');
const { construir, filtrar, analizar, aplicarCriterios, indicesDe } = await import('../public/assets/logica.js');

// Mismo orden que app.js › contexto(): criterios → alcance → análisis.
const ctxDe = (alcance = 'todos', hojas = {}, claves = null) => {
  const D = construir(TABLA, new Date(2026, 9, 12));
  const sel = indicesDe(claves);
  const todas = aplicarCriterios(D.rows, sel);
  const filas = filtrar(todas, alcance);
  return { CONFIG, D, todas, filas, A: analizar(filas, sel), sel, alcance, hojas, errores: {}, secciones: SECCIONES, pestanas: CONFIG.pestanas };
};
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
];
for (const [alcance, claves] of CASOS) {
  test(`todas las secciones dibujan sin errores (alcance: ${alcance}, criterios: ${claves ? claves.join('+') : 'todos'})`, () => {
    const ctx = ctxDe(alcance, { [CONFIG.hojaHistorial]: HIST }, claves);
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
  assert.match(el.textContent, /1\s*de 8/);
  SECCIONES.find(s => s.id === 'veredicto').render(el, ctx);
  assert.match(el.textContent, /De 8 condominios del programa, 1 tiene entregable terminado/);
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
