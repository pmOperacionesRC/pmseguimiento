// Cálculos del tablero: interpreta la hoja y obtiene cifras, estados, siguiente paso y revisiones de calidad.
// No dibuja nada; lo usan la pantalla y las pruebas. Cada regla está explicada en docs/MANUAL.md (sección 4).
import { CONFIG } from './config.js';

const ETAPAS = CONFIG.etapas;
const K = ETAPAS.length;
const PESO_TOTAL = ETAPAS.reduce((a, e) => a + (+e.peso || 0), 0) || 1;
const PESOS_IGUALES = ETAPAS.every(e => e.peso === ETAPAS[0].peso);
const TODOS = ETAPAS.map((_, i) => i);                              // posiciones de todos los criterios
const POS = Object.fromEntries(ETAPAS.map((e, i) => [e.key, i]));   // clave del criterio → posición
const EPS = 1e-6;                                                   // tolerancia para comparar porcentajes
const DIA = 864e5;

// Columnas que reconoce la hoja además de los criterios. Las opcionales se activan solas al existir.
// soloConTiempo: solo se usan (y se piden) con los estados de tiempo encendidos.
const COLS = {
  id:            { label: 'ID',                       alias: ['id', 'clave', 'folio'] },
  activo:        { label: 'Activo PM',                alias: ['activo pm', 'activo', 'frente activo'] },
  nombre:        { label: 'Condominio',               alias: ['condominio', 'nombre', 'inmueble'], requerida: true },
  administrador: { label: 'Administrador',            alias: ['administrador', 'administradora', 'admin'] },
  ciudad:        { label: 'Ciudad',                   alias: ['ciudad', 'plaza', 'zona', 'region'] },
  asamblea:      { label: 'Próxima asamblea',         alias: ['proxima asamblea', 'fecha proxima asamblea', 'fecha de la proxima asamblea', 'fecha asamblea', 'fecha de asamblea', 'asamblea'] },
  ultimaAsamblea: { label: 'Última asamblea',          alias: ['ultima asamblea', 'fecha ultima asamblea', 'fecha de la ultima asamblea'] },
  actividades:   { label: 'Actividades ruta crítica', alias: ['actividades ruta critica', 'actividades de la ruta critica', 'actividades'] },
  ultimoAC:      { label: 'Ultimo AC',                alias: ['ultimo ac', 'fecha ultimo ac', 'ultimo analisis de criticidad'] },
  responsable:   { label: 'Responsable',              alias: ['responsable', 'encargado', 'owner'] },
  bloqueo:       { label: 'Bloqueo',                  alias: ['bloqueo', 'bloqueos', 'impedimento'] },
  siguiente:     { label: 'Siguiente acción',          alias: ['siguiente accion', 'proxima accion'] },
  inicio:        { label: 'Fecha inicio',             alias: ['fecha inicio', 'fecha de inicio', 'inicio'], soloConTiempo: true },
  compromiso:    { label: 'Fecha compromiso',         alias: ['fecha compromiso', 'compromiso', 'fecha entrega', 'fecha de entrega'], soloConTiempo: true },
};

// Estados de cada condominio. tiempo: true = solo existen con CONFIG.estadosDeTiempo encendido.
const ESTADOS = {
  vencido:        { label: 'Vencido',              sev: 'crit',    rank: 0,  tiempo: true, regla: () => 'Pasó su fecha compromiso y el plan no está aprobado.' },
  atrasado:       { label: 'Atrasado',             sev: 'crit',    rank: 1,  tiempo: true, regla: u => `Avance real más de ${-u.atraso * 100} pp por debajo del avance planeado.` },
  en_riesgo:      { label: 'En riesgo',            sev: 'serious', rank: 2,  tiempo: true, regla: u => `Entre ${-u.riesgo * 100} y ${-u.atraso * 100} pp por debajo del plan.` },
  en_aprobacion:  { label: 'Esperando aprobación', sev: 'serious', rank: 3,  regla: () => 'Su siguiente hito es una aprobación: Dirección de Operaciones, mesa directiva o gerencias.' },
  en_espera:      { label: 'En espera',            sev: 'warn',    rank: 4,  regla: () => 'Fuera del frente activo, con trabajo iniciado.' },
  en_curso:       { label: 'En curso',             sev: 'info',    rank: 5,  regla: () => 'Frente activo con avance.' },
  por_iniciar:    { label: 'Por iniciar',          sev: 'info',    rank: 6,  regla: () => 'Frente activo en 0%.' },
  en_tiempo:      { label: 'En tiempo',            sev: 'good',    rank: 7,  tiempo: true, regla: u => `A menos de ${-u.riesgo * 100} pp del plan, o adelantado.` },
  entregado:      { label: 'Plan aprobado',        sev: 'good',    rank: 8,  regla: () => 'Los 5 criterios al 100%: presupuesto aprobado por PM y gerencias.' },
  backlog:        { label: 'Sin iniciar',          sev: 'neutral', rank: 9,  regla: () => 'Fuera del frente activo y sin avance.' },
  sin_clasificar: { label: 'Sin clasificar',       sev: 'neutral', rank: 10, regla: () => '"Activo PM" vacío: no entra en ningún filtro de frente.' },
};

