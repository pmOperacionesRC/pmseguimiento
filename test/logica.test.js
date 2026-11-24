// Pruebas de las reglas del tablero (docs/MANUAL.md, sección 4). Ejecuta: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, ACTORES } from '../public/assets/config.js';
import { parsePct, parseBool, parseDate, construir, analizar, filtrar, revisarCalidad, construirHistorial, serieHistorial, pronostico, indicesDe, aplicarCriterios, siguientePaso, complejidadDe, validarRegistro, fechaAsamblea, etiquetaNivel } from '../public/assets/logica.js';
import { TABLA, POA } from './fixture.js';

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

test('avance = columna Entregable; sin requisitos, el cuello es donde más trabajo hay iniciado', () => {
  const { rows } = construir(TABLA, HOY);
  const A = analizar(rows);
  assert.equal(A.n, 8);
  assert.equal(A.entregados, 1);
  cerca(A.avance, 2.68 / 8, 'avance');
  rows.forEach(r => cerca(r.totalHoja, r.avanceCalc, `pesos = fórmula de la hoja (${r.nombre})`));
  const f = Object.fromEntries(A.funnel.map(x => [x.etapa.key, x]));
  assert.deepEqual([f.criticidad.completo, f.fichas.completo, f.comparativos.completo, f.cronograma.completo, f.presupuesto.completo], [5, 3, 1, 2, 1]);
  // Sin requisitos configurados no hay «espera» (null) y el cuello es el criterio con más condominios en proceso
  assert.deepEqual(A.funnel.map(x => x.espera), [null, null, null, null, null]);
  assert.deepEqual([A.cuello.etapa.key, A.cuelloPor, A.cuello.proceso], ['fichas', 'proceso', 1]);
  assert.equal(A.sinSalida, null);
});

test('estados sin fechas', () => {
  const { rows } = construir(TABLA, HOY);
  assert.deepEqual(rows.map(r => r.estado), ['en_curso', 'en_espera', 'en_espera', 'en_curso', 'por_iniciar', 'sin_clasificar', 'backlog', 'entregado']);
  assert.equal(filtrar(rows, 'activos').length, 4);
  assert.equal(filtrar(rows, 'avance').length, 5);
});

test('estados de tiempo apagados: las fechas de compromiso no generan semáforo', () => {
  const t = [['Condominio', 'Activo PM', 'Criticidad', 'Entregable', 'Fecha compromiso'], ['Pasado', 'TRUE', '50%', '13%', '30/09/2026']];
  const { rows } = construir(t, HOY);
  assert.equal(CONFIG.estadosDeTiempo, false);
  assert.equal(rows[0].estado, 'en_curso');
  assert.equal(rows[0].compromiso, null);
});

test('puntualidad con fechas y plazo estándar de 90 días (estados de tiempo encendidos)', () => {
  CONFIG.estadosDeTiempo = true;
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
  CONFIG.estadosDeTiempo = false;
});

test('calidad de datos: escala, vacíos y activo sin clasificar; el avance en paralelo no es error', () => {
  const D = construir(TABLA, HOY);
  const por = Object.fromEntries(revisarCalidad(D).map(i => [i.titulo, i.afectados]));
  assert.equal(por['Avance sin su requisito'], undefined);     // Fichas antes que Criticidad ya no se marca
  assert.deepEqual(por['Porcentaje fuera de la escala'], ['Condominio A: Presupuesto 50% (niveles: 20 · 40 · 60 · 80 · 100%)']);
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
  assert.equal(A.cuello.etapa.key, 'comparativos');                               // A, B, C y D tienen Criticidad al 100%
  assert.equal(filtrar(rows, 'avance').length, 3);                                // A, C, H tienen avance en esos criterios
});

// ---------- Plan Operativo Anual: hitos, siguiente paso, aprobaciones y reglas nuevas ----------
const HOY_POA = new Date(2026, 10, 6);

