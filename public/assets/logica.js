// Cálculos del tablero: interpreta la hoja y obtiene cifras, estados y revisiones de calidad.
// No dibuja nada; lo usan la pantalla y las pruebas. Cada regla está explicada en docs/MANUAL.md.
import { CONFIG } from './config.js';

const ETAPAS = CONFIG.etapas;
const K = ETAPAS.length;
const PESO_TOTAL = ETAPAS.reduce((a, e) => a + (+e.peso || 0), 0) || 1;
const PESOS_IGUALES = ETAPAS.every(e => e.peso === ETAPAS[0].peso);
const TODOS = ETAPAS.map((_, i) => i);   // índices de todas las etapas, en el orden de la hoja

const COLS = {
  activo:      { label: 'Activo PM',        alias: ['activo pm', 'activo', 'frente activo'], requerida: false },
  nombre:      { label: 'Condominio',       alias: ['condominio', 'nombre', 'inmueble'], requerida: true },
  inicio:      { label: 'Fecha inicio',     alias: ['fecha inicio', 'fecha de inicio', 'inicio'], requerida: false },
  compromiso:  { label: 'Fecha compromiso', alias: ['fecha compromiso', 'compromiso', 'fecha entrega', 'fecha de entrega', 'fecha limite'], requerida: false },
  responsable: { label: 'Responsable',      alias: ['responsable', 'encargado', 'owner'], requerida: false },
  bloqueo:     { label: 'Bloqueo',          alias: ['bloqueo', 'bloqueos', 'impedimento'], requerida: false },
  siguiente:   { label: 'Siguiente acción',  alias: ['siguiente accion', 'proxima accion', 'siguiente paso'], requerida: false },
};

const ESTADOS = {
  vencido:        { label: 'Vencido',        sev: 'crit',    rank: 0, regla: () => 'Pasó su fecha compromiso y el entregable no está al 100%.' },
  atrasado:       { label: 'Atrasado',       sev: 'crit',    rank: 1, regla: u => `Avance real más de ${-u.atraso * 100} pp por debajo del avance planeado.` },
  en_riesgo:      { label: 'En riesgo',      sev: 'serious', rank: 2, regla: u => `Entre ${-u.riesgo * 100} y ${-u.atraso * 100} pp por debajo del plan.` },
  en_espera:      { label: 'En espera',      sev: 'warn',    rank: 3, regla: () => 'Fuera del frente activo, con trabajo iniciado.' },
  en_curso:       { label: 'En curso',       sev: 'info',    rank: 4, regla: () => 'Frente activo con avance, sin fechas para medir puntualidad.' },
  por_iniciar:    { label: 'Por iniciar',    sev: 'info',    rank: 5, regla: () => 'Frente activo en 0%.' },
  en_tiempo:      { label: 'En tiempo',      sev: 'good',    rank: 6, regla: u => `A menos de ${-u.riesgo * 100} pp del plan, o adelantado.` },
  entregado:      { label: 'Entregado',      sev: 'good',    rank: 7, regla: () => 'Todas las etapas al 100%.' },
  backlog:        { label: 'Sin iniciar',    sev: 'neutral', rank: 8, regla: () => 'Fuera del frente activo y sin avance.' },
  sin_clasificar: { label: 'Sin clasificar', sev: 'neutral', rank: 9, regla: () => '"Activo PM" vacío: no entra en ningún filtro de frente.' },
};

const clamp01 = v => Math.max(0, Math.min(1, v));
function norm(s) { return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }

function parsePct(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return isNaN(v) ? null : clamp01(v > 1 ? v / 100 : v);
  const s = String(v).trim().replace(/\s/g, '');
  if (!s) return null;
  const n = parseFloat(s.replace('%', '').replace(',', '.'));
  if (isNaN(n)) return null;
  return clamp01(s.endsWith('%') ? n / 100 : (n > 1 ? n / 100 : n));
}