const clamp01 = v => Math.max(0, Math.min(1, v));
function norm(s) { return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }

// ---------- Lectura de celdas ----------

/** Porcentaje de una celda → número entre 0 y 1 ("80%", "0.8", "80", 80). Vacío o inválido → null. */
function parsePct(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return isNaN(v) ? null : clamp01(v > 1 ? v / 100 : v);
  const s = String(v).trim().replace(/\s/g, '');
  if (!s) return null;
  const n = parseFloat(s.replace('%', '').replace(',', '.'));
  if (isNaN(n)) return null;
  return clamp01(s.endsWith('%') ? n / 100 : (n > 1 ? n / 100 : n));
}

/** TRUE/FALSE de una celda (acepta verdadero, sí, x…). Vacío o no reconocido → null. */
function parseBool(v) {
  if (v === true || v === false) return v;
  const s = norm(v);
  if (!s) return null;
  if (['true', 'verdadero', 'si', '1', 'x', 'activo'].includes(s)) return true;
  if (['false', 'falso', 'no', '0', 'inactivo'].includes(s)) return false;
  return null;
}

function mkDate(y, m, d) { const dt = new Date(y, m - 1, d); return dt.getMonth() === m - 1 ? dt : null; }

/** Fecha de una celda: AAAA-MM-DD, DD/MM/AAAA (o MM/DD según CONFIG) y «9 de abril 2026». Inválida → null. */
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

const soloFecha = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Día y mes sin año → la fecha más cercana a hoy (año anterior, actual o siguiente). */
function cercana(d, mes, y, hoy) {
  if (y) return mkDate(y, mes, d);
  return [hoy.getFullYear() - 1, hoy.getFullYear(), hoy.getFullYear() + 1].map(a => mkDate(a, mes, d)).filter(Boolean)
    .sort((a, b) => Math.abs(a - hoy) - Math.abs(b - hoy))[0] || null;
}

/**
 * Fecha de asamblea tal como se escribe en la hoja. Además de las fechas formales (parseDate) acepta texto:
 * «20 nov», «Jueves 19 de Nov», «25/26 Noviembre», «3 de diciembre 2026», «03/12». Sin año, toma el más cercano a hoy.
 * Si la celda trae varias fechas, usa la más temprana (la fecha límite queda del lado seguro) y lo marca.
 * @returns {{ fecha: Date|null, texto: boolean, varias: boolean }}  texto = no venía como fecha formal (se avisa en Calidad)
 */
function fechaAsamblea(v, hoy = new Date()) {
  const s = String(v ?? '').trim();
  if (!s) return { fecha: null, texto: false, varias: false };
  const formal = parseDate(s);
  if (formal) return { fecha: formal, texto: false, varias: false };
  const n = norm(s), fechas = [];
  const conMes = /(\d{1,2})(?:\s*(?:\/|-|y|o|al)\s*\d{1,2})*\s*(?:de\s+)?(ene|feb|mar|abr|may|jun|jul|ago|sept?|oct|nov|dic)[a-z]*\.?(?:\s*(?:de|del)?\s*(\d{4}))?/g;
  for (const m of n.matchAll(conMes)) fechas.push(cercana(+m[1], MESES.indexOf(m[2].slice(0, 3)) + 1, m[3] ? +m[3] : null, hoy));
  if (!fechas.length) {
    for (const m of n.matchAll(/(?:^|[^\d\/])(\d{1,2})\/(\d{1,2})(?![\d\/])/g)) {
      fechas.push(CONFIG.formatoFecha === 'MDY' ? cercana(+m[2], +m[1], null, hoy) : cercana(+m[1], +m[2], null, hoy));
    }
  }
  const validas = fechas.filter(Boolean).sort((a, b) => a - b);
  return { fecha: validas[0] || null, texto: true, varias: validas.length > 1 };
}

/** «*», «-», «n/a»… en una celda de texto cuentan como vacío. */
const vacioSiMarca = t => (/^([-*—.?x]+|n\/?a|pendiente)$/i.test(t) ? '' : t);

function mapearColumnas(header) {
  const h = header.map(norm);
  const find = aliases => { for (const a of aliases) { const i = h.indexOf(norm(a)); if (i >= 0) return i; } return -1; };
  const idx = {};
  for (const k in COLS) idx[k] = find(COLS[k].alias);
  ETAPAS.forEach(e => { idx['e_' + e.key] = find(e.alias); });
  idx.total = CONFIG.total ? find(CONFIG.total.alias) : -1;
  return idx;
}

// ---------- Hitos, siguiente paso y complejidad ----------

/** Hito alcanzado por un criterio con valor v: el nivel más alto con valor ≤ v, o null si no llega al primero. */
function nivelAlcanzado(etapa, v) {
  return [...(etapa.niveles || [])].reverse().find(n => v + EPS >= n.valor) || null;
}

