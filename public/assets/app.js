// Núcleo del tablero: lee la hoja, arma pestañas y secciones, y redibuja al cambiar filtros.
// Las secciones viven en secciones/ y se registran en secciones/index.js (ver README).
import { CONFIG } from './config.js';
import { construir, filtrar, analizar, aplicarCriterios, indicesDe, ETAPAS } from './logica.js';
import { SECCIONES } from './secciones/index.js';
import { $, esc, fmtFecha, fmtHora, store, ocultarTip } from './nucleo/ui.js';
import { leerHoja, guardarCache, leerCache } from './nucleo/datos.js';
import { montarCriterios } from './nucleo/criterios.js';

const ALCANCES = ['todos', 'activos', 'avance'];
// origen: 'vivo' (hoja al instante) · 'retraso' (versión publicada, ~5 min) · 'cache' (última lectura guardada) · 'error'
const S = { D: null, hojas: {}, errores: {}, alcance: 'todos', criterios: ETAPAS.map(e => e.key), tab: CONFIG.pestanas[0].id, origen: null, leido: null, motivo: '', avisoVivo: '' };
const HOJAS_EXTRA = [...new Set(SECCIONES.flatMap(s => s.hojas || []))];

// Orden: criterios (recalcula avance) → alcance (filtra filas) → cifras.
function contexto() {
  const sel = indicesDe(S.criterios);
  const todas = S.D ? aplicarCriterios(S.D.rows, sel) : [];
  const filas = filtrar(todas, S.alcance);
  return {
    CONFIG, D: S.D, todas, filas, A: S.D ? analizar(filas, sel) : null, alcance: S.alcance, sel,
    hojas: S.hojas, errores: S.errores, secciones: SECCIONES, pestanas: CONFIG.pestanas,
    recargar: () => cargar(true),   // vuelve a leer la hoja sin caché (lo usa «Registrar» después de escribir)
  };
}

// ---------- Montaje: pestañas y contenedores generados desde config y registro ----------
function montar() {
  $('#pestanas').innerHTML = CONFIG.pestanas.map((p, i) =>
    `<button type="button" role="tab" id="tab-${p.id}" data-tab="${p.id}" aria-controls="vista-${p.id}" aria-selected="${i === 0}">${esc(p.label)} <span class="badge" id="badge-${p.id}"></span></button>`).join('');
  $('#vistas').innerHTML = CONFIG.pestanas.map((p, i) =>
    `<section class="vista" id="vista-${p.id}" role="tabpanel" aria-labelledby="tab-${p.id}"${i ? ' hidden' : ''}></section>`).join('');
  const ctx = contexto();
  for (const sec of SECCIONES) {
    const vista = $('#vista-' + sec.pestana);
    if (!vista) { console.warn(`Sección «${sec.id}»: la pestaña «${sec.pestana}» no existe en CONFIG.pestanas.`); continue; }
    const caja = document.createElement(sec.marco === false ? 'div' : 'article');
    caja.id = 'sec-' + sec.id;
    caja.className = ['seccion', sec.marco === false ? 'sin-marco' : 'panel', sec.ancho === 'medio' ? 'medio' : 'completo'].join(' ');
    caja.innerHTML = (sec.marco === false ? '' : `<header><h2>${esc(sec.titulo)}</h2>${sec.descripcion ? `<p>${esc(sec.descripcion)}</p>` : ''}</header>`) + '<div class="cuerpo"></div>';
    vista.appendChild(caja);
    sec._el = caja.querySelector('.cuerpo');
    try { sec.montar?.(sec._el, ctx); } catch (err) { fallo(sec, err); }
  }
}

function fallo(sec, err) {
  console.error(`Sección «${sec.id}»`, err);
  if (sec._el) sec._el.innerHTML = `<p class="empty">Esta sección no pudo dibujarse: ${esc(err.message)}</p>`;
}

// ---------- Datos ----------
async function cargar(fresco = false) {
  const btn = $('#btnActualizar'); btn.disabled = true;
  setFuente('cargando');
  let resp;
  try { resp = await leerHoja('', fresco); S.origen = resp.alInstante === false ? 'retraso' : 'vivo'; S.motivo = ''; S.avisoVivo = resp.aviso || ''; guardarCache(resp); }
  catch (err) {
    S.motivo = err.message || String(err);
    resp = leerCache();
    if (resp) S.origen = 'cache';
    else { S.origen = 'error'; S.D = null; btn.disabled = false; render(); return; }
  }
  try { S.D = construir(resp.values, new Date()); }
  catch (err) { S.origen = 'error'; S.motivo = err.message; S.D = null; }
  S.leido = S.origen === 'cache' && resp.leido ? new Date(resp.leido) : new Date();
  const extras = await Promise.all(HOJAS_EXTRA.map(n => leerHoja(n, fresco).then(r => [n, r.values, null], e => [n, [], e.message])));
  S.hojas = {}; S.errores = {};
  extras.forEach(([n, v, e]) => { S.hojas[n] = v; if (e) S.errores[n] = e; });
  btn.disabled = false;
  render();
}

function setFuente(estado) {
  const el = $('#fuente');
  el.className = 'src-pill ' + ({ cache: 'respaldo', retraso: 'respaldo', vivo: 'vivo', error: 'error' }[estado] || '');
  el.querySelector('span').textContent = { cargando: 'Leyendo hoja…', vivo: 'En vivo · Google Sheets', retraso: 'Con retraso de ~5 min', cache: 'Última lectura guardada', error: 'Sin datos' }[estado] || estado;
}

