// Pruebas de las medidas del tablero (docs/MANUAL.md §4). Ejecuta: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePct, parseBool, parseDate, construir, analizar, filtrar, revisarCalidad, construirHistorial, serieHistorial, pronostico, indicesDe, aplicarCriterios } from '../public/assets/logica.js';
import { TABLA } from './fixture.js';

const HOY = new Date(2026, 9, 10);
const cerca = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} ≠ ${b}`);

test('parsePct, parseBool y parseDate', () => {
  assert.equal(parsePct('1%'), 0.01);          // el tablero original lo leía como 100%
  assert.equal(parsePct('50'), 0.5);
  assert.equal(parsePct(50), 0.5);              // el original devolvía 50 (= 5000%)
  assert.equal(parsePct('12,5%'), 0.125);
  assert.equal(parsePct(''), null);
  assert.equal(parseBool('VERDADERO'), true);
  assert.equal(parseBool(''), null);
  assert.equal(parseDate('31/02/2026'), null);
  assert.equal(parseDate('10/10/2026').getMonth(), 9);
});

test('avance = columna Entregable de la hoja; embudo de 5 etapas y cuello de botella', () => {
  const { rows } = construir(TABLA, HOY);
  const A = analizar(rows);
  assert.equal(A.n, 8);
  assert.equal(A.entregados, 1);
  cerca(A.avance, 2.68 / 8, 'avance');
  rows.forEach(r => cerca(r.totalHoja, r.avanceCalc, `pesos = fórmula de la hoja (${r.nombre})`));
  const f = Object.fromEntries(A.funnel.map(x => [x.etapa.key, x]));
  assert.deepEqual([f.criticidad.completo, f.fichas.completo, f.comparativos.completo, f.cronograma.completo, f.presupuesto.completo], [5, 3, 1, 2, 1]);
  assert.deepEqual([f.fichas.espera, f.comparativos.espera, f.cronograma.espera, f.presupuesto.espera], [2, 2, 0, 1]);
  assert.equal(A.cuello.etapa.key, 'fichas');   // empate 2–2: gana la etapa más temprana
  assert.equal(A.sinSalida, null);
});

test('estados sin fechas', () => {
  const { rows } = construir(TABLA, HOY);
  assert.deepEqual(rows.map(r => r.estado), ['en_curso', 'en_espera', 'en_espera', 'en_curso', 'por_iniciar', 'sin_clasificar', 'backlog', 'entregado']);
  assert.equal(filtrar(rows, 'activos').length, 4);
  assert.equal(filtrar(rows, 'avance').length, 5);
});

test('puntualidad con fechas y plazo estándar de 90 días', () => {
  const t = [['Condominio', 'Activo PM', 'Criticidad', 'Fichas Técnicas', 'Comparativos', 'Cronograma', 'Entregable', 'Fecha inicio', 'Fecha compromiso'],
    ['Atrasado', 'TRUE', '100%', '50%', '0%', '0%', '0%', '01/09/2026', '31/10/2026'],
    ['Vencido', 'TRUE', '100%', '100%', '100%', '100%', '0%', '01/09/2026', '30/09/2026'],
    ['Estandar', 'TRUE', '100%', '0%', '0%', '0%', '0%', '01/10/2026', '']];
  const { rows } = construir(t, HOY);
  assert.equal(rows[0].estado, 'atrasado');
  assert.equal(rows[1].estado, 'vencido');
  assert.equal(rows[2].provisional, true);
  assert.equal(rows[2].compromiso.toDateString(), new Date(2026, 9, 1 + 90).toDateString());
  assert.equal(rows[2].estado, 'en_tiempo');
});

test('calidad de datos detecta secuencia, vacíos y activo sin clasificar', () => {
  const D = construir(TABLA, HOY);
  const por = Object.fromEntries(revisarCalidad(D).map(i => [i.titulo, i.afectados]));
  assert.equal(por['Avance fuera de secuencia'].length, 2);
  assert.deepEqual(por['"Activo PM" vacío'], ['Condominio F']);
  assert.deepEqual(por['Porcentajes vacíos'], ['Condominio G (Criticidad)']);
});

test('la pestaña Calidad detecta un Entregable que no coincide con los pesos', () => {
  const t = TABLA.map(r => r.slice());
  t[1][7] = '70%';                                   // valor escrito a mano en lugar de la fórmula
  const D = construir(t, HOY);
  assert.equal(D.rows[0].avance, 0.70);              // la hoja manda
  const i = revisarCalidad(D).find(x => x.titulo.includes('no coincide'));
  assert.deepEqual(i.afectados, ['Condominio A: hoja 70% · pesos 53%']);
});

test('sin columna Entregable el avance se calcula con los pesos', () => {
  const t = TABLA.map(r => r.slice(0, 7));
  const D = construir(t, HOY);
  cerca(analizar(D.rows).avance, 2.68 / 8, 'avance calculado');
  assert.ok(revisarCalidad(D).some(x => x.titulo.includes('No hay columna')));
});

test('historial y pronóstico', () => {
  const h = [['Fecha', ...TABLA[0]],
    ['2026-09-25', 'TRUE', 'Condominio D', '100%', '0%',   '0%',   '0%', '0%', '25%'],
    ['2026-10-02', 'TRUE', 'Condominio D', '100%', '100%', '0%',   '0%', '0%', '35%'],
    ['2026-10-09', 'TRUE', 'Condominio D', '100%', '100%', '100%', '0%', '0%', '60%']];
  const serie = serieHistorial(construirHistorial(h), ['Condominio D']);
  assert.deepEqual(serie.map(p => Math.round(p.avance * 100)), [25, 35, 60]);
  const F = pronostico(serie);
  cerca(F.semanal, 0.175, 'ritmo semanal');
  // faltan 40 pp a 2.5 pp por día = 16 días después de la última foto
  assert.equal(Math.round((F.eta - serie[2].fecha) / 864e5), 16);
});

test('criterios: selección parcial reponderá avance y cierre sin tocar estados', () => {
  const D = construir(TABLA, new Date(2026, 9, 12));
  assert.deepEqual(indicesDe(['presupuesto', 'comparativos']), [2, 4]);          // orden de la hoja
  assert.equal(indicesDe([]).length, 5);                                          // vacío = todos
  assert.equal(indicesDe(['inventada']).length, 5);
  assert.equal(aplicarCriterios(D.rows, indicesDe(null)), D.rows);                // todos = filas oficiales
  const sel = indicesDe(['comparativos', 'presupuesto']);
  const rows = aplicarCriterios(D.rows, sel);
  const a = rows.find(r => r.nombre === 'Condominio A');                         // comparativos 0%, presupuesto 50%
  cerca(a.avance, 0.30 * 0.5 / 0.55, 'avance A con 2 criterios');
  assert.equal(a.avanceOficial, D.rows[0].avance);
  assert.equal(a.estado, D.rows[0].estado, 'el estado no cambia');
  const A = analizar(rows, sel);
  assert.deepEqual(A.funnel.map(f => f.etapa.key), ['comparativos', 'presupuesto']);
  assert.equal(A.parcial, true);
  assert.equal(A.entregados, 1);                                                  // solo H tiene ambos al 100%
  cerca(A.funnel.reduce((s, f) => s + f.aporte, 0), A.avance, 'aportes suman el avance');
  assert.equal(A.cuello.etapa.key, 'comparativos');                               // B y C esperan con fichas cerradas
  assert.equal(filtrar(rows, 'avance').length, 3);                                // A, C, H tienen avance en esos criterios
});