/** Siguiente hito de un criterio con valor v: el primer nivel con valor > v, o null si ya está al 100%. */
function nivelSiguiente(etapa, v) {
  if (v + EPS >= 1) return null;
  return (etapa.niveles || []).find(n => n.valor > v + EPS) || { valor: 1, hito: 'Completar', hace: etapa.responsable, registra: etapa.responsable };
}

/** ¿Puede avanzar el criterio i? Sí, si no está al 100% y todos sus requisitos («depende») lo están. */
const disponible = (vals, i) => vals[i] < 1 - EPS && (ETAPAS[i].depende || []).every(k => vals[POS[k]] >= 1 - EPS);

/**
 * Siguiente paso de un condominio.
 * Entre los criterios que pueden avanzar, se prefiere la ruta principal (Criticidad → Comparativos → Presupuesto)
 * sobre los paralelos (Fichas, Cronograma); a igualdad, el orden de la hoja.
 * @param {number[]} vals  avance de cada criterio (0–1), en el orden de CONFIG.etapas
 * @returns {null | { i, etapa, nivel, hace, aprobacion, paralelos: string[] }}  null = plan aprobado
 */
function siguientePaso(vals) {
  const abiertos = TODOS.filter(i => disponible(vals, i));
  if (!abiertos.length) return null;
  const i = abiertos.find(j => !ETAPAS[j].paralelo) ?? abiertos[0];
  const etapa = ETAPAS[i], nivel = nivelSiguiente(etapa, vals[i]);
  return {
    i, etapa, nivel, hace: nivel.hace, aprobacion: !!nivel.aprobacion,
    paralelos: abiertos.filter(j => j !== i).map(j => ETAPAS[j].label),
  };
}

/** Clase de complejidad por número de actividades de la ruta crítica: 'Baja' | 'Media' | 'Alta' | null. */
function complejidadDe(n) {
  if (n == null || isNaN(n)) return null;
  const c = CONFIG.complejidad;
  return n <= c.baja ? 'Baja' : n <= c.media ? 'Media' : 'Alta';
}

// ---------- Requisitos y registro de hitos ----------

/**
 * Requisitos no cumplidos de un condominio, con las reglas de CONFIG.etapas:
 *   requiere: { criterio: mínimo }  en cada nivel alcanzado (el primero cuenta en cuanto el criterio arranca)
 *   depende:  ['criterio']          al 100% para que el criterio pueda estar al 100%
 * @param {number[]} vals  avance de cada criterio (0–1)
 * @returns {{ j: number, k: number, min: number, clave: string }[]}  j = criterio que falla · k = el que le falta
 */
function faltantes(vals) {
  return ETAPAS.flatMap((e, j) => {
    const v = vals[j]; if (!(v > 0)) return [];
    const reglas = (e.niveles || []).filter((nv, n) => v + EPS >= nv.valor || n === 0).flatMap(nv => Object.entries(nv.requiere || {}));
    if (v + EPS >= 1) reglas.push(...(e.depende || []).map(k => [k, 1]));
    const vistos = new Set();
    return reglas.map(([k, min]) => ({ j, k: POS[k], min }))
      .filter(f => vals[f.k] + EPS < f.min && !vistos.has(f.k) && vistos.add(f.k))
      .map(f => ({ ...f, clave: `${j}>${f.k}` }));
  });
}

const minimoTxt = m => m + EPS >= 1 ? 'al 100%' : `en ${pctTxt(m)} o más`;

/**
 * ¿Se puede registrar que el criterio i pasa a «valor»? Lo usan la pestaña Registrar (para habilitar botones)
 * y el servidor (api/registrar.js), así que la regla es una sola.
 *   · valor debe ser 0 o uno de los niveles del criterio, y distinto del actual
 *   · para avanzar, el criterio debe cumplir todos sus requisitos
 *   · ningún registro puede romper un requisito de otro criterio (p. ej., bajar Criticidad con Comparativos iniciado);
 *     los errores que la hoja ya traía en otros criterios no bloquean: se ven en «Calidad de datos»
 * @param {number[]} vals   avance actual de cada criterio (0–1)
 * @param {number}   i      posición del criterio
 * @param {number}   valor  porcentaje nuevo (0–1)
 * @returns {{ ok: boolean, motivo?: string, nivel?: object|null, retroceso?: boolean, pideEvidencia?: boolean, pideNota?: boolean }}
 */
