// Calidad de datos: revisión automática de la hoja completa (sin filtro de alcance).
import { ETAPAS, COLS, revisarCalidad } from '../logica.js';
import { esc } from '../nucleo/ui.js';

export default {
  id: 'calidad',
  pestana: 'calidad',
  marco: false,
  titulo: 'Calidad de datos',
  descripcion: 'Hallazgos en la hoja que vuelven dudosa una cifra.',

  // Número que aparece junto al nombre de la pestaña.
  insignia(ctx) { return revisarCalidad(ctx.D).filter(i => i.sev !== 'neutral').length || ''; },

  render(el, { D, CONFIG }) {
    const issues = revisarCalidad(D);
    const idx = D.idx;
    const items = [
      ...Object.keys(COLS).filter(k => CONFIG.estadosDeTiempo || !COLS[k].soloConTiempo)
        .map(k => ({ t: COLS[k].label, ok: idx[k] >= 0, req: COLS[k].requerida || k === 'activo' })),
      ...ETAPAS.map(e => ({ t: e.label, ok: idx['e_' + e.key] >= 0, req: true })),
    ];
    el.innerHTML = `<p class="note">Revisión automática de la hoja completa (sin filtro). Un dato dudoso aquí es una cifra dudosa frente al Director.</p>
      <div class="issues">${issues.length ? issues.map(i => `<div class="issue sev-${i.sev}">
        <h3>${esc(i.titulo)}${i.afectados.length ? ` <span class="chip sev-${i.sev}"><i></i>${i.afectados.length}</span>` : ''}</h3>
        <p>${esc(i.detalle)}</p>
        ${i.afectados.length ? `<ul>${i.afectados.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
      </div>`).join('') : '<p class="empty">Sin hallazgos. La hoja está limpia.</p>'}</div>
      <article class="panel">
        <header><h2>Columnas detectadas</h2><p>Las opcionales activan ID, administrador, fecha límite, complejidad, vigencia del análisis y bloqueos. Agrégalas al final de la hoja con estos nombres.</p></header>
        <ul class="cols">${items.map(c => `<li><span class="dot sev-${c.ok ? 'good' : (c.req ? 'crit' : 'neutral')}"></span>${esc(c.t)}<small>${c.ok ? 'detectada' : (c.req ? 'falta' : 'opcional')}</small></li>`).join('')}</ul>
      </article>`;
  },
};
