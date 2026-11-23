// Registrar: captura de hitos desde el tablero.
// Eliges un condominio y ves sus cinco criterios: el hito cumplido, el siguiente, quién lo hace y qué evidencia lo
// demuestra. Un botón registra el siguiente hito; «Corregir» elige otro (hacia atrás pide el motivo).
// El servidor (api/registrar.js) revisa quién registra y aplica las mismas reglas que esta pantalla
// (logica.js › validarRegistro); luego lo guarda en la hoja: el porcentaje y una fila en la pestaña «Hitos».
// Activación (una vez) y claves por persona: docs/MANUAL.md, 3.5. Sin activar, la pestaña se oculta del menú; entrando por
// …/#registrar sirve como lista de verificación.
import { ETAPAS, pctTxt, validarRegistro, nivelSiguiente } from '../logica.js';
import { esc, actorTag, diasTxt, pasoTxt, hitoTxt, store, muestra } from '../nucleo/ui.js';

const API = '/api/registrar';
const IGUAL = (a, b) => Math.abs(a - b) < 1e-6;
// abierto: { i, modo: 'registrar' | 'corregir' } · borrador: lo escrito en el formulario (sobrevive a la recarga automática)
const S = { el: null, ctx: null, estado: null, clave: '', nombre: '', sel: '', abierto: null, borrador: {}, msg: null, enviando: false, enfocar: false };

const hoyISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const q = s => S.el.querySelector(s);
const campo = (f, n) => f.elements.namedItem(n);
const filaSel = () => (S.ctx?.D?.rows || []).find(r => r.nombre === S.sel) || null;
const puede = () => !!(S.estado?.activo && S.nombre && !S.enviando);
const avisar = (tipo, texto) => { S.msg = { tipo, texto }; pintar(); };
// Solo reescribe una zona si cambió: así no se pierde lo que alguien está escribiendo (p. ej., la clave) en la recarga automática.
const HTML = new WeakMap();
function poner(sel, html) { const n = q(sel); if (HTML.get(n) !== html) { n.innerHTML = html; HTML.set(n, html); } }
function olvidar() { S.clave = ''; S.nombre = ''; store.set('clave-registro', ''); }

async function api(metodo, cuerpo) {
  const headers = { 'Content-Type': 'application/json' };
  if (S.clave) headers['x-clave'] = S.clave;
  try {
    const r = await fetch(new URL(API, location.href), { method: metodo, headers, body: cuerpo ? JSON.stringify(cuerpo) : undefined, cache: 'no-store' });
    return { status: r.status, j: await r.json().catch(() => ({})) };
  } catch (e) {
    return { status: 0, j: { error: 'Sin conexión con el tablero. Revisa tu internet e intenta de nuevo.' } };
  }
}

// ¿Está activado el registro? ¿La clave guardada sigue siendo válida?
async function consultar() {
  const { status, j } = await api('GET');
  if (status === 200) { S.estado = j; S.nombre = j.nombre || ''; }
  else if (status === 401) { olvidar(); S.estado = { activo: true, falta: [] }; S.msg = { tipo: 'error', texto: 'La clave guardada ya no es válida: escríbela de nuevo.' }; }
  else S.estado = { activo: false, falta: [], error: j.error || 'No pude consultar el registro.' };
  // Sin activar, la pestaña se oculta (Dirección no ve un aviso técnico). Sigue disponible en …/#registrar.
  const boton = document.getElementById('tab-registrar');
  if (boton) boton.hidden = !S.estado.activo && location.hash !== '#registrar';
  pintar();
}

async function entrar(f) {
  const clave = campo(f, 'clave').value.trim(); if (!clave) return;
  S.clave = clave;
  const { status, j } = await api('GET');
  if (status === 200 && j.nombre) { S.estado = j; S.nombre = j.nombre; S.msg = null; if (campo(f, 'recordar').checked) store.set('clave-registro', clave); }
  else { S.clave = ''; S.msg = { tipo: 'error', texto: j.error || 'Clave incorrecta.' }; }
  pintar();
}