test('siguiente paso: hito, quién lo hace y puertas de aprobación', () => {
  const { rows } = construir(POA, HOY_POA);
  const paso = r => r.paso && [r.paso.etapa.key, r.paso.nivel.hito, r.paso.hace, r.paso.aprobacion];
  assert.deepEqual(rows.map(paso), [
    ['criticidad', 'Validado y enviado', ACTORES.dirOps, true],
    ['presupuesto', 'Gastos fijos y variables', ACTORES.admin, false],                 // ruta principal: Criticidad → Presupuesto
    ['presupuesto', 'Correctivos y mejoras · aprobado', ACTORES.gerencias, true],     // la aprobación vive en la etapa 5
    ['criticidad', 'Ruta crítica', ACTORES.pm, false],
    ['criticidad', 'Diagnóstico disponible', ACTORES.pm, false],
  ]);
  assert.deepEqual(rows[0].paso.paralelos, ['Fichas técnicas', 'Comparativos', 'Cronograma', 'Presupuesto']);   // sin requisitos, todo puede avanzar
  assert.deepEqual(rows.map(r => r.estado), ['en_aprobacion', 'en_curso', 'en_aprobacion', 'en_curso', 'por_iniciar']);
  assert.equal(siguientePaso([1, 1, 1, 1, 1]), null);              // plan aprobado
  assert.equal(siguientePaso([1, 0.5, 1, 0, 0]).etapa.key, 'presupuesto');
  // Con la ruta principal cerrada, el paso es un criterio paralelo
  assert.equal(siguientePaso([1, 0.5, 1, 0, 1]).etapa.key, 'fichas');
});

test('fecha límite, complejidad y vigencia del análisis', () => {
  const { rows } = construir(POA, HOY_POA);
  assert.deepEqual(rows.map(r => r.diasLimite), [14, 32, null, 7, null]);   // asamblea − 7 días
  assert.deepEqual(rows.map(r => r.complejidad), ['Baja', 'Media', 'Alta', null, null]);
  assert.deepEqual(rows.map(r => r.analisisVencido), [false, true, false, false, false]);
  assert.deepEqual([complejidadDe(5), complejidadDe(6), complejidadDe(15), complejidadDe(16)], ['Baja', 'Media', 'Media', 'Alta']);
});

test('aprobaciones pendientes y «en manos de», ordenadas por fecha límite', () => {
  const { rows } = construir(POA, HOY_POA);
  const A = analizar(rows);
  const nombres = m => Object.fromEntries([...m].map(([k, l]) => [k, l.map(r => r.nombre)]));
  assert.deepEqual(nombres(A.aprobaciones), {
    [ACTORES.dirOps]: ['Torre Norte'], [ACTORES.mesa]: ['Parque Sur'], [ACTORES.gerencias]: ['Residencial Este'],   // toda puerta pendiente, sea o no el siguiente paso
  });
  assert.deepEqual(nombres(A.enManos)[ACTORES.pm], ['Plaza Oeste', 'Jardines']);   // 7 días antes que sin fecha
  assert.equal(A.abiertos, 5);
});

test('calidad: fuera de escala, análisis vencido e ID repetido (sin requisitos entre criterios)', () => {
  const por = Object.fromEntries(revisarCalidad(construir(POA, HOY_POA)).map(i => [i.titulo, i]));
  assert.equal(por['Avance sin su requisito'], undefined);
  assert.deepEqual(por['Porcentaje fuera de la escala'].afectados, ['Plaza Oeste: Presupuesto 30% (niveles: 20 · 40 · 60 · 80 · 100%)']);
  assert.equal(por['Análisis de criticidad de más de 12 meses'].afectados.length, 1);
  assert.match(por['Análisis de criticidad de más de 12 meses'].afectados[0], /^Parque Sur: último análisis/);
  assert.deepEqual(por['ID repetido'].afectados, ['RC-004']);
  assert.equal(por['Frente activo sin fechas'], undefined);    // regla de tiempo apagada
});

