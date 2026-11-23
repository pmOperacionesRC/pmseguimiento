// Pruebas de las reglas del tablero (docs/MANUAL.md, sección 4). Ejecuta: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, ACTORES } from '../public/assets/config.js';
import { parsePct, parseBool, parseDate, construir, analizar, filtrar, revisarCalidad, construirHistorial, serieHistorial, pronostico, indicesDe, aplicarCriterios, siguientePaso, complejidadDe, validarRegistro, fechaAsamblea, leerProyectos } from '../public/assets/logica.js';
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

test('avance = columna Entregable; espera y cuello con los requisitos reales (Fichas en paralelo)', () => {
  const { rows } = construir(TABLA, HOY);
  const A = analizar(rows);
  assert.equal(A.n, 8);
  assert.equal(A.entregados, 1);
  cerca(A.avance, 2.68 / 8, 'avance');
  rows.forEach(r => cerca(r.totalHoja, r.avanceCalc, `pesos = fórmula de la hoja (${r.nombre})`));
  const f = Object.fromEntries(A.funnel.map(x => [x.etapa.key, x]));
  assert.deepEqual([f.criticidad.completo, f.fichas.completo, f.comparativos.completo, f.cronograma.completo, f.presupuesto.completo], [5, 3, 1, 2, 1]);
  // Criticidad y Fichas no tienen requisitos (null). Comparativos espera a Criticidad: A, B, C y D.
  // Cronograma espera a Fichas: B. Presupuesto espera a Comparativos y Cronograma: nadie.
  assert.deepEqual([f.criticidad.espera, f.fichas.espera, f.comparativos.espera, f.cronograma.espera, f.presupuesto.espera], [null, null, 4, 1, 0]);
  assert.equal(A.cuello.etapa.key, 'comparativos');
  assert.deepEqual(A.cuello.requisitos, ['Criticidad']);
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
    ['comparativos', 'Decisión de la mesa directiva', ACTORES.mesa, true],
    ['presupuesto', 'Aprobado por gerencias', ACTORES.gerencias, true],
    ['criticidad', 'Ruta crítica', ACTORES.pm, false],
    ['criticidad', 'Diagnóstico disponible', ACTORES.pm, false],
  ]);
  assert.deepEqual(rows[0].paso.paralelos, ['Fichas técnicas']);   // Fichas avanza junto a la ruta principal
  assert.deepEqual(rows.map(r => r.estado), ['en_aprobacion', 'en_aprobacion', 'en_aprobacion', 'en_curso', 'por_iniciar']);
  assert.equal(siguientePaso([1, 1, 1, 1, 1]), null);              // plan aprobado
  // Con la ruta principal detenida, el paso es un criterio paralelo
  assert.equal(siguientePaso([1, 0.5, 1, 0, 0]).etapa.key, 'fichas');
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
    [ACTORES.dirOps]: ['Torre Norte'], [ACTORES.mesa]: ['Parque Sur'], [ACTORES.gerencias]: ['Residencial Este'],
  });
  assert.deepEqual(nombres(A.enManos)[ACTORES.pm], ['Plaza Oeste', 'Jardines']);   // 7 días antes que sin fecha
  assert.equal(A.abiertos, 5);
});

test('calidad: requisito no cumplido, fuera de escala, análisis vencido e ID repetido', () => {
  const por = Object.fromEntries(revisarCalidad(construir(POA, HOY_POA)).map(i => [i.titulo, i]));
  assert.deepEqual(por['Avance sin su requisito'].afectados, ['Plaza Oeste: Comparativos 20% requiere Criticidad ≥ 100% (tiene 50%)']);
  assert.equal(por['Avance sin su requisito'].sev, 'serious');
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

test('registro: no se avanza sin requisitos, ni aunque la hoja ya traiga el error', () => {
  assert.equal(validarRegistro([0.75, 0, 0, 0, 0], C.comp, 0.2).motivo, 'Requiere Criticidad al 100%.');
  assert.equal(validarRegistro([1, 0, 0, 0, 0], C.crono, 0.5).motivo, 'Requiere Fichas técnicas en 25% o más.');
  assert.equal(validarRegistro([1, 1, 1, 0.75, 0.8], C.pres, 1).motivo, 'Requiere Cronograma al 100%.');   // «depende» al 100%
  assert.match(validarRegistro([0.5, 0, 0.2, 0, 0], C.comp, 0.4).motivo, /Requiere Criticidad al 100%/);   // error previo en el mismo criterio
  assert.equal(validarRegistro([0.5, 0, 0.2, 0, 0], C.fichas, 0.25).ok, true);    // el error previo de otro criterio no bloquea
});

test('registro: corregir hacia atrás pide motivo y no deja huérfano a otro criterio', () => {
  const v = validarRegistro([1, 0.5, 0, 0, 0], C.fichas, 0.25);
  assert.deepEqual([v.ok, v.retroceso, v.pideNota, v.pideEvidencia], [true, true, true, false]);
  assert.match(validarRegistro([1, 0, 0.4, 0, 0], C.crit, 0.75).motivo, /Comparativos \(40%\) depende de que Criticidad siga al 100%: corrige primero Comparativos/);
  assert.equal(validarRegistro([0.5, 0, 0.2, 0, 0], C.comp, 0).ok, true);          // corregir el error de la hoja sí se puede
  assert.equal(validarRegistro([0.5, 0, 0.2, 0, 0], C.pres, 0.3).ok, false);
});

test('construir conserva el número real de fila aunque haya filas vacías (lo usa el registro)', () => {
  const t = [['Condominio', 'Criticidad'], ['Uno', '25%'], ['', ''], ['Dos', '50%']];
  assert.deepEqual(construir(t, HOY).rows.map(r => [r.nombre, r.fila]), [['Uno', 2], ['Dos', 4]]);
});

test('calidad: un criterio al 100% exige sus dependencias al 100%', () => {
  const t = [['Condominio', 'Criticidad', 'Fichas Técnicas', 'Comparativos', 'Cronograma', 'Presupuesto'], ['Prisa', '100%', '100%', '100%', '50%', '100%']];
  const i = revisarCalidad(construir(t, HOY)).find(x => x.titulo === 'Avance sin su requisito');
  assert.deepEqual(i.afectados, ['Prisa: Presupuesto 100% requiere Cronograma ≥ 100% (tiene 50%)']);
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

test('proyectos: une por nombre sin acentos ni mayúsculas, cuenta solo los activos y ordena por número', () => {
  const D = construir([['Condominio', 'Criticidad'], ['Torre Ñandú', '0%'], ['Otro', '0%']], HOY);
  const P = leerProyectos([['Condominio', 'No.', 'Proyecto', 'Estatus'], ['torre nandu', '10', 'Bombas', ''], ['TORRE ÑANDÚ', '2', 'Pintura', 'En curso'],
    ['Torre Ñandú', '3', 'Gas', 'Terminado'], ['Fantasma', '1', 'Muro', 'Activo'], ['', '', '', '']], D.rows);
  assert.deepEqual([P.configurada, P.total, P.activos], [true, 4, 2]);
  assert.deepEqual(P.porFila.get(D.rows[0].id).map(p => p.numero), ['2', '10']);
  assert.deepEqual(P.sinCondominio.map(p => p.condominio), ['Fantasma']);
  assert.equal(leerProyectos([['Algo', 'Otra']], D.rows).configurada, false);
  assert.equal(leerProyectos(undefined, D.rows).configurada, false);
});