async function enviar(f) {
  const r = filaSel(); if (!r || S.enviando || !S.abierto) return;
  const i = +f.dataset.i, e = ETAPAS[i];
  const valor = S.abierto.modo === 'corregir' ? (campo(f, 'valor').value === '' ? NaN : +campo(f, 'valor').value) : nivelSiguiente(e, r.vals[i]).valor;
  if (isNaN(valor)) return avisar('error', 'Elige el hito correcto.');
  const fecha = campo(f, 'fecha').value, evidencia = campo(f, 'evidencia').value.trim(), nota = campo(f, 'nota').value.trim();
  const chk = validarRegistro(r.vals, i, valor);
  if (!chk.ok) return avisar('error', chk.motivo);
  if (!fecha || fecha > hoyISO()) return avisar('error', 'Escribe la fecha en que se cumplió el hito (no puede ser posterior a hoy).');
  if (chk.pideEvidencia && !evidencia) return avisar('error', 'Las aprobaciones se registran con su evidencia: pega el enlace o la referencia del correo o la minuta.');
  if (chk.pideNota && !nota) return avisar('error', 'Al corregir hacia atrás, escribe el motivo.');

  S.enviando = true; S.msg = null; pintar();
  const { status, j } = await api('POST', { condominio: r.nombre, clave: r.clave, criterio: e.key, valor, anterior: r.vals[i], fecha, evidencia, nota });
  S.enviando = false;
  if (status === 200 && j.ok) {
    S.abierto = null; S.borrador = {}; S.msg = { tipo: 'ok', texto: `Registrado: ${j.mensaje}.` };
    pintar(); S.ctx?.recargar?.();
    return;
  }
  if (status === 401) olvidar();
  S.msg = { tipo: 'error', texto: j.error || `No se pudo registrar (código ${status}).` };
  pintar();
  if (status === 409) S.ctx?.recargar?.();   // la hoja cambió: se vuelve a leer
}

// ---------- Dibujo ----------

function estadoHTML() {
  const E = S.estado;
  if (!E) return '<span>Revisando si el registro está activado…</span>';
  if (!E.activo) {
    const que = E.error ? esc(E.error) : `Falta capturar en Vercel: ${esc((E.falta || []).join(', '))}.`;
    return `<div class="reg-aviso"><b>El registro todavía no está activado.</b> ${que} Pasos en el manual, sección 3.5. Mientras tanto, esta pestaña sirve como lista de verificación y la captura sigue en la hoja.</div>`;
  }
  if (!S.nombre) {
    return `<form class="reg-entrar" data-form="entrar">
      <label for="reg-clave">Tu clave de registro</label>
      <input id="reg-clave" name="clave" type="password" class="search" autocomplete="current-password" required>
      <label class="reg-recordar"><input type="checkbox" name="recordar" checked> Recordar en este equipo</label>
      <button class="btn" type="submit">Entrar</button></form>`;
  }
  return `<span>Registras como <b>${esc(S.nombre)}</b></span><button type="button" class="btn-link" data-accion="salir">Salir</button>`;
}

function opcionesHTML(rows) {
  const orden = [...rows].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const op = r => `<option value="${esc(r.nombre)}"${r.nombre === S.sel ? ' selected' : ''}>${esc(r.nombre)} · ${pctTxt(r.avance)}</option>`;
  const grupo = (titulo, l) => l.length ? `<optgroup label="${titulo}">${l.map(op).join('')}</optgroup>` : '';
  return '<option value="">Elige un condominio…</option>' + grupo('Frente activo', orden.filter(r => r.activo)) + grupo('Resto', orden.filter(r => !r.activo));
}

const infoHTML = r => [r.clave && esc(r.clave), r.administrador && `Administra ${esc(r.administrador)}`,
  `Paso del plan: <b>${esc(pasoTxt(r))}</b>`, r.diasLimite != null && esc(diasTxt(r.diasLimite))].filter(Boolean).join(' · ');

const mensajeHTML = () => S.msg ? `<p class="reg-msg ${S.msg.tipo}">${esc(S.msg.texto)}</p>` : '';