test('cada nivel de la configuración está completo y en orden', () => {
  for (const e of CONFIG.etapas) {
    assert.ok(e.niveles.length >= 2, `${e.label}: faltan niveles`);
    assert.equal(e.niveles.at(-1).valor, 1, `${e.label}: el último nivel debe ser 100%`);
    e.niveles.forEach((n, j) => {
      assert.ok(n.hito && n.hace && n.registra && n.evidencia, `${e.label} ${n.valor}: falta hito, hace, registra o evidencia`);
      if (j) assert.ok(n.valor > e.niveles[j - 1].valor, `${e.label}: niveles fuera de orden`);
      if (n.aprobacion) assert.equal(n.registra, ACTORES.pm, `${e.label}: las aprobaciones las documenta el PM`);
      Object.keys(n.requiere || {}).forEach(k => assert.ok(CONFIG.etapas.some(x => x.key === k), `${e.label}: requiere un criterio inexistente (${k})`));
    });
    (e.depende || []).forEach(k => assert.ok(CONFIG.etapas.some(x => x.key === k), `${e.label}: depende de un criterio inexistente (${k})`));
  }
});

test('«Entregable» redondeado por la hoja (12.5% → 13%) no se marca como diferencia', () => {
  const t = [['Condominio', 'Criticidad', 'Entregable'], ['Redondeo', '50%', '13%'], ['A mano', '50%', '14%']];
  const i = revisarCalidad(construir(t, HOY)).find(x => x.titulo.includes('no coincide'));
  assert.deepEqual(i.afectados, ['A mano: hoja 14% · pesos 13%']);
});

// ---------- Registro de hitos (pestaña Registrar y api/registrar.js usan la misma regla) ----------
// Orden de los criterios: Criticidad, Fichas, Comparativos, Cronograma, Presupuesto
const C = { crit: 0, fichas: 1, comp: 2, crono: 3, pres: 4 };

test('registro: el siguiente hito válido pasa; fuera de la escala o repetido, no', () => {
  const v = validarRegistro([0.75, 0, 0, 0, 0], C.crit, 1);
  assert.equal(v.ok, true);
  assert.equal(v.nivel.hito, 'Validado y enviado');
  assert.deepEqual([v.retroceso, v.pideEvidencia, v.pideNota], [false, true, false]);   // puerta de aprobación
  assert.match(validarRegistro([0.75, 0, 0, 0, 0], C.crit, 0.6).motivo, /no es un hito/);
  assert.match(validarRegistro([0.75, 0, 0, 0, 0], C.crit, 0.75).motivo, /ya está en 75%/);
  assert.equal(validarRegistro([1, 0, 0, 0, 0], C.fichas, 1).ok, true);              // se puede saltar niveles
});

test('registro: sin requisitos, cada criterio avanza libre; corregir hacia atrás pide motivo', () => {
  assert.equal(validarRegistro([0.75, 0, 0, 0, 0], C.fichas, 0.25).ok, true);
  assert.match(validarRegistro([0.75, 0, 0, 0, 0], C.comp, 0.2).motivo, /pestaña «Proyectos»/);   // Comparativos se calcula en la hoja
  assert.equal(validarRegistro([0, 0, 0, 0, 0.8], C.pres, 1).ok, true);
  const v = validarRegistro([1, 0, 0.4, 0, 0], C.crit, 0.75);
  assert.deepEqual([v.ok, v.retroceso, v.pideNota], [true, true, true]);
  const p = validarRegistro([1, 0, 0, 0, 0.8], C.pres, 1);
  assert.deepEqual([p.nivel.hito, p.pideEvidencia], ['Correctivos y mejoras · aprobado', true]);
});

test('construir conserva el número real de fila aunque haya filas vacías (lo usa el registro)', () => {
  const t = [['Condominio', 'Criticidad'], ['Uno', '25%'], ['', ''], ['Dos', '50%']];
  assert.deepEqual(construir(t, HOY).rows.map(r => [r.nombre, r.fila]), [['Uno', 2], ['Dos', 4]]);
});

