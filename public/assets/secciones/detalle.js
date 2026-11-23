// Detalle: tabla ordenable y con búsqueda de todos los condominios del alcance. Pensada para el PM y gerencias.
// Columnas fijas: estado, condominio, siguiente paso, quién lo hace, criterios elegidos y avance.
// Columnas que aparecen solas si existen en la hoja: ID, próxima y última asamblea, proyectos activos (pestaña «Proyectos»),
// complejidad, administrador, ciudad, responsable,
// bloqueo y siguiente acción (y compromiso / desviación solo con estados de tiempo encendidos).
// Orden inicial: fecha límite más próxima (próxima asamblea − 7 días) si la hoja la tiene; si no, mayor avance.
import { ETAPAS, ESTADOS, norm, pctTxt, leerProyectos, proyectoTxt } from '../logica.js';
import { esc, fmtFecha, chip, muestra, pasoTxt, hitoTxt, actorTag } from '../nucleo/ui.js';

const local = { orden: null, q: '', comp: '', ctx: null };
const COMPLEJIDADES = ['Baja', 'Media', 'Alta'];

// Días a la fecha límite (asamblea − 7) dicho corto, para la columna de la próxima asamblea.
const limiteTxt = d => d == null ? '' : d === 0 ? 'límite hoy' : d > 0 ? `límite en ${d} ${d === 1 ? 'día' : 'días'}` : `límite vencido hace ${-d} ${d === -1 ? 'día' : 'días'}`;

function columnas(D, A, CONFIG, P) {
  const idx = D.idx, c = [];
  if (idx.id >= 0) c.push({ k: 'clave', t: 'ID', v: r => norm(r.clave) || '~', h: r => esc(r.clave), cls: 'id' });
  c.push(
    { k: 'estado', t: 'Estado', v: r => ESTADOS[r.estado].rank, h: r => chip(r.estado) },
    { k: 'nombre', t: 'Condominio', v: r => norm(r.nombre), h: r => esc(r.nombre), cls: 'nm' },
    { k: 'paso', t: 'Siguiente paso', v: r => r.paso ? r.paso.i + r.paso.nivel.valor : 99, h: r => esc(pasoTxt(r)), cls: 'txt paso' },
    { k: 'hace', t: 'Lo hace', v: r => norm(r.paso ? r.paso.hace : '') || '~', h: r => actorTag(r.paso && r.paso.hace) },
    ...A.sel.map(i => ({
      k: 'e' + i, t: ETAPAS[i].label, v: r => r.vals[i],
      h: r => {
        const vacio = r.etapas[i] === null, hito = vacio ? 'Celda vacía' : hitoTxt(i, r.vals[i]);
        return `<span class="cell-bar${vacio ? ' vacio' : ''}" title="${esc(hito)}"><span class="b"><span style="width:${r.vals[i] * 100}%;background:${muestra(i)}"></span></span><span class="v">${vacio ? 'vacío' : pctTxt(r.vals[i])}</span></span>`;
      },
    })),
    { k: 'avance', t: A.parcial ? 'Avance criterios' : 'Avance', v: r => r.avance, h: r => `<b>${pctTxt(r.avance, 1)}</b>`, cls: 'r' },
  );
  if (idx.asamblea >= 0) c.push({ k: 'limite', t: 'Próxima asamblea', v: r => r.diasLimite ?? Infinity, h: r => r.asamblea ? `${esc(fmtFecha(r.asamblea))} <span class="est">${esc(limiteTxt(r.diasLimite))}</span>` : '—' });
  if (idx.ultimaAsamblea >= 0) c.push({ k: 'ultima', t: 'Última asamblea', v: r => r.ultimaAsamblea ? -r.ultimaAsamblea.getTime() : Infinity, h: r => esc(r.ultimaAsamblea ? fmtFecha(r.ultimaAsamblea) : '—') });
  if (P.configurada) c.push({ k: 'proyectos', t: 'Proyectos activos', v: r => (P.porFila.get(r.id) || []).length, cls: 'r',
    h: r => { const l = P.porFila.get(r.id) || []; return l.length ? `<span title="${esc(l.map(proyectoTxt).join('\n'))}">${l.length}</span>` : '—'; } });
  if (idx.actividades >= 0) c.push({ k: 'complejidad', t: 'Complejidad', v: r => r.actividades ?? -1, h: r => r.complejidad ? `${r.complejidad} <span class="est">${r.actividades} act.</span>` : '—' });
  if (idx.administrador >= 0) c.push({ k: 'administrador', t: 'Administrador', v: r => norm(r.administrador) || '~', h: r => esc(r.administrador), cls: 'txt' });
  if (idx.ciudad >= 0) c.push({ k: 'ciudad', t: 'Ciudad', v: r => norm(r.ciudad) || '~', h: r => esc(r.ciudad), cls: 'txt' });
  if (CONFIG.estadosDeTiempo && (idx.compromiso >= 0 || idx.inicio >= 0)) {
    c.push({ k: 'compromiso', t: 'Compromiso', v: r => r.compromiso ? r.compromiso.getTime() : Infinity, h: r => esc(fmtFecha(r.compromiso)) + (r.provisional ? ' <span class="est">(estándar)</span>' : '') });
    if (idx.inicio >= 0) c.push({ k: 'desv', t: 'Desv. vs plan', v: r => r.desv ?? Infinity, h: r => r.desv == null ? '—' : `${r.desv >= 0 ? '+' : ''}${(r.desv * 100).toFixed(0)} pp`, cls: 'r' });
  }
  if (idx.responsable >= 0) c.push({ k: 'responsable', t: 'Responsable', v: r => norm(r.responsable) || '~', h: r => esc(r.responsable), cls: 'txt' });
  if (idx.bloqueo >= 0) c.push({ k: 'bloqueo', t: 'Bloqueo', v: r => norm(r.bloqueo) || '~', h: r => esc(r.bloqueo), cls: 'txt' });
  if (idx.siguiente >= 0) c.push({ k: 'siguiente', t: 'Siguiente acción', v: r => norm(r.siguiente) || '~', h: r => esc(r.siguiente), cls: 'txt' });
  return c;
}

