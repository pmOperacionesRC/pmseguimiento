// Embudo del programa agrupado por las fases del método (01 Diagnóstico → 02 Plan maestro → 03 Ejecución).
import { ETAPAS, pctTxt } from '../logica.js';
import { esc, plural, muestra, enlazarTips } from '../nucleo/ui.js';

let ultimo = null;   // último análisis, para el tooltip

export default {
  id: 'embudo',
  pestana: 'resumen',
  ancho: 'medio',
  titulo: 'Embudo del programa',
  descripcion: 'Cuántos condominios han cerrado cada etapa, y cuántos esperan en ella con la etapa previa ya terminada.',

  montar(el) {
    el.innerHTML = `<div class="funnel"></div>
      <ul class="legend" aria-label="Leyenda del embudo">
        <li><span class="key k-done"></span>Cerrada (100%)</li>
        <li><span class="key k-proc"></span>En proceso</li>
        <li><span class="key k-pend"></span>Pendiente</li>
      </ul>
      <p class="note"></p>`;
    enlazarTips(el.querySelector('.funnel'), clave => {
      const f = ultimo && ultimo.funnel.find(x => x.i === +clave);
      if (!f) return '';
      return `<b>${esc(f.etapa.label)}</b><table><tr><td>Completos</td><td>${f.completo}</td></tr><tr><td>En proceso</td><td>${f.proceso}</td></tr><tr><td>Pendientes</td><td>${f.pendiente}</td></tr>${f.i > 0 ? `<tr><td>En espera</td><td>${f.espera}</td></tr>` : ''}<tr><td>Aporte al avance</td><td>${pctTxt(f.aporte, 1)}</td></tr></table>`;
    });
  },

  render(el, { A, CONFIG }) {
    ultimo = A;
    const n = A.n || 1;
    const w = x => (x / n * 100).toFixed(2);
    const fila = f => {
      const i = f.i, esCuello = A.cuello && A.cuello.i === i;
      return `<div class="f-row${esCuello ? ' is-cuello' : ''}" data-tip="${i}" tabindex="0">
        <span class="f-name"><span class="sw" style="background:${muestra(i)}"></span>${esc(f.etapa.label)}</span>
        <div class="stack" aria-hidden="true">
          ${f.completo ? `<span style="flex-basis:${w(f.completo)}%;background:${muestra(i)}"></span>` : ''}
          ${f.proceso ? `<span class="hatch-${Math.min(i + 1, 5)}" style="flex-basis:${w(f.proceso)}%"></span>` : ''}
          <span class="rest"></span>
        </div>
        <span class="num">${f.completo}<small>/${A.n}</small></span>
        <span class="num">${i === 0 ? '<small>—</small>' : f.espera}${esCuello ? ' <span class="tag-cuello">cuello</span>' : ''}</span>
      </div>`;
    };
    const fases = CONFIG.fases || [];
    const usadas = new Set(A.funnel.map(f => f.etapa.fase));          // solo fases con criterios elegidos
    let html = `<div class="f-row f-head"><span>Etapa</span><span></span><span class="num">Cerrados</span><span class="num">Espera</span></div>`;
    fases.filter(fz => usadas.has(fz.id)).forEach(fz => {
      html += `<div class="f-phase"><span class="ph-n">${esc(fz.n)}</span>${esc(fz.label)}<span class="ph-d">${esc(fz.desc || '')}</span></div>`;
      html += A.funnel.filter(f => f.etapa.fase === fz.id).map(fila).join('');
    });
    html += A.funnel.filter(f => !fases.some(fz => fz.id === f.etapa.fase)).map(fila).join('');
    const siguiente = fases.find(fz => !ETAPAS.some(e => e.fase === fz.id));
    if (siguiente && !A.parcial) html += `<div class="f-next"><span><span class="ph-n">${esc(siguiente.n)}</span><b>${esc(siguiente.label)}</b></span><span>${A.entregados ? `<b>${plural(A.entregados, 'condominio listo', 'condominios listos')}</b> para ejecutar` : 'Ningún condominio listo para ejecutar'}</span></div>`;
    el.querySelector('.funnel').innerHTML = html;
    const notas = [];
    if (A.sinSalida) notas.push(`<strong>${esc(A.sinSalida.etapa.label)}</strong> no ha cerrado ningún condominio, aunque ${plural(A.sinSalida.espera, 'condominio ya tiene', 'condominios ya tienen')} la etapa previa lista.`);
    notas.push('«Espera» = condominios con la etapa previa al 100% y esta incompleta.');
    el.querySelector('.note').innerHTML = notas.join(' ');
  },
};