test('fecha de asamblea: acepta cómo se escribe en la hoja y avisa cuando no es una fecha formal', () => {
  const hoy = new Date(2026, 10, 23);
  const f = v => { const r = fechaAsamblea(v, hoy); return [r.fecha && r.fecha.toISOString().slice(0, 10), r.texto, r.varias]; };
  const iso = (y, m, d) => new Date(y, m - 1, d).toISOString().slice(0, 10);
  assert.deepEqual(f('03/12/2026'), [iso(2026, 12, 3), false, false]);
  assert.deepEqual(f('20 nov'), [iso(2026, 11, 20), true, false]);
  assert.deepEqual(f('Jueves 19 de Nov'), [iso(2026, 11, 19), true, false]);
  assert.deepEqual(f('25/26 Noviembre'), [iso(2026, 11, 25), true, false]);
  assert.deepEqual(f('Informativa Sab 28 de Nov / 03 o 5 de Diciembre Asamblea Ordinaria'), [iso(2026, 11, 28), true, true]);
  assert.deepEqual(f('15 de enero'), [iso(2027, 1, 15), true, false]);                 // sin año: la más cercana a hoy
  assert.deepEqual(f('03/12'), [iso(2026, 12, 3), true, false]);
  assert.deepEqual(f('por definir'), [null, true, false]);
  assert.deepEqual(f(''), [null, false, false]);
  const t = [['Condominio', 'Criticidad', 'Fecha Asamblea', 'Administrador', 'ID'], ['Uno', '0%', '20 nov', '*', 'cdmx'], ['Dos', '0%', 'por definir', 'Ana', 'cdmx']];
  const D = construir(t, hoy);
  assert.deepEqual([D.rows[0].diasLimite, D.rows[0].administrador, D.rows[1].administrador], [-10, '', 'Ana']);
  const i = revisarCalidad(D).find(x => x.titulo === 'Fecha de asamblea escrita como texto');
  assert.deepEqual(i.afectados, ['Uno: próxima «20 nov» → 20 nov 2026', 'Dos: próxima «por definir» → no se reconoce']);
});

test('asambleas: próxima (también con el encabezado anterior) y última; avisa las que hay que actualizar', () => {
  const hoy = new Date(2026, 10, 23);
  const t = [['Condominio', 'Criticidad', 'Próxima asamblea', 'Última asamblea'],
    ['Uno', '0%', '03/12/2026', '15/05/2026'], ['Dos', '0%', '20/11/2026', ''], ['Tres', '0%', '', '30/11/2026'], ['Cuatro', '0%', '10/12/2026', '12/12/2026']];
  const D = construir(t, hoy);
  assert.deepEqual([D.rows[0].diasLimite, D.rows[0].ultimaAsamblea.getMonth()], [3, 4]);
  assert.equal(construir([['Condominio', 'Criticidad', 'Fecha Asamblea'], ['Uno', '0%', '03/12/2026']], hoy).rows[0].diasLimite, 3);
  const i = revisarCalidad(D).find(x => x.titulo === 'Fechas de asamblea por actualizar');
  assert.deepEqual(i.afectados, ['Dos: la próxima (20 nov 2026) ya pasó', 'Tres: la última (30 nov 2026) es posterior a hoy',
    'Cuatro: la última (12 dic 2026) es posterior a hoy', 'Cuatro: la última (12 dic 2026) es posterior a la próxima (10 dic 2026)']);
});

test('etiquetas de la hoja: se leen por su porcentaje y se generan desde la configuración', () => {
  assert.equal(parsePct('40% · Contratos, pólizas y recibos (Adm.)'), 0.4);
  assert.equal(parsePct('0% · Sin iniciar'), 0);
  assert.equal(parsePct('1% · casi nada'), 0.01);                 // no se confunde con «1» = 100%
  assert.equal(parsePct('12,5% · intermedio'), 0.125);
  const pres = CONFIG.etapas.find(e => e.key === 'presupuesto');
  assert.equal(etiquetaNivel(pres, 0.4), '40% · Contratos, pólizas y recibos (Adm.)');
  assert.equal(etiquetaNivel(pres, 1), '100% · Correctivos y mejoras · aprobado ★ (Gerencias)');
  assert.equal(etiquetaNivel(pres, 0), '0% · Sin iniciar');
  assert.equal(etiquetaNivel(pres, 0.3), '30%');                   // fuera de la escala: solo el número
  const D = construir([['Condominio', 'Presupuesto', 'Criticidad'], ['Uno', etiquetaNivel(pres, 0.6), '75% · Ruta crítica (PM)']], HOY);
  assert.deepEqual(D.rows[0].vals.filter((v, i) => i === 0 || i === 4), [0.75, 0.6]);
});