function validarRegistro(vals, i, valor) {
  const e = ETAPAS[i];
  if (!e) return { ok: false, motivo: 'Ese criterio no existe en el plan.' };
  if (typeof valor !== 'number' || ![0, ...(e.niveles || []).map(n => n.valor)].some(v => Math.abs(v - valor) < EPS)) {
    return { ok: false, motivo: `${e.label}: ${pctTxt(valor)} no es un hito del criterio.` };
  }
  if (Math.abs(vals[i] - valor) < EPS) return { ok: false, motivo: `${e.label} ya está en ${pctTxt(valor)}.` };
  const nuevos = vals.slice(); nuevos[i] = valor;
  const despues = faltantes(nuevos), antes = new Set(faltantes(vals).map(f => f.clave));
  // Al avanzar, el propio criterio debe cumplir todos sus requisitos (aunque la hoja ya trajera el error).
  // En cualquier caso, no puede aparecer un requisito roto nuevo en otro criterio.
  const nueva = (valor > vals[i] && despues.find(f => f.j === i)) || despues.find(f => f.j !== i && !antes.has(f.clave));
  if (nueva) {
    const ej = ETAPAS[nueva.j], ek = ETAPAS[nueva.k];
    return { ok: false, motivo: nueva.j === i
      ? `Requiere ${ek.label} ${minimoTxt(nueva.min)}.`
      : `${ej.label} (${pctTxt(nuevos[nueva.j])}) depende de que ${ek.label} siga ${minimoTxt(nueva.min)}: corrige primero ${ej.label}.` };
  }
  const nivel = valor > 0 ? nivelAlcanzado(e, valor) : null;
  const retroceso = valor < vals[i];
  return { ok: true, nivel, retroceso, pideEvidencia: !retroceso && !!(nivel && nivel.aprobacion), pideNota: retroceso };
}

// ---------- Proyectos (pestaña «Proyectos» de la hoja: una fila por proyecto) ----------

const PCOLS = {
  condominio: ['condominio', 'nombre', 'inmueble'],
  numero: ['numero', 'no', 'no.', 'num', 'folio', '#'],
  titulo: ['titulo', 'proyecto', 'nombre del proyecto', 'descripcion'],
  estado: ['estado', 'estatus', 'status'],
};

/**
 * Lee la pestaña «Proyectos» y la une con los condominios por nombre (sin importar acentos ni mayúsculas).
 * Estado vacío cuenta como «Activo»; Terminado, Cancelado o En pausa no son activos.
 * @param {string[][]} tabla  filas crudas de la pestaña (encabezado en la primera)
 * @param {object[]}   rows   condominios interpretados (construir)
 * @returns {{ configurada: boolean, porFila: Map<number, object[]>, sinCondominio: object[], activos: number, total: number }}
 *   porFila: id del condominio → sus proyectos activos ({ numero, titulo, estado }) ordenados por número
 */
function leerProyectos(tabla, rows = []) {
  const out = { configurada: false, porFila: new Map(), sinCondominio: [], activos: 0, total: 0 };
  const filas = (tabla || []).filter(f => f && f.some(c => String(c ?? '').trim() !== ''));
  if (!filas.length) return out;
  const h = filas[0].map(norm);
  const col = alias => alias.map(a => h.indexOf(norm(a))).find(i => i >= 0) ?? -1;
  const i = { condominio: col(PCOLS.condominio), numero: col(PCOLS.numero), titulo: col(PCOLS.titulo), estado: col(PCOLS.estado) };
  if (i.condominio < 0 || (i.numero < 0 && i.titulo < 0)) return out;
  out.configurada = true;
  const porNombre = new Map(rows.map(r => [norm(r.nombre), r]));
  for (const f of filas.slice(1)) {
    const t = k => (i[k] >= 0 ? String(f[i[k]] ?? '').trim() : '');
    const p = { condominio: t('condominio'), numero: t('numero'), titulo: t('titulo'), estado: t('estado') || 'Activo' };
    if (!p.numero && !p.titulo) continue;
    p.activo = !/termin|conclu|cerrad|cancel|pausa|suspend/.test(norm(p.estado));
    out.total++;
    const r = porNombre.get(norm(p.condominio));
    if (!r) { out.sinCondominio.push(p); continue; }
    if (!p.activo) continue;
    out.activos++;
    if (!out.porFila.has(r.id)) out.porFila.set(r.id, []);
    out.porFila.get(r.id).push(p);
  }
  for (const l of out.porFila.values()) l.sort((a, b) => a.numero.localeCompare(b.numero, 'es', { numeric: true }) || a.titulo.localeCompare(b.titulo, 'es'));
  return out;
}

const proyectoTxt = p => [p.numero, p.titulo].filter(Boolean).join(' · ');

// ---------- Estados ----------

