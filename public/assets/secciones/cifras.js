// Banda de cifras: planes aprobados (indicador principal), avance, cuello de botella y en manos de quién está el trabajo.
// Con estados de tiempo encendidos (CONFIG.estadosDeTiempo), la cuarta cifra vuelve a ser Puntualidad.
import { K, PESOS_IGUALES, pctTxt } from '../logica.js';
import { esc, plural, unir, actorTag } from '../nucleo/ui.js';

export default {
  id: 'cifras',
  pestana: 'resumen',
  marco: false,
  titulo: 'Banda de cifras',
  descripcion: 'Planes aprobados, avance ponderado, cuello de botella y en manos de quién está el trabajo abierto.',

  render(el, { A, CONFIG }) {
    const nSel = A.sel.length;
    // Con criterios parciales (botón «Criterios»), los pesos de los elegidos se reparten el 100%.
    const pesos = A.parcial
      ? A.funnel.map(f => `${esc(f.etapa.label)} ${Math.round((+f.etapa.peso || 0) / A.pesoSel * 100)}%`).join(' · ')
      : `${K} criterios, ${PESOS_IGUALES ? 'mismo peso cada uno' : 'ponderados como en la hoja (ver Guía)'}`;
    const meter = A.funnel.map(f => f.aporte > 0 ? `<span style="flex:0 1 ${(f.aporte * 100).toFixed(2)}%;background:var(--b${f.i + 1})"></span>` : '').join('') + '<span class="rest"></span>';
    const c = A.cuello;

    const aprobados = A.parcial
      ? { label: 'Criterios cerrados', sub: `Condominios con ${nSel === 1 ? 'el criterio elegido' : `los ${nSel} criterios elegidos`} al 100%` }
      : { label: 'Planes aprobados', sub: 'Presupuesto aprobado por PM y gerencias' };

    let cuarta;
    if (CONFIG.estadosDeTiempo) {
      const tarde = A.vencidos + A.atrasados;
      cuarta = `<p class="k-label">Puntualidad</p>${!A.conFechas
        ? '<p class="k-value k-text">Sin medir</p><p class="k-sub">La hoja no tiene «Fecha compromiso».</p>'
        : `<p class="k-value">${A.enTiempo} <small>de ${A.conCompromiso} en tiempo</small></p>
           <p class="k-sub">${tarde ? `<span class="chip sev-crit"><i></i>${tarde} tarde</span> ` : ''}${A.enRiesgo ? `<span class="chip sev-serious"><i></i>${A.enRiesgo} en riesgo</span>` : ''}${!tarde && !A.enRiesgo ? 'Nadie fuera de umbral' : ''}</p>`}`;
    } else {
      const lista = [...A.enManos].sort((a, b) => b[1].length - a[1].length)
        .map(([actor, l]) => `<li title="${esc(actor)}: ${l.length}">${actorTag(actor)}<b>${l.length}</b></li>`).join('');
      cuarta = `<p class="k-label">En manos de</p>
        <p class="k-value">${A.abiertos} <small>${A.abiertos === 1 ? 'condominio' : 'condominios'} con trabajo abierto</small></p>
        ${lista ? `<ul class="k-lista">${lista}</ul>` : '<p class="k-sub">Ningún trabajo abierto</p>'}`;
    }

    el.innerHTML = `<div class="kpis" aria-live="polite">
      <div class="kpi">
        <p class="k-label">${aprobados.label}</p>
        <p class="k-value hero">${A.entregados} <small>de ${A.n}</small></p>
        <p class="k-sub">${aprobados.sub}</p>
      </div>
      <div class="kpi">
        <p class="k-label">${A.parcial ? `Avance · ${nSel} de ${K} criterios` : 'Avance ponderado'}</p>
        <p class="k-value">${pctTxt(A.avance, 1)}</p>
        <div class="meter" role="img" aria-label="Aporte de cada criterio al avance">${meter}</div>
        <p class="k-sub">${A.n} condominios · ${pesos}</p>
      </div>
      <div class="kpi">
        <p class="k-label">Cuello de botella</p>
        <p class="k-value k-text">${c ? esc(c.etapa.label) : 'Sin atasco'}</p>
        <p class="k-sub">${!c ? 'Ningún criterio acumula trabajo'
          : (A.cuelloPor === 'proceso'
            ? `${plural(c.proceso, 'condominio lo tiene', 'condominios lo tienen')} iniciado sin cerrar`
            : `${plural(c.espera, 'condominio', 'condominios')} con ${esc(unir(c.requisitos.map(s => s.toLowerCase())))} ${c.requisitos.length > 1 ? 'listos' : 'lista'} ${c.espera === 1 ? 'espera' : 'esperan'} aquí`)
          + (c.etapa.responsable ? ` · lo lleva ${esc(c.etapa.responsable)}` : '')}</p>
      </div>
      <div class="kpi">${cuarta}</div>
    </div>`;
  },
};