function tabla(el) {
  const { D, filas, A, CONFIG, hojas } = local.ctx;
  const cols = columnas(D, A, CONFIG, leerProyectos(hojas && hojas.proyectos, D.rows));
  const orden = local.orden || (D.idx.asamblea >= 0 ? { col: 'limite', dir: 1 } : { col: 'avance', dir: -1 });
  const col = cols.find(c => c.k === orden.col) || cols.find(c => c.k === 'avance');
  const q = norm(local.q);
  const lista = filas
    .filter(r => (!q || norm(r.nombre).includes(q) || norm(r.clave).includes(q)) && (!local.comp || (r.complejidad || 'sin') === local.comp))
    .slice().sort((a, b) => {
      const va = col.v(a), vb = col.v(b);
      return (va < vb ? -1 : va > vb ? 1 : 0) * orden.dir || a.nombre.localeCompare(b.nombre, 'es');
    });
  el.querySelector('thead').innerHTML = '<tr>' + cols.map(c => `<th class="${c.cls === 'r' ? 'r' : ''}"${c.k === col.k ? ` aria-sort="${orden.dir < 0 ? 'descending' : 'ascending'}"` : ''}><button type="button" data-sort="${c.k}">${esc(c.t)}</button></th>`).join('') + '</tr>';
  el.querySelector('tbody').innerHTML = lista.map(r => '<tr>' + cols.map(c => `<td class="${c.cls || ''}">${c.h(r)}</td>`).join('') + '</tr>').join('') ||
    `<tr><td colspan="${cols.length}" class="empty">Sin coincidencias.</td></tr>`;
  el.querySelector('.conteo').textContent = `${lista.length} de ${filas.length} condominios`;
  el.querySelector('.filtro-comp').hidden = D.idx.actividades < 0;
}

export default {
  id: 'detalle',
  pestana: 'detalle',
  marco: false,
  hojas: ['proyectos'],          // para la columna «Proyectos activos» (pestaña «Proyectos» de la hoja)
  titulo: 'Detalle por condominio',
  descripcion: 'Tabla ordenable con siguiente paso, quién lo hace, criterios, fecha límite y bloqueos.',

  montar(el) {
    el.innerHTML = `<div class="toolbar">
        <div class="filtros">
          <div class="seg-wrap"><label for="buscar" class="seg-label">Buscar</label>
          <input id="buscar" class="search" type="search" placeholder="Condominio o ID…" autocomplete="off"></div>
          <div class="seg-wrap filtro-comp" hidden><label for="complejidad" class="seg-label">Complejidad</label>
          <select id="complejidad" class="search sel">
            <option value="">Todas</option>${COMPLEJIDADES.map(c => `<option value="${c}">${c}</option>`).join('')}<option value="sin">Sin dato</option>
          </select></div>
        </div>
        <span class="note conteo"></span>
      </div>
      <div class="table-wrap"><table><thead></thead><tbody></tbody></table></div>`;
    el.querySelector('table').addEventListener('click', ev => {
      const b = ev.target.closest('[data-sort]'); if (!b || !local.ctx) return;
      const k = b.dataset.sort, actual = local.orden || {};
      local.orden = actual.col === k ? { col: k, dir: -actual.dir } : { col: k, dir: ['nombre', 'estado', 'limite', 'paso', 'hace', 'clave', 'administrador', 'ciudad'].includes(k) ? 1 : -1 };
      tabla(el);
    });
    el.querySelector('#buscar').addEventListener('input', ev => { local.q = ev.target.value; if (local.ctx) tabla(el); });
    el.querySelector('#complejidad').addEventListener('change', ev => { local.comp = ev.target.value; if (local.ctx) tabla(el); });
  },

  render(el, ctx) { local.ctx = ctx; tabla(el); },
};
