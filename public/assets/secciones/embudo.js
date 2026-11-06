// Flujo del plan anual, agrupado por las fases del método (01 Diagnóstico → 02 Plan maestro → 03 Ejecución).
// «Espera» usa los requisitos reales de cada criterio (CONFIG.etapas[].depende), no el orden de la hoja:
// Fichas avanza en paralelo; Comparativos espera a Criticidad; Presupuesto, a Comparativos y Cronograma.
import { ETAPAS, pctTxt } from '../logica.js';
import { esc, plural, unir, muestra, enlazarTips } from '../nucleo/ui.js';

let ultimo = null;   // último análisis, para el tooltip

export default {
  id: 'embudo',
  pestana: 'resumen',
  ancho: 'medio',
  titulo: 'Flujo del plan anual',
  descripcion: 'Cuántos condominios han cerrado cada criterio y cuántos esperan en él con sus requisitos listos.',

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
      const req = f.requisitos.length ? esc(unir(f.requisitos)) + ' al 100%' : 'ninguno: puede empezar desde el inicio';
      return `<b>${esc(f.etapa.label)}</b><table>
        <tr><td>Lo lleva</td><td>${esc(f.etapa.responsable || '—')}</td></tr>
        <tr><td>Requiere</td><td>${req}</td></tr>
        <tr><td>Cerrados</td><td>${f.completo}</td></tr><tr><td>En proceso</td><td>${f.proceso}</td></tr><tr><td>Pendientes</td><td>${f.pendiente}</td></tr>
        ${f.espera != null ? `<tr><td>En espera</td><td>${f.espera}</td></tr>` : ''}
        <tr><td>Aporte al avance</td><td>${pctTxt(f.aporte, 1)}</td></tr></table>`;
    });
  },

  render(el, { A, CONFIG }) {
    ultimo = A;
    const n = A.n || 1;
    const w = x => (x / n * 100).toFixed(2);
    const fila = f => {
      const i = f.i, esCuello = A.cuello && A.cuello.i === i;
      const sub = [f.etapa.responsable, f.etapa.paralelo ? 'en paralelo' : ''].filter(Boolean).join(' · ');
      return `<div class="f-row${esCuello ? ' is-cuello' : ''}" data-tip="${i}" tabindex="0">
        <span class="f-name"><span class="sw" style="background:${muestra(i)}"></span><span class="f-label">${esc(f.etapa.label)}<small>${esc(sub)}</small></span></span>
        <div class="stack" aria-hidden="true">
          ${f.completo ? `<span style="flex-basis:${w(f.completo)}%;background:${muestra(i)}"></span>` : ''}
          ${f.proceso ? `<span class="hatch-${Math.min(i + 1, 5)}" style="flex-basis:${w(f.proceso)}%"></span>` : ''}
          <span class="rest"></span>
        </div>
        <span class="num">${f.completo}<small>/${A.n}</small></span>
        <span class="num">${f.espera == null ? '<small>—</small>' : f.espera}${esCuello ? ' <span class="tag-cuello">cuello</span>' : ''}</span>
      </div>`;
    };
    const fases = CONFIG.fases || [];
    const usadas = new Set(A.funnel.map(f => f.etapa.fase));          // solo fases con criterios elegidos
    let html = `<div class="f-row f-head"><span>Criterio</span><span></span><span class="num">Cerrados</span><span class="num">Espera</span></div>`;
    fases.filter(fz => usadas.has(fz.id)).forEach(fz => {
      html += `<div class="f-phase"><span class="ph-n">${esc(fz.n)}</span>${esc(fz.label)}<span class="ph-d">${esc(fz.desc || '')}</span></div>`;
      html += A.funnel.filter(f => f.etapa.fase === fz.id).map(fila).join('');
    });
    html += A.funnel.filter(f => !fases.some(fz => fz.id === f.etapa.fase)).map(fila).join('');
    const siguiente = fases.find(fz => !ETAPAS.some(e => e.fase === fz.id));
    if (siguiente && !A.parcial) html += `<div class="f-next"><span><span class="ph-n">${esc(siguiente.n)}</span><b>${esc(siguiente.label)}</b></span><span>${A.entregados ? `<b>${plural(A.entregados, 'plan aprobado', 'planes aprobados')}</b> ${A.entregados === 1 ? 'listo' : 'listos'} para ejecutar` : 'Ningún plan aprobado todavía'}</span></div>`;
    el.querySelector('.funnel').innerHTML = html;
    const notas = [];
    if (A.sinSalida) notas.push(`<strong>${esc(A.sinSalida.etapa.label)}</strong> no ha cerrado ningún condominio, aunque ${plural(A.sinSalida.espera, 'condominio ya tiene', 'condominios ya tienen')} sus requisitos listos.`);
    notas.push('«Espera» = condominios con los requisitos del criterio al 100% y el criterio incompleto. Sin requisitos (—), el criterio puede empezar desde el inicio.');
    el.querySelector('.note').innerHTML = notas.join(' ');
  },
};