function parseBool(v) {
  if (v === true || v === false) return v;
  const s = norm(v);
  if (!s) return null;
  if (['true', 'verdadero', 'si', '1', 'x', 'activo'].includes(s)) return true;
  if (['false', 'falso', 'no', '0', 'inactivo'].includes(s)) return false;
  return null;
}

function mkDate(y, m, d) { const dt = new Date(y, m - 1, d); return dt.getMonth() === m - 1 ? dt : null; }
function parseDate(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return mkDate(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);
  if (m) { let y = +m[3]; if (y < 100) y += 2000; return CONFIG.formatoFecha === 'MDY' ? mkDate(y, +m[1], +m[2]) : mkDate(y, +m[2], +m[1]); }
  m = norm(s).match(/^(\d{1,2})(?: de)? ([a-z]{3})[a-z.]*(?: de)? (\d{4})$/);
  if (m) { const k = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'].indexOf(m[2]); if (k >= 0) return mkDate(+m[3], k + 1, +m[1]); }
  return null;
}

function mapearColumnas(header) {
  const h = header.map(norm);
  const find = aliases => { for (const a of aliases) { const i = h.indexOf(norm(a)); if (i >= 0) return i; } return -1; };
  const idx = {};
  for (const k in COLS) idx[k] = find(COLS[k].alias);
  ETAPAS.forEach(e => { idx['e_' + e.key] = find(e.alias); });
  idx.total = CONFIG.total ? find(CONFIG.total.alias) : -1;
  return idx;
}

function clasificar(r, hoy) {
  if (r.actual >= K) return 'entregado';
  if (r.compromiso) {
    const fin = new Date(r.compromiso); fin.setHours(23, 59, 59, 999);
    if (hoy > fin) return 'vencido';
    if (r.inicio && r.compromiso > r.inicio) {
      r.plan = clamp01((hoy - r.inicio) / (r.compromiso - r.inicio));
      r.desv = r.avance - r.plan;
      if (r.desv < CONFIG.umbrales.atraso) return 'atrasado';
      if (r.desv < CONFIG.umbrales.riesgo) return 'en_riesgo';
      return 'en_tiempo';
    }
  }
  if (r.activo === null) return 'sin_clasificar';
  if (r.activo) return r.avance > 0 ? 'en_curso' : 'por_iniciar';
  return r.avance > 0 ? 'en_espera' : 'backlog';
}

// tabla: filas de la hoja; la primera es el encabezado.
function construir(tabla, hoy) {
  const filas = (tabla || []).filter(r => r && r.some(c => String(c ?? '').trim() !== ''));
  if (!filas.length) throw new Error('La hoja está vacía.');
  const idx = mapearColumnas(filas[0]);
  if (idx.nombre < 0) throw new Error('No encontré la columna "Condominio" en la primera fila de la hoja.');
  const faltan = ETAPAS.filter(e => idx['e_' + e.key] < 0).map(e => e.label);
  const cell = (r, i) => (i >= 0 ? r[i] : undefined);
  const txt = (r, i) => String(cell(r, i) ?? '').trim();
  const rows = [];
  filas.slice(1).forEach((r, n) => {
    const nombreRaw = String(cell(r, idx.nombre) ?? '');
    const nombre = nombreRaw.trim().replace(/\s+/g, ' ');
    if (!nombre) return;
    const etapas = ETAPAS.map(e => parsePct(cell(r, idx['e_' + e.key])));
    const vals = etapas.map(v => v ?? 0);
    // Avance oficial = columna «Entregable» de la hoja (fórmula ponderada). Respaldo: Σ peso × etapa.
    const avanceCalc = ETAPAS.reduce((a, e, i) => a + (+e.peso || 0) * vals[i], 0) / PESO_TOTAL;
    const totalHoja = parsePct(cell(r, idx.total));
    const avance = totalHoja ?? avanceCalc;
    let actual = vals.findIndex(v => v < 1); if (actual < 0) actual = K;
    const inicio = parseDate(txt(r, idx.inicio));
    let compromiso = parseDate(txt(r, idx.compromiso)), provisional = false;
    if (!compromiso && inicio && CONFIG.plazoEstandarDias > 0) { compromiso = new Date(inicio.getTime() + CONFIG.plazoEstandarDias * 864e5); provisional = true; }
    const row = {
      id: rows.length, fila: n + 2, nombre, nombreRaw,
      activo: idx.activo >= 0 ? parseBool(cell(r, idx.activo)) : true,
      etapas, vals, avance, avanceCalc, totalHoja, actual, completo: actual >= K,
      inicio, compromiso, provisional,
      responsable: txt(r, idx.responsable), bloqueo: txt(r, idx.bloqueo), siguiente: txt(r, idx.siguiente),
      plan: null, desv: null,
    };
    row.estado = clasificar(row, hoy);
    rows.push(row);
  });
  return { rows, idx, faltan };
}

function filtrar(rows, alcance) {
  if (alcance === 'activos') return rows.filter(r => r.activo === true);
  if (alcance === 'avance') return rows.filter(r => r.avance > 0);
  return rows;
}

// ---------- Botón «Criterios» ----------
// sel = posiciones de las etapas elegidas. Con todas, el avance es el oficial («Entregable»).
// Con una parte: avance = Σ peso × % de las elegidas ÷ Σ sus pesos; «completo» = elegidas al 100%.
// Estado, puntualidad y calidad no cambian: siempre usan el entregable completo.
function indicesDe(claves) {
  const set = new Set(Array.isArray(claves) ? claves : []);
  const sel = TODOS.filter(i => set.has(ETAPAS[i].key));
  return sel.length ? sel : TODOS.slice();          // lista vacía o inválida = todas
}

const pesoDe = (sel = TODOS) => sel.reduce((a, i) => a + (+ETAPAS[i].peso || 0), 0) || 1;

function aplicarCriterios(rows, sel = TODOS) {
  if (sel.length >= K) return rows;
  const p = pesoDe(sel);
  return rows.map(r => ({
    ...r,
    avanceOficial: r.avance,
    avance: sel.reduce((a, i) => a + (+ETAPAS[i].peso || 0) * r.vals[i], 0) / p,
    completo: sel.every(i => r.vals[i] >= 1),
  }));
}

function analizar(rows, sel = TODOS) {
  const n = rows.length;
  const pesoSel = pesoDe(sel);
  const cerrados = i => rows.filter(r => r.vals[i] >= 1).length;
  const funnel = sel.map(i => {
    const e = ETAPAS[i];
    let completo = 0, proceso = 0, espera = 0, suma = 0;
    rows.forEach(r => {
      const v = r.vals[i]; suma += v;
      if (v >= 1) completo++; else if (v > 0) proceso++;
      if (i > 0 && r.vals[i - 1] >= 1 && v < 1) espera++;
    });
    return { etapa: e, i, completo, proceso, pendiente: n - completo - proceso, espera, aporte: n ? ((+e.peso || 0) * suma / n) / pesoSel : 0 };
  });
  // Cuello de botella (TOC): la etapa con más condominios esperando con la etapa previa (de la hoja) terminada
  let cuello = null;
  funnel.filter(f => f.i > 0).forEach(f => { if (f.espera > 0 && (!cuello || f.espera > cuello.espera)) cuello = f; });
  // Etapa sin salida: la primera que no ha cerrado ninguno aunque la previa sí tenga cerrados
  const sinSalida = funnel.find(f => f.i > 0 && f.completo === 0 && cerrados(f.i - 1) > 0) || null;
  const ultima = sel[sel.length - 1];
  const conCompromiso = rows.filter(r => r.compromiso);
  const cuenta = k => rows.filter(r => r.estado === k).length;
  return {
    n, funnel, cuello, sinSalida, sel, parcial: sel.length < K, pesoSel,
    avance: n ? rows.reduce((a, r) => a + r.avance, 0) / n : 0,
    entregados: rows.filter(r => r.completo).length,
    enElaboracion: rows.filter(r => r.vals[ultima] > 0 && r.vals[ultima] < 1).length,
    conAvance: rows.filter(r => r.avance > 0).length,
    conFechas: conCompromiso.length > 0,
    conCompromiso: conCompromiso.length,
    provisionales: conCompromiso.filter(r => r.provisional).length,
    enTiempo: conCompromiso.filter(r => r.estado === 'en_tiempo' || r.estado === 'entregado').length,
    vencidos: cuenta('vencido'), atrasados: cuenta('atrasado'), enRiesgo: cuenta('en_riesgo'),
    enEspera: cuenta('en_espera'), porIniciar: cuenta('por_iniciar'),
  };
}

function pctTxt(v, d = 0) { return v == null ? '—' : (v * 100).toFixed(d) + '%'; }

function revisarCalidad(D) {
  const { rows, idx, faltan } = D;
  const out = [];
  const add = (sev, titulo, detalle, afectados) => { if (afectados.length) out.push({ sev, titulo, detalle, afectados }); };
  if (faltan.length) out.push({ sev: 'crit', titulo: 'Faltan columnas de etapa', detalle: 'No encontré: ' + faltan.join(', ') + '. Se cuentan como 0%. Revisa el encabezado de la hoja.', afectados: [] });
  const etiquetaTotal = CONFIG.total ? CONFIG.total.label : 'Entregable';
  if (idx.total < 0) out.push({ sev: 'warn', titulo: `No hay columna «${etiquetaTotal}»`, detalle: 'El avance se calcula con los pesos del tablero en lugar de la fórmula de la hoja.', afectados: [] });
  else {
    const tol = (CONFIG.total && CONFIG.total.tolerancia) || 0.005;
    add('serious', `«${etiquetaTotal}» no coincide con la ponderación`, `La cifra de la hoja difiere de Σ peso × etapa con los pesos del tablero. Si cambió la fórmula de la hoja, pide que actualicen los pesos del tablero; si una celda tiene un valor escrito a mano, restaura la fórmula.`,
      rows.filter(r => r.totalHoja != null && Math.abs(r.totalHoja - r.avanceCalc) > tol).map(r => `${r.nombre}: hoja ${pctTxt(r.totalHoja)} · pesos ${pctTxt(r.avanceCalc)}`));
    add('warn', `«${etiquetaTotal}» vacío`, 'Sin valor en la hoja; se usa el cálculo con los pesos del tablero.', rows.filter(r => r.totalHoja == null).map(r => r.nombre));
  }
  if (idx.compromiso < 0 && idx.inicio < 0) out.push({ sev: 'serious', titulo: 'No hay columna "Fecha compromiso"', detalle: 'Sin fecha comprometida el tablero no puede distinguir lo atrasado de lo que va en tiempo. Agrega "Fecha inicio" y "Fecha compromiso" a cada condominio del frente activo.', afectados: [] });
  else {
    add('serious', 'Frente activo sin fechas', 'Activos sin "Fecha inicio" ni "Fecha compromiso": no se puede medir si van tarde.', rows.filter(r => r.activo && !r.compromiso && r.actual < K).map(r => r.nombre));
    add('warn', 'Compromiso provisional de ' + CONFIG.plazoEstandarDias + ' días', 'Tienen fecha de inicio pero no compromiso; se usa el plazo estándar. Confirma la fecha real con el comité.', rows.filter(r => r.provisional && r.actual < K).map(r => r.nombre));
  }
  add('serious', 'Avance fuera de secuencia', 'Una etapa posterior tiene más avance que la anterior. Puede ser trabajo en paralelo válido o un error de captura: confírmalo antes de presentar.',
    rows.filter(r => r.vals.some((v, i) => i > 0 && v > r.vals[i - 1])).map(r => {
      const i = r.vals.findIndex((v, j) => j > 0 && v > r.vals[j - 1]);
      return `${r.nombre}: ${ETAPAS[i].label} ${pctTxt(r.vals[i])} con ${ETAPAS[i - 1].label} ${pctTxt(r.vals[i - 1])}`;
    }));
  if (idx.activo >= 0) add('warn', '"Activo PM" vacío', 'No entran en el filtro de frente activo. Marca TRUE o FALSE.', rows.filter(r => r.activo === null).map(r => r.nombre));
  add('warn', 'Porcentajes vacíos', 'Una celda vacía se cuenta como 0%. Escribe 0% si la etapa no ha iniciado.',
    rows.filter(r => r.etapas.some(v => v === null)).map(r => `${r.nombre} (${ETAPAS.filter((e, i) => r.etapas[i] === null).map(e => e.label).join(', ')})`));
  const vistos = {}; rows.forEach(r => { const k = norm(r.nombre); vistos[k] = (vistos[k] || 0) + 1; });
  add('warn', 'Condominios duplicados', 'El mismo nombre aparece más de una vez; el promedio lo cuenta doble.', Object.keys(vistos).filter(k => vistos[k] > 1).map(k => rows.find(r => norm(r.nombre) === k).nombre));
  add('neutral', 'Nombres con espacios sobrantes', 'No afectan este tablero, pero rompen cruces con otras hojas (BUSCARV, Power BI).', rows.filter(r => r.nombreRaw !== r.nombreRaw.trim() || /\s{2,}/.test(r.nombreRaw)).map(r => `"${r.nombreRaw}"`));
  const rank = { crit: 0, serious: 1, warn: 2, neutral: 3 };
  return out.sort((a, b) => rank[a.sev] - rank[b.sev]);
}

// Historial: misma estructura + columna "Fecha". Devuelve [{fecha, rows}] ordenado.
function construirHistorial(tabla) {
  const filas = (tabla || []).filter(r => r && r.some(c => String(c ?? '').trim() !== ''));
  if (filas.length < 2) return [];
  const iF = filas[0].map(norm).indexOf('fecha');
  if (iF < 0) return [];
  const head = filas[0].filter((_, j) => j !== iF);
  const grupos = {};
  filas.slice(1).forEach(r => {
    const f = String(r[iF] ?? '').trim(); if (!f) return;
    (grupos[f] = grupos[f] || []).push(r.filter((_, j) => j !== iF));
  });
  return Object.keys(grupos).map(f => {
    const fecha = parseDate(f); if (!fecha) return null;
    return { fecha, rows: construir([head, ...grupos[f]], fecha).rows };
  }).filter(Boolean).sort((a, b) => a.fecha - b.fecha);
}

function serieHistorial(hist, nombres, sel = TODOS) {
  const set = new Set(nombres.map(norm));
  return hist.map(h => {
    const rs = aplicarCriterios(h.rows.filter(r => set.has(norm(r.nombre))), sel);
    return { fecha: h.fecha, avance: rs.length ? rs.reduce((a, r) => a + r.avance, 0) / rs.length : 0, entregados: rs.filter(r => r.completo).length, n: rs.length };
  }).filter(p => p.n > 0);
}

function pronostico(serie) {
  if (serie.length < 2) return null;
  const pts = serie.slice(-8);
  const t0 = pts[0].fecha.getTime(), DIA = 864e5;
  const xs = pts.map(p => (p.fecha.getTime() - t0) / DIA), ys = pts.map(p => p.avance);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0, den = 0; xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
  const pendiente = den ? num / den : 0;               // avance por día
  const ultimo = pts[pts.length - 1];
  const semanal = pendiente * 7;
  if (pendiente <= 1e-5) return { semanal, eta: null, ultimo, puntos: pts.length };
  const dias = (1 - ultimo.avance) / pendiente;
  return { semanal, eta: new Date(ultimo.fecha.getTime() + dias * DIA), ultimo, puntos: pts.length };
}

export {
  ETAPAS, K, PESO_TOTAL, PESOS_IGUALES, COLS, ESTADOS, norm, parsePct, parseBool, parseDate,
  construir, filtrar, indicesDe, aplicarCriterios, analizar, pctTxt, revisarCalidad, construirHistorial, serieHistorial, pronostico,
};
