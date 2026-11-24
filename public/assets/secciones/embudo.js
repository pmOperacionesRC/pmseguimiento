// Flujo, agrupado por las fases del método (01 Diagnóstico → 02 Plan maestro → 03 Ejecución).
// Sin requisitos entre criterios: por cada uno, cuántos condominios lo cerraron y cuántos lo tienen en proceso.
import { ETAPAS, pctTxt } from '../logica.js';
import { esc, plural, muestra, enlazarTips } from '../nucleo/ui.js';

let ultimo = null;   // último análisis, para el tooltip

export default {
  id: 'embudo',
  pestana: 'resumen',
  titulo: 'Flujo',
  descripcion: 'Cuántos condominios han cerrado cada criterio y cuántos lo tienen en proceso.',

  montar(el) {
    el.innerHTML = `<div class="funnel"></div>
      <ul class="legend" aria-label="Leyenda del flujo">
        <li><span class="key k-done"></span>Cerrado (100%)</li>
        <li><span class="key k-proc"></span>En proceso</li>
        <li><span class="key k-pend"></span>Pendiente</li>
      </ul>
      <p class="note"></p>`;
    enlazarTips(el.querySelector('.funnel'), clave => {
      const f = ultimo && ultimo.funnel.find(x => x.i === +clave);
      if (!f) return '';
      return `<b>${esc(f.etapa.label)}</b><table>
        <tr><td>Cerrados</td><td>${f.completo}</td></tr><tr><td>En proceso</td><td>${f.proceso}</td></tr><tr><td>Pendientes</td><td>${f.pendiente}</td></tr>
        <tr><td>Aporte al avance</td><td>${pctTxt(f.aporte, 1)}</td></tr></table>`;
    });
  },

  render(el, { A, CONFIG }) {
    ultimo = A;
    const n = A.n || 1;
    const w = x => (x / n * 100).toFixed(2);
    const fila = f => {
      const i = f.i, esCuello = A.cuello && A.cuello.i === i;
      const sub = f.etapa.paralelo ? 'en paralelo' : '';
      return `<div class="f-row${esCuello ? ' is-cuello' : ''}" data-tip="${i}" tabindex="0">
        <span class="f-name"><span class="sw" style="background:${muestra(i)}"></span><span class="f-label">${esc(f.etapa.label)}<small>${esc(sub)}</small></span></span>
        <div class="stack" aria-hidden="true">
          ${f.completo ? `<span style="flex-basis:${w(f.completo)}%;background:${muestra(i)}"></span>` : ''}
          ${f.proceso ? `<span class="hatch-${Math.min(i + 1, 5)}" style="flex-basis:${w(f.proceso)}%"></span>` : ''}
          <span class="rest"></span>
        </div>
        <span class="num">${f.completo}<small>/${A.n}</small></span>
        <span class="num">${f.proceso || '<small>—</small>'}${esCuello ? ' <span class="tag-cuello">cuello</span>' : ''}</span>
      </div>`;
    };
    const fases = CONFIG.fases || [];
    const usadas = new Set(A.funnel.map(f => f.etapa.fase));          // solo fases con criterios elegidos
    let html = `<div class="f-row f-head"><span>Criterio</span><span></span><span class="num">Cerrados</span><span class="num">En proceso</span></div>`;
    fases.filter(fz => usadas.has(fz.id)).forEach(fz => {
      html += `<div class="f-phase"><span class="ph-n">${esc(fz.n)}</span>${esc(fz.label)}<span class="ph-d">${esc(fz.desc || '')}</span></div>`;
      html += A.funnel.filter(f => f.etapa.fase === fz.id).map(fila).join('');
    });
    html += A.funnel.filter(f => !fases.some(fz => fz.id === f.etapa.fase)).map(fila).join('');
    const siguiente = fases.find(fz => !ETAPAS.some(e => e.fase === fz.id));
    if (siguiente && !A.parcial) html += `<div class="f-next"><span><span class="ph-n">${esc(siguiente.n)}</span><b>${esc(siguiente.label)}</b></span><span>${A.entregados ? `<b>${plural(A.entregados, 'condominio', 'condominios')}</b> con entregables completos` : 'Ningún condominio con entregables completos todavía'}</span></div>`;
    el.querySelector('.funnel').innerHTML = html;
    const notas = [];
    notas.push('Cada criterio avanza libre, sin requisitos entre ellos. «Cuello» = el criterio con más condominios en proceso.');
    el.querySelector('.note').innerHTML = notas.join(' ');
  },
};