function formulario(r, i) {
  const e = ETAPAS[i], v = r.vals[i], B = S.borrador, corregir = S.abierto.modo === 'corregir';
  const niveles = [{ valor: 0, hito: 'Sin iniciar' }, ...e.niveles];
  const elegido = corregir ? niveles.find(n => B.valor !== undefined && B.valor !== '' && IGUAL(n.valor, +B.valor)) || null : nivelSiguiente(e, v);
  const chk = elegido ? validarRegistro(r.vals, i, elegido.valor) : null;
  const pideEv = !!(chk?.ok && chk.pideEvidencia), pideNota = !!(chk?.ok && chk.pideNota);
  const hoy = hoyISO();
  const que = corregir
    ? `<label><span>Hito correcto</span><select name="valor" class="search" required><option value="">Elige…</option>${niveles.map(n => {
        const actual = IGUAL(n.valor, v);
        return `<option value="${n.valor}"${actual ? ' disabled' : ''}${elegido && IGUAL(n.valor, elegido.valor) ? ' selected' : ''}>${pctTxt(n.valor)} · ${esc(n.hito)}${actual ? ' (actual)' : ''}</option>`;
      }).join('')}</select></label>`
    : `<p class="reg-que">Registrar <b>${esc(e.label)} ${pctTxt(elegido.valor)} · ${esc(elegido.hito)}</b></p>`;
  return `<form class="reg-form" data-form="registro" data-i="${i}" novalidate>
    ${que}
    <label><span>Fecha en que se cumplió</span><input type="date" name="fecha" class="search" value="${esc(B.fecha || hoy)}" min="2020-01-01" max="${hoy}" required></label>
    <label><span>Evidencia ${pideEv ? '<em>· obligatoria en aprobaciones</em>' : '<small>· opcional</small>'}</span><input type="text" name="evidencia" class="search" maxlength="500" value="${esc(B.evidencia || '')}" placeholder="${esc('Enlace o referencia' + (elegido?.evidencia ? ': ' + elegido.evidencia : ''))}"></label>
    <label><span>${corregir ? 'Motivo de la corrección' : 'Nota'} ${pideNota ? '<em>· obligatorio</em>' : '<small>· opcional</small>'}</span><input type="text" name="nota" class="search" maxlength="500" value="${esc(B.nota || '')}"></label>
    ${chk && !chk.ok ? `<p class="reg-bloq">${esc(chk.motivo)}</p>` : ''}
    <div role="status" aria-live="polite">${mensajeHTML()}</div>
    <div class="reg-acciones"><button type="submit" class="btn"${S.enviando ? ' disabled' : ''}>${S.enviando ? 'Guardando…' : 'Guardar'}</button><button type="button" class="btn-link" data-accion="cancelar">Cancelar</button></div>
  </form>`;
}

function tarjeta(r, i) {
  const e = ETAPAS[i], v = r.vals[i], sig = nivelSiguiente(e, v);
  const chk = sig ? validarRegistro(r.vals, i, sig.valor) : null;
  const abierto = S.abierto?.i === i, ok = puede();
  const siguiente = !sig ? '<p class="reg-listo">Criterio completo</p>' : `
    <p>Siguiente: <b>${esc(sig.hito)}</b>${sig.aprobacion ? ' <span class="tag-actor aprueba">aprobación</span>' : ''}</p>
    <p>Lo hace ${actorTag(sig.hace)}${sig.registra && sig.registra !== sig.hace ? ` · lo registra ${esc(sig.registra)}` : ''}</p>
    ${sig.evidencia ? `<p class="reg-evid">Evidencia: ${esc(sig.evidencia)}</p>` : ''}
    ${chk.ok ? '' : `<p class="reg-bloq">${esc(chk.motivo)}</p>`}`;
  const acciones = abierto ? formulario(r, i) : `<div class="reg-acciones">
      ${sig ? `<button type="button" class="btn" data-accion="registrar" data-i="${i}"${ok && chk.ok ? '' : ' disabled'}>Registrar «${esc(sig.hito)}»</button>` : ''}
      <button type="button" class="btn-link" data-accion="corregir" data-i="${i}"${ok ? '' : ' disabled'}>Corregir</button></div>`;
  return `<article class="reg-crit${sig ? '' : ' completo'}${abierto ? ' abierto' : ''}">
    <header><span class="sw" style="background:${muestra(i)}"></span><span class="reg-nombre"><b>${esc(e.label)}</b><small>Lo lleva ${esc(e.responsable || '—')}${e.paralelo ? ' · en paralelo' : ''}</small></span><span class="num">${pctTxt(v)}</span></header>
    <div class="reg-bar" role="img" aria-label="${esc(e.label)} ${pctTxt(v)}"><span style="width:${(v * 100).toFixed(1)}%;background:${muestra(i)}"></span></div>
    <p>Hecho: <b>${esc(v > 0 ? hitoTxt(i, v) : 'Sin iniciar')}</b></p>
    ${siguiente}${acciones}
  </article>`;
}