function clasificar(r, hoy) {
  if (r.completo) return 'entregado';
  if (CONFIG.estadosDeTiempo && r.compromiso) {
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
  if (r.paso && r.paso.aprobacion) return 'en_aprobacion';
  if (r.activo === null) return 'sin_clasificar';
  if (r.activo) return r.avance > 0 ? 'en_curso' : 'por_iniciar';
  return r.avance > 0 ? 'en_espera' : 'backlog';
}

// ---------- Interpretación de la hoja ----------

/**
 * Convierte la hoja en condominios con sus cifras.
 * @param {string[][]} tabla  filas de la hoja; la primera es el encabezado
 * @param {Date} hoy          fecha de referencia (días a la fecha límite, vigencia del análisis, estados de tiempo)
 * @returns {{ rows: object[], idx: object, faltan: string[] }}
 */
function construir(tabla, hoy) {
  // [fila, número de fila en la hoja]: las filas vacías se saltan sin desfasar la numeración (la usa el registro).
  const filas = (tabla || []).map((r, k) => [r, k + 1]).filter(([r]) => r && r.some(c => String(c ?? '').trim() !== ''));
  if (!filas.length) throw new Error('La hoja está vacía.');
  const idx = mapearColumnas(filas[0][0]);
  if (idx.nombre < 0) throw new Error('No encontré la columna "Condominio" en la primera fila de la hoja.');
  const faltan = ETAPAS.filter(e => idx['e_' + e.key] < 0).map(e => e.label);
  const cell = (r, i) => (i >= 0 ? r[i] : undefined);
  const txt = (r, i) => String(cell(r, i) ?? '').trim();
  const hoyDia = soloFecha(hoy);
  const vigencia = new Date(hoyDia); vigencia.setMonth(vigencia.getMonth() - CONFIG.vigenciaAnalisisMeses);
  const rows = [];
  filas.slice(1).forEach(([r, fila]) => {
    const nombreRaw = String(cell(r, idx.nombre) ?? '');
    const nombre = nombreRaw.trim().replace(/\s+/g, ' ');
    if (!nombre) return;
    const etapas = ETAPAS.map(e => parsePct(cell(r, idx['e_' + e.key])));
    const vals = etapas.map(v => v ?? 0);
    // Avance oficial = columna «Entregable» de la hoja (fórmula ponderada). Respaldo: Σ peso × criterio.
    const avanceCalc = ETAPAS.reduce((a, e, i) => a + (+e.peso || 0) * vals[i], 0) / PESO_TOTAL;
    const totalHoja = parsePct(cell(r, idx.total));
    const avance = totalHoja ?? avanceCalc;
    let actual = vals.findIndex(v => v < 1 - EPS); if (actual < 0) actual = K;
    // Fechas: asamblea → fecha límite (solo ordena) · último análisis → vigencia · inicio/compromiso → estados de tiempo
    const asambleaRaw = txt(r, idx.asamblea), fa = fechaAsamblea(asambleaRaw, hoyDia), asamblea = fa.fecha;
    const ultimaRaw = txt(r, idx.ultimaAsamblea), fu = fechaAsamblea(ultimaRaw, hoyDia);
    const fechaLimite = asamblea ? new Date(asamblea.getTime() - CONFIG.diasAntesDeAsamblea * DIA) : null;
    const ultimoAC = parseDate(txt(r, idx.ultimoAC));
    const inicio = CONFIG.estadosDeTiempo ? parseDate(txt(r, idx.inicio)) : null;
    let compromiso = CONFIG.estadosDeTiempo ? parseDate(txt(r, idx.compromiso)) : null, provisional = false;
    if (CONFIG.estadosDeTiempo && !compromiso && inicio && CONFIG.plazoEstandarDias > 0) {
      compromiso = new Date(inicio.getTime() + CONFIG.plazoEstandarDias * DIA); provisional = true;
    }
    const nAct = parseInt(txt(r, idx.actividades), 10);
    const row = {
      id: rows.length, fila, nombre, nombreRaw, clave: txt(r, idx.id),
      activo: idx.activo >= 0 ? parseBool(cell(r, idx.activo)) : true,
      etapas, vals, avance, avanceCalc, totalHoja, actual, completo: actual >= K,
      administrador: vacioSiMarca(txt(r, idx.administrador)), ciudad: vacioSiMarca(txt(r, idx.ciudad)),
      asamblea, asambleaRaw, asambleaTexto: fa.texto, asambleaVarias: fa.varias, fechaLimite,
      ultimaAsamblea: fu.fecha, ultimaRaw, ultimaTexto: fu.texto, ultimaVarias: fu.varias, diasLimite: fechaLimite ? Math.round((soloFecha(fechaLimite) - hoyDia) / DIA) : null,
      actividades: isNaN(nAct) ? null : nAct, complejidad: complejidadDe(isNaN(nAct) ? null : nAct),
      ultimoAC, analisisVencido: !!(ultimoAC && ultimoAC < vigencia),
      inicio, compromiso, provisional,
      responsable: txt(r, idx.responsable), bloqueo: txt(r, idx.bloqueo), siguiente: txt(r, idx.siguiente),
      plan: null, desv: null,
    };
    row.paso = siguientePaso(vals);
    row.estado = clasificar(row, hoy);
    rows.push(row);
  });
  return { rows, idx, faltan, hoy: hoyDia };
}

/** Filtro de alcance: 'todos' | 'activos' (Activo PM = TRUE) | 'avance' (avance mayor a 0). */
function filtrar(rows, alcance) {
  if (alcance === 'activos') return rows.filter(r => r.activo === true);
  if (alcance === 'avance') return rows.filter(r => r.avance > 0);
  return rows;
}

// ---------- Botón «Criterios» ----------
// sel = posiciones de los criterios elegidos. Con todos, el avance es el oficial («Entregable»).
// Con una parte: avance = Σ peso × % de los elegidos ÷ Σ sus pesos; «completo» = elegidos al 100%.
// Estado, siguiente paso y calidad no cambian: siempre usan el plan completo.

/** Claves de criterios → posiciones, en el orden de la hoja. Lista vacía o inválida = todos. */
function indicesDe(claves) {
  const set = new Set(Array.isArray(claves) ? claves : []);
  const sel = TODOS.filter(i => set.has(ETAPAS[i].key));
  return sel.length ? sel : TODOS.slice();
}

const pesoDe = (sel = TODOS) => sel.reduce((a, i) => a + (+ETAPAS[i].peso || 0), 0) || 1;

/** Recalcula avance y «completo» de cada fila con los criterios elegidos (copia; no altera las filas). */
function aplicarCriterios(rows, sel = TODOS) {
  if (sel.length >= K) return rows;
  const p = pesoDe(sel);
  return rows.map(r => ({
    ...r,
    avanceOficial: r.avance,
    avance: sel.reduce((a, i) => a + (+ETAPAS[i].peso || 0) * r.vals[i], 0) / p,
    completo: sel.every(i => r.vals[i] >= 1 - EPS),
  }));
}

// ---------- Cifras del alcance ----------

/** Agrupa filas por una clave y las ordena por fecha límite (las sin fecha al final). */
function agrupar(rows, clave) {
  const g = new Map();
  rows.forEach(r => { const k = clave(r); if (!g.has(k)) g.set(k, []); g.get(k).push(r); });
  for (const lista of g.values()) lista.sort(porFechaLimite);
  return g;
}

/** Orden: fecha límite más próxima primero; sin fecha, al final y por avance. */
function porFechaLimite(a, b) {
  const da = a.diasLimite ?? Infinity, db = b.diasLimite ?? Infinity;
  return da - db || b.avance - a.avance || a.nombre.localeCompare(b.nombre, 'es');
}

/**
 * Cifras de un conjunto de condominios.
 * @param {object[]} rows  filas (ya filtradas por alcance y con criterios aplicados)
 * @param {number[]} sel   posiciones de los criterios elegidos
 * @returns {object} n, avance, entregados, funnel[], cuello, sinSalida, enManos, aprobaciones, …
 *   funnel[i].espera = condominios con los requisitos del criterio al 100% y el criterio incompleto
 *                      (null si el criterio no tiene requisitos)
 *   cuello           = criterio con más espera
 *   sinSalida        = criterio con espera que todavía no cierra ningún condominio
 *   enManos          = Map actor → condominios con trabajo abierto cuyo siguiente paso le toca
 *   aprobaciones     = Map aprobador → condominios esperando su aprobación (por fecha límite)
 */
function analizar(rows, sel = TODOS) {
  const n = rows.length;
  const pesoSel = pesoDe(sel);
  const funnel = sel.map(i => {
    const e = ETAPAS[i], deps = (e.depende || []).map(k => POS[k]);
    let completo = 0, proceso = 0, espera = 0, suma = 0;
    rows.forEach(r => {
      const v = r.vals[i]; suma += v;
      if (v >= 1 - EPS) completo++; else if (v > 0) proceso++;
      if (deps.length && v < 1 - EPS && deps.every(d => r.vals[d] >= 1 - EPS)) espera++;
    });
    return {
      etapa: e, i, completo, proceso, pendiente: n - completo - proceso, espera: deps.length ? espera : null,
      requisitos: deps.map(d => ETAPAS[d].label), aporte: n ? ((+e.peso || 0) * suma / n) / pesoSel : 0,
    };
  });
  let cuello = null;
  funnel.forEach(f => { if (f.espera > 0 && (!cuello || f.espera > cuello.espera)) cuello = f; });
  const sinSalida = funnel.find(f => f.espera > 0 && f.completo === 0) || null;
  const ultima = sel[sel.length - 1];
  const abiertos = rows.filter(r => r.paso && (r.activo === true || r.vals.some(v => v > 0)));
  const conCompromiso = rows.filter(r => r.compromiso);
  const cuenta = k => rows.filter(r => r.estado === k).length;
  return {
    n, funnel, cuello, sinSalida, sel, parcial: sel.length < K, pesoSel,
    avance: n ? rows.reduce((a, r) => a + r.avance, 0) / n : 0,
    entregados: rows.filter(r => r.completo).length,
    enElaboracion: rows.filter(r => r.vals[ultima] > 0 && r.vals[ultima] < 1 - EPS).length,
    conAvance: rows.filter(r => r.avance > 0).length,
    abiertos: abiertos.length,
    enManos: agrupar(abiertos, r => r.paso.hace),
    aprobaciones: agrupar(rows.filter(r => r.paso && r.paso.aprobacion), r => r.paso.hace),
    conFechaLimite: rows.filter(r => r.fechaLimite).length,
    conFechas: CONFIG.estadosDeTiempo && conCompromiso.length > 0,
    conCompromiso: conCompromiso.length,
    provisionales: conCompromiso.filter(r => r.provisional).length,
    enTiempo: conCompromiso.filter(r => r.estado === 'en_tiempo' || r.estado === 'entregado').length,
    vencidos: cuenta('vencido'), atrasados: cuenta('atrasado'), enRiesgo: cuenta('en_riesgo'),
    enEspera: cuenta('en_espera'), porIniciar: cuenta('por_iniciar'),
  };
}

function pctTxt(v, d = 0) { return v == null ? '—' : (v * 100).toFixed(d) + '%'; }

// ---------- Calidad de datos ----------

/**
 * Revisión automática de la hoja completa. Severidad: crit > serious > warn > neutral.
 * @returns {{ sev, titulo, detalle, afectados: string[] }[]}  ordenado por severidad
 */
function revisarCalidad(D) {
  const { rows, idx, faltan } = D;
  const out = [];
  const add = (sev, titulo, detalle, afectados) => { if (afectados.length) out.push({ sev, titulo, detalle, afectados }); };
  if (faltan.length) out.push({ sev: 'crit', titulo: 'Faltan columnas de criterio', detalle: 'No encontré: ' + faltan.join(', ') + '. Se cuentan como 0%. Revisa el encabezado de la hoja.', afectados: [] });

  const etiquetaTotal = CONFIG.total ? CONFIG.total.label : 'Entregable';
  if (idx.total < 0) out.push({ sev: 'warn', titulo: `No hay columna «${etiquetaTotal}»`, detalle: 'El avance se calcula con los pesos del tablero en lugar de la fórmula de la hoja.', afectados: [] });
  else {
    // Tolerancia de medio punto: la hoja muestra porcentajes enteros (12.5% se ve como 13%).
    const tol = (CONFIG.total && CONFIG.total.tolerancia) || 0.005;
    add('serious', `«${etiquetaTotal}» no coincide con la ponderación`, 'La cifra de la hoja difiere de Σ peso × criterio con los pesos del tablero. Si cambió la fórmula de la hoja, pide que actualicen los pesos del tablero; si una celda tiene un valor escrito a mano, restaura la fórmula.',
      rows.filter(r => r.totalHoja != null && Math.abs(r.totalHoja - r.avanceCalc) > tol + EPS).map(r => `${r.nombre}: hoja ${pctTxt(r.totalHoja)} · pesos ${pctTxt(r.avanceCalc)}`));
    add('warn', `«${etiquetaTotal}» vacío`, 'Sin valor en la hoja; se usa el cálculo con los pesos del tablero.', rows.filter(r => r.totalHoja == null).map(r => r.nombre));
  }

  // Requisitos: un hito alcanzado (o un criterio iniciado, o al 100%) cuyo requisito no se cumple. Misma regla que el registro.
  add('serious', 'Avance sin su requisito', 'Un criterio tiene un hito cuyo requisito no está cumplido (por ejemplo, comparativos sin el análisis enviado). Es un error de captura o un paso que se saltó: confírmalo antes de presentar.',
    rows.flatMap(r => faltantes(r.vals).map(f =>
      `${r.nombre}: ${ETAPAS[f.j].label} ${pctTxt(r.vals[f.j])} requiere ${ETAPAS[f.k].label} ≥ ${pctTxt(f.min)} (tiene ${pctTxt(r.vals[f.k])})`)));

  // Escala: en criterios no continuos el porcentaje debe ser 0% o uno de sus niveles.
  add('warn', 'Porcentaje fuera de la escala', 'El porcentaje no corresponde a ningún hito del criterio. Usa la lista de niveles (pestaña Guía) para que el avance se pueda verificar.',
    rows.flatMap(r => ETAPAS.flatMap((e, i) => {
      const v = r.etapas[i];
      if (e.continuo || v == null || v < EPS || (e.niveles || []).some(nv => Math.abs(nv.valor - v) < 0.001)) return [];
      return [`${r.nombre}: ${e.label} ${pctTxt(v)} (niveles: ${e.niveles.map(nv => Math.round(nv.valor * 100)).join(' · ')}%)`];
    })));

  // Fechas de asamblea: escritas como texto (se interpretan, pero conviene capturarlas como fecha) y por actualizar.
  const fmtF = d => d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
  const leida = (raw, f, varias) => `«${raw}» → ${f ? fmtF(f) + (varias ? ' (había varias fechas)' : '') : 'no se reconoce'}`;
  add('warn', 'Fecha de asamblea escrita como texto', 'El tablero la interpretó como se indica y con eso calcula la fecha límite. Captúrala como fecha (03/12/2026) y deja los comentarios en otra columna. Si la celda trae varias fechas, se usa la más temprana.', [
    ...(idx.asamblea >= 0 ? rows.filter(r => r.asambleaTexto).map(r => `${r.nombre}: próxima ${leida(r.asambleaRaw, r.asamblea, r.asambleaVarias)}`) : []),
    ...(idx.ultimaAsamblea >= 0 ? rows.filter(r => r.ultimaTexto).map(r => `${r.nombre}: última ${leida(r.ultimaRaw, r.ultimaAsamblea, r.ultimaVarias)}`) : []),
  ]);
  const hoy0 = soloFecha(D.hoy || new Date());
  add('warn', 'Fechas de asamblea por actualizar', 'Una «próxima» que ya pasó es en realidad la última: muévela a «Última asamblea» y escribe la siguiente. La fecha límite sale de la próxima.', [
    ...(idx.asamblea >= 0 ? rows.filter(r => r.asamblea && r.asamblea < hoy0).map(r => `${r.nombre}: la próxima (${fmtF(r.asamblea)}) ya pasó`) : []),
    ...(idx.ultimaAsamblea >= 0 ? rows.filter(r => r.ultimaAsamblea && r.ultimaAsamblea > hoy0).map(r => `${r.nombre}: la última (${fmtF(r.ultimaAsamblea)}) es posterior a hoy`) : []),
    ...rows.filter(r => r.ultimaAsamblea && r.asamblea && r.ultimaAsamblea > r.asamblea).map(r => `${r.nombre}: la última (${fmtF(r.ultimaAsamblea)}) es posterior a la próxima (${fmtF(r.asamblea)})`),
  ]);

  if (idx.ultimoAC >= 0) add('warn', `Análisis de criticidad de más de ${CONFIG.vigenciaAnalisisMeses} meses`, 'El plan se basaría en un diagnóstico vencido. Programa un nuevo recorrido antes de cerrar la ruta crítica.',
    rows.filter(r => r.analisisVencido).map(r => `${r.nombre}: último análisis ${r.ultimoAC.toLocaleDateString('es-MX')}`));

  if (CONFIG.estadosDeTiempo) {
    if (idx.compromiso < 0 && idx.inicio < 0) out.push({ sev: 'serious', titulo: 'No hay columna "Fecha compromiso"', detalle: 'Sin fecha comprometida no se puede distinguir lo atrasado de lo que va en tiempo.', afectados: [] });
    else {
      add('serious', 'Frente activo sin fechas', 'Activos sin "Fecha inicio" ni "Fecha compromiso": no se puede medir si van tarde.', rows.filter(r => r.activo && !r.compromiso && !r.completo).map(r => r.nombre));
      add('warn', 'Compromiso provisional de ' + CONFIG.plazoEstandarDias + ' días', 'Tienen fecha de inicio pero no compromiso; se usa el plazo estándar.', rows.filter(r => r.provisional && !r.completo).map(r => r.nombre));
    }
  }

  if (idx.activo >= 0) add('warn', '"Activo PM" vacío', 'No entran en el filtro de frente activo. Marca TRUE o FALSE.', rows.filter(r => r.activo === null).map(r => r.nombre));
  add('warn', 'Porcentajes vacíos', 'Una celda vacía se cuenta como 0%. Escribe 0% si el criterio no ha iniciado.',
    rows.filter(r => r.etapas.some(v => v === null)).map(r => `${r.nombre} (${ETAPAS.filter((e, i) => r.etapas[i] === null).map(e => e.label).join(', ')})`));
  const repetidos = clave => { const c = {}; rows.forEach(r => { const k = clave(r); if (k) c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter(k => c[k] > 1); };
  add('warn', 'Condominios duplicados', 'El mismo nombre aparece más de una vez; el promedio lo cuenta doble.', repetidos(r => norm(r.nombre)).map(k => rows.find(r => norm(r.nombre) === k).nombre));
  if (idx.id >= 0) add('warn', 'ID repetido', 'Dos condominios con el mismo ID: Asana y el historial no podrán distinguirlos.', repetidos(r => r.clave));
  add('neutral', 'Nombres con espacios sobrantes', 'No afectan este tablero, pero rompen cruces con otras hojas (BUSCARV, Power BI).', rows.filter(r => r.nombreRaw !== r.nombreRaw.trim() || /\s{2,}/.test(r.nombreRaw)).map(r => `"${r.nombreRaw}"`));
  const rank = { crit: 0, serious: 1, warn: 2, neutral: 3 };
  return out.sort((a, b) => rank[a.sev] - rank[b.sev]);
}

// ---------- Historial y pronóstico ----------

/** Historial: misma estructura + columna "Fecha". Devuelve [{ fecha, rows }] ordenado por fecha. */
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

/** Serie semanal de los condominios indicados: [{ fecha, avance, entregados, n }]. */
function serieHistorial(hist, nombres, sel = TODOS) {
  const set = new Set(nombres.map(norm));
  return hist.map(h => {
    const rs = aplicarCriterios(h.rows.filter(r => set.has(norm(r.nombre))), sel);
    return { fecha: h.fecha, avance: rs.length ? rs.reduce((a, r) => a + r.avance, 0) / rs.length : 0, entregados: rs.filter(r => r.completo).length, n: rs.length };
  }).filter(p => p.n > 0);
}

/** Regresión lineal sobre las últimas 8 fotos: ritmo semanal y fecha estimada al 100% (null si no avanza). */
function pronostico(serie) {
  if (serie.length < 2) return null;
  const pts = serie.slice(-8);
  const t0 = pts[0].fecha.getTime();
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
  nivelAlcanzado, nivelSiguiente, siguientePaso, complejidadDe, porFechaLimite, faltantes, validarRegistro, fechaAsamblea,
  leerProyectos, proyectoTxt,
};