// ---------- Dibujo ----------
function render() {
  setFuente(S.origen || 'cargando');
  const aviso = $('#aviso');
  if (S.origen === 'cache') {
    aviso.className = 'aviso'; aviso.hidden = false;
    aviso.innerHTML = `<span>No pude leer la hoja (${esc(S.motivo)}). Estás viendo la última lectura guardada en este navegador, del <b>${esc(fmtFecha(S.leido))}, ${esc(fmtHora(S.leido))}</b>: las cifras pueden estar desactualizadas.</span>`;
  } else if (S.origen === 'error') {
    aviso.className = 'aviso error'; aviso.hidden = false;
    aviso.innerHTML = `<span>No hay datos para mostrar: ${esc(S.motivo)}.</span>`;
  } else if (S.origen === 'retraso' && S.avisoVivo) {
    aviso.className = 'aviso'; aviso.hidden = false;
    aviso.innerHTML = `<span>No pude leer la hoja al instante (${esc(S.avisoVivo)}). Se muestra su versión publicada en la web: los cambios tardan unos 5 minutos en verse.</span>`;
  } else aviso.hidden = true;
  $('#corte').textContent = S.leido ? `Leído ${fmtFecha(S.leido)}, ${fmtHora(S.leido)}` : '';

  const ctx = contexto();
  const todas = ctx.todas;
  $('#cTodos').textContent = S.D ? todas.length : '–';
  $('#cActivos').textContent = S.D ? filtrar(todas, 'activos').length : '–';
  $('#cAvance').textContent = S.D ? filtrar(todas, 'avance').length : '–';
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.alcance === S.alcance)));

  const insignias = {};
  for (const sec of SECCIONES) {
    if (!sec._el) continue;
    if (!ctx.D && sec.requiereDatos !== false) {
      if (S.origen === 'error') sec._el.innerHTML = '<p class="empty">Sin datos.</p>';
      continue;
    }
    try {
      sec.render(sec._el, ctx);
      if (sec.insignia) { const v = sec.insignia(ctx); if (v) insignias[sec.pestana] = v; }
    } catch (err) { fallo(sec, err); }
  }
  CONFIG.pestanas.forEach(p => { const b = $('#badge-' + p.id); if (b) b.textContent = insignias[p.id] || ''; });

  const fuente = S.D ? 'hoja de seguimiento en Google Sheets' : 'sin conexión';
  $('#pie').innerHTML = `<span>Fuente: ${esc(fuente)}${S.origen === 'cache' ? ' (última lectura guardada)' : ''}</span><span>Se actualiza solo cada ${CONFIG.refrescoMin} min</span><span>Definiciones en la pestaña Guía</span><span>Seguimiento Operación Condominial · RealCity México</span>`;
}

function alMostrar(tab) {
  const ctx = contexto();
  SECCIONES.filter(s => s.pestana === tab && s.alMostrar && s._el).forEach(s => { try { s.alMostrar(s._el, ctx); } catch (err) { fallo(s, err); } });
}

// ---------- Pestañas, alcance y eventos ----------
function cambiarTab(t) {
  if (!CONFIG.pestanas.some(p => p.id === t)) return;
  S.tab = t;
  document.querySelectorAll('[role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  CONFIG.pestanas.forEach(p => { $('#vista-' + p.id).hidden = p.id !== t; });
  ocultarTip();
  alMostrar(t);
}

function enlazar() {
  $('#pestanas').addEventListener('click', ev => { const b = ev.target.closest('[role="tab"]'); if (b) cambiarTab(b.dataset.tab); });
  $('#pestanas').addEventListener('keydown', ev => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    const tabs = [...document.querySelectorAll('[role="tab"]')], i = tabs.findIndex(b => b.dataset.tab === S.tab);
    const n = tabs[(i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); cambiarTab(n.dataset.tab);
  });
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => { S.alcance = b.dataset.alcance; store.set('alcance', S.alcance); render(); }));
  $('#btnActualizar').addEventListener('click', () => cargar(true));
  montarCriterios({
    boton: $('#btnCriterios'), menu: $('#menuCriterios'), valor: $('#vCriterios'),
    obtener: () => indicesDe(S.criterios).map(i => ETAPAS[i].key),
    cambiar: claves => { S.criterios = claves; store.set('criterios', JSON.stringify(claves)); render(); alMostrar(S.tab); },
  });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => alMostrar(S.tab), 150); });
}

// ---------- Arranque ----------
(function init() {
  const logo = $('#logo'), logoTxt = $('#logoTxt');
  const sinLogo = () => { logo.hidden = true; logoTxt.hidden = false; };
  if (CONFIG.logoUrl) { logo.addEventListener('error', sinLogo); logo.src = CONFIG.logoUrl; } else sinLogo();
  const a = store.get('alcance'); if (ALCANCES.includes(a)) S.alcance = a;
  try { const c = JSON.parse(store.get('criterios') || 'null'); if (Array.isArray(c) && c.length) S.criterios = c; } catch (e) { /* selección guardada inválida */ }
  montar();
  enlazar();
  const h = (location.hash || '').slice(1); if (h) cambiarTab(h);
  render();
  cargar();
  if (CONFIG.refrescoMin > 0) setInterval(() => { if (!document.hidden) cargar(); }, CONFIG.refrescoMin * 60000);
})();
