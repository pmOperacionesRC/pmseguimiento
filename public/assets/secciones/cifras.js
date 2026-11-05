// Banda de cifras: avance, entregables, cuello de botella y puntualidad.
import { ETAPAS, K, PESOS_IGUALES, pctTxt } from '../logica.js';
import { esc, plural } from '../nucleo/ui.js';

export default {
  id: 'cifras',
  pestana: 'resumen',
  marco: false,
  titulo: 'Banda de cifras',
  descripcion: 'Avance ponderado, entregables terminados, cuello de botella y puntualidad.',

  render(el, { A, CONFIG }) {
    // Con criterios parciales (botón «Criterios»), los pesos de los elegidos se reparten el 100%.
    const pesos = A.parcial
      ? A.funnel.map(f => `${esc(f.etapa.label)} ${Math.round((+f.etapa.peso || 0) / A.pesoSel * 100)}%`).join(' · ')
      : `${K} etapas, ${PESOS_IGUALES ? 'mismo peso por etapa' : 'ponderadas como en la hoja (ver Guía)'}`;
    const meter = A.funnel.map(f => f.aporte > 0 ? `<span style="flex:0 1 ${(f.aporte * 100).toFixed(2)}%;background:var(--b${f.i + 1})"></span>` : '').join('') + '<span class="rest"></span>';
    const nSel = A.sel.length;
    const terminados = A.parcial
      ? `Condominios con ${nSel === 1 ? 'el criterio elegido' : `los ${nSel} criterios elegidos`} al 100%`
      : (A.enElaboracion ? plural(A.enElaboracion, 'entregable en elaboración', 'entregables en elaboración') : 'Ninguno en elaboración');
    let punt;
    if (!A.conFechas) punt = `<p class="k-value k-text">Sin medir</p><p class="k-sub">La hoja no tiene «Fecha compromiso». Sin fecha no hay atraso medible.</p>`;
    else {
      const tarde = A.vencidos + A.atrasados;
      punt = `<p class="k-value">${A.enTiempo} <small>de ${A.conCompromiso} en tiempo</small></p>
        <p class="k-sub">${tarde ? `<span class="chip sev-crit"><i></i>${tarde} tarde</span> ` : ''}${A.enRiesgo ? `<span class="chip sev-serious"><i></i>${A.enRiesgo} en riesgo</span>` : ''}${!tarde && !A.enRiesgo ? 'Nadie fuera de umbral' : ''}</p>
        ${A.provisionales ? `<p class="k-sub">${A.provisionales} con plazo estándar de ${CONFIG.plazoEstandarDias} días</p>` : ''}`;
    }
    const c = A.cuello;
    el.innerHTML = `<div class="kpis" aria-live="polite">
      <div class="kpi">
        <p class="k-label">${A.parcial ? `Avance · ${nSel} de ${K} criterios` : 'Avance ponderado'}</p>
        <p class="k-value hero">${pctTxt(A.avance, 1)}</p>
        <div class="meter" role="img" aria-label="Aporte de cada etapa al avance">${meter}</div>
        <p class="k-sub">${A.n} condominios · ${pesos}</p>
      </div>
      <div class="kpi">
        <p class="k-label">${A.parcial ? 'Criterios cerrados' : 'Entregables terminados'}</p>
        <p class="k-value">${A.entregados} <small>de ${A.n}</small></p>
        <p class="k-sub">${terminados}</p>
      </div>
      <div class="kpi">
        <p class="k-label">Cuello de botella</p>
        <p class="k-value k-text">${c ? esc(c.etapa.label) : 'Sin atasco'}</p>
        <p class="k-sub">${c ? `${plural(c.espera, 'condominio', 'condominios')} con ${esc(ETAPAS[c.i - 1].label.toLowerCase())} terminada ${c.espera === 1 ? 'espera' : 'esperan'} aquí` : 'Ninguna etapa acumula espera'}</p>
      </div>
      <div class="kpi">
        <p class="k-label">Puntualidad</p>
        ${punt}
      </div>
    </div>`;
  },
};
