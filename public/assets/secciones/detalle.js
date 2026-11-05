// Detalle: tabla ordenable y con búsqueda de todos los condominios del alcance.
import { ETAPAS, ESTADOS, norm, pctTxt } from '../logica.js';
import { esc, fmtFecha, chip, etapaActualTxt, muestra } from '../nucleo/ui.js';

const local = { orden: { col: 'avance', dir: -1 }, q: '', ctx: null };

function columnas(D, A) {
  const c = [
    { k: 'estado', t: 'Estado', v: r => ESTADOS[r.estado].rank, h: r => chip(r.estado) },
    { k: 'nombre', t: 'Condominio', v: r => norm(r.nombre), h: r => esc(r.nombre), cls: 'nm' },
    { k: 'actual', t: 'Etapa actual', v: r => r.actual, h: r => esc(etapaActualTxt(r)) },
    ...A.sel.map(i => ({ k: 'e' + i, t: ETAPAS[i].label, v: r => r.vals[i], h: r => `<span class="cell-bar${r.etapas[i] === null ? ' vacio' : ''}"><span class="b"><span style="width:${r.vals[i] * 100}%;background:${muestra(i)}"></span></span><span class="v">${r.etapas[i] === null ? 'vacío' : pctTxt(r.vals[i])}</span></span>` })),
    { k: 'avance', t: A.parcial ? 'Avance criterios' : 'Avance', v: r => r.avance, h: r => `<b>${pctTxt(r.avance, 1)}</b>`, cls: 'r' },
  ];
  const idx = D.idx;
  if (idx.compromiso >= 0 || idx.inicio >= 0) c.push({ k: 'compromiso', t: 'Compromiso', v: r => r.compromiso ? r.compromiso.getTime() : Infinity, h: r => esc(fmtFecha(r.compromiso)) + (r.provisional ? ' <span class="est">(estándar)</span>' : '') });
  if (idx.inicio >= 0) c.push({ k: 'desv', t: 'Desv. vs plan', v: r => r.desv ?? Infinity, h: r => r.desv == null ? '—' : `${r.desv >= 0 ? '+' : ''}${(r.desv * 100).toFixed(0)} pp`, cls: 'r' });
  if (idx.responsable >= 0) c.push({ k: 'responsable', t: 'Responsable', v: r => norm(r.responsable), h: r => esc(r.responsable), cls: 'txt' });
  if (idx.bloqueo >= 0) c.push({ k: 'bloqueo', t: 'Bloqueo', v: r => norm(r.bloqueo) || '~', h: r => esc(r.bloqueo), cls: 'txt' });
  if (idx.siguiente >= 0) c.push({ k: 'siguiente', t: 'Siguiente acción', v: r => norm(r.siguiente) || '~', h: r => esc(r.siguiente), cls: 'txt' });
  return c;
}

function tabla(el) {
  const { D, filas, A } = local.ctx;
  const cols = columnas(D, A);
  const col = cols.find(c => c.k === local.orden.col) || cols.find(c => c.k === 'avance');
  const q = norm(local.q);
  const lista = filas.filter(r => !q || norm(r.nombre).includes(q)).slice().sort((a, b) => {
    const va = col.v(a), vb = col.v(b);
    return (va < vb ? -1 : va > vb ? 1 : 0) * local.orden.dir || a.nombre.localeCompare(b.nombre, 'es');
  });
  el.querySelector('thead').innerHTML = '<tr>' + cols.map(c => `<th class="${c.cls === 'r' ? 'r' : ''}"${c.k === col.k ? ` aria-sort="${local.orden.dir < 0 ? 'descending' : 'ascending'}"` : ''}><button type="button" data-sort="${c.k}">${esc(c.t)}</button></th>`).join('') + '</tr>';
  el.querySelector('tbody').innerHTML = lista.map(r => '<tr>' + cols.map(c => `<td class="${c.cls || ''}">${c.h(r)}</td>`).join('') + '</tr>').join('') ||
    `<tr><td colspan="${cols.length}" class="empty">Sin coincidencias.</td></tr>`;
  el.querySelector('.conteo').textContent = `${lista.length} de ${filas.length} condominios`;
}

export default {
  id: 'detalle',
  pestana: 'detalle',
  marco: false,
  titulo: 'Detalle por condominio',
  descripcion: 'Tabla ordenable con todas las etapas, fechas y bloqueos.',

  montar(el) {
    el.innerHTML = `<div class="toolbar">
        <div class="seg-wrap"><label for="buscar" class="seg-label">Buscar</label>
        <input id="buscar" class="search" type="search" placeholder="Nombre de condominio…" autocomplete="off"></div>
        <span class="note conteo"></span>
      </div>
      <div class="table-wrap"><table><thead></thead><tbody></tbody></table></div>`;
    el.querySelector('table').addEventListener('click', ev => {
      const b = ev.target.closest('[data-sort]'); if (!b || !local.ctx) return;
      const k = b.dataset.sort;
      local.orden = local.orden.col === k ? { col: k, dir: -local.orden.dir } : { col: k, dir: (k === 'nombre' || k === 'estado') ? 1 : -1 };
      tabla(el);
    });
    el.querySelector('#buscar').addEventListener('input', ev => { local.q = ev.target.value; if (local.ctx) tabla(el); });
  },

  render(el, ctx) { local.ctx = ctx; tabla(el); },
};