function pintar() {
  if (!S.el) return;
  const rows = S.ctx?.D?.rows || [];
  if (rows.length && S.sel && !rows.some(r => r.nombre === S.sel)) { S.sel = ''; S.abierto = null; }
  poner('.reg-estado', estadoHTML());
  poner('.reg-sel', opcionesHTML(rows));
  const r = filaSel();
  poner('.reg-info', r ? infoHTML(r) : '');
  poner('.reg-msg-top', S.abierto ? '' : mensajeHTML());
  poner('.reg-criterios', r ? ETAPAS.map((_, i) => tarjeta(r, i)).join('')
    : '<p class="empty">Elige un condominio para ver sus hitos y registrar el siguiente.</p>');
  if (S.enfocar) { S.enfocar = false; q('.reg-form select, .reg-form input')?.focus(); }
}

export default {
  id: 'registrar',
  pestana: 'registrar',
  ancho: 'completo',
  titulo: 'Registrar avance',
  descripcion: 'Elige un condominio y registra el hito que se cumplió. El porcentaje, la fecha y quién lo registró se guardan solos en la hoja (pestaña «Hitos»).',

  montar(el, ctx) {
    S.el = el; S.ctx = ctx;
    S.clave = store.get('clave-registro') || ''; S.sel = store.get('registrar-sel') || '';
    el.innerHTML = `<div class="reg">
      <div class="reg-estado"></div>
      <div class="reg-barra"><label for="reg-sel">Condominio</label><select id="reg-sel" class="search sel reg-sel"></select><span class="reg-info"></span></div>
      <div class="reg-msg-top" role="status" aria-live="polite"></div>
      <div class="reg-criterios"></div>
    </div>`;
    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-accion]'); if (!b || b.disabled) return;
      const a = b.dataset.accion;
      if (a === 'registrar' || a === 'corregir') { S.abierto = { i: +b.dataset.i, modo: a }; S.borrador = {}; S.msg = null; S.enfocar = true; }
      else if (a === 'cancelar') { S.abierto = null; S.borrador = {}; S.msg = null; }
      else if (a === 'salir') { olvidar(); S.abierto = null; S.msg = null; }
      pintar();
    });
    el.addEventListener('change', ev => {
      if (ev.target.matches('.reg-sel')) {
        S.sel = ev.target.value; store.set('registrar-sel', S.sel); S.abierto = null; S.borrador = {}; S.msg = null; pintar();
      } else if (ev.target.name === 'valor') {
        S.borrador.valor = ev.target.value; S.msg = null; pintar(); q('.reg-form select[name="valor"]')?.focus();
      }
    });
    el.addEventListener('input', ev => {
      if (ev.target.closest('form[data-form="registro"]') && ['fecha', 'evidencia', 'nota'].includes(ev.target.name)) S.borrador[ev.target.name] = ev.target.value;
    });
    el.addEventListener('submit', ev => {
      ev.preventDefault();
      if (ev.target.dataset.form === 'entrar') entrar(ev.target);
      else if (ev.target.dataset.form === 'registro') enviar(ev.target);
    });
    consultar();
  },

  render(el, ctx) { S.ctx = ctx; pintar(); },
};
