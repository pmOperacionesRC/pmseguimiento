// Avance por condominio: barra segmentada por criterio (ancho = peso × % de cada criterio).
// El tooltip muestra el hito alcanzado en cada criterio y el siguiente paso (quién lo hace).
import { ETAPAS, ESTADOS, pctTxt } from '../logica.js';
import { esc, fmtFecha, plural, corto, muestra, enlazarTips, hitoTxt, pasoTxt, diasTxt } from '../nucleo/ui.js';

let ultimo = null;   // filas del último render, para el tooltip
let parcial = false; // ¿hay criterios fuera de la selección? (botón «Criterios»)

export default {
  id: 'avance',
  pestana: 'resumen',
  titulo: 'Avance por condominio',
  descripcion: 'Cada barra es el avance ponderado; sus tramos muestran qué criterios están hechos. Pasa el cursor para ver el hito de cada criterio y el siguiente paso.',

  montar(el) {
    el.innerHTML = '<ul class="legend" aria-label="Criterios"></ul><div class="ranking"></div>';
    enlazarTips(el.querySelector('.ranking'), clave => {
      const r = ultimo && ultimo.find(x => x.id === +clave);
      if (!r) return '';
      const extra = [];
      if (r.paso) extra.push(`<tr><td>Siguiente paso</td><td>${esc(pasoTxt(r))} · ${esc(r.paso.hace)}</td></tr>`);
      if (r.fechaLimite) extra.push(`<tr><td>Fecha límite</td><td>${esc(fmtFecha(r.fechaLimite))} (${diasTxt(r.diasLimite)})</td></tr>`);
      if (r.compromiso) extra.push(`<tr><td>Compromiso${r.provisional ? ' (estándar)' : ''}</td><td>${esc(fmtFecha(r.compromiso))}</td></tr>`);
      if (r.desv != null) extra.push(`<tr><td>Desv. vs plan</td><td>${(r.desv * 100).toFixed(0)} pp</td></tr>`);
      return `<b>${esc(r.nombre)}</b><table>${ETAPAS.map((e, i) => `<tr><td><span class="sw" style="background:${muestra(i)}"></span>${esc(e.label)}</td><td>${r.etapas[i] === null ? 'vacío' : `${pctTxt(r.vals[i])} · ${esc(hitoTxt(i, r.vals[i]))}`}</td></tr>`).join('')}
        <tr><td>${parcial ? 'Avance (criterios elegidos)' : 'Avance ponderado'}</td><td>${pctTxt(r.avance, 1)}</td></tr><tr><td>Estado</td><td>${ESTADOS[r.estado].label}</td></tr>${extra.join('')}</table>`;
    });
  },

  render(el, { filas, A }) {
    ultimo = filas; parcial = A.parcial;
    el.querySelector('.legend').innerHTML = A.funnel.map(f => `<li><span class="key" style="background:${muestra(f.i)}"></span>${esc(f.etapa.label)}</li>`).join('');
    const con = filas.filter(r => r.avance > 0).sort((a, b) => b.avance - a.avance || a.nombre.localeCompare(b.nombre, 'es'));
    const sin = filas.filter(r => r.avance <= 0).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const escala = `<div class="r-scale" aria-hidden="true"><span></span><span class="ticks"><span>0%</span><span class="t25">25%</span><span>50%</span><span class="t75">75%</span><span>100%</span></span><span></span></div>`;
    const html = con.map(r => {
      const segs = A.funnel.map(({ etapa, i }) => {
        const w = (+etapa.peso || 0) * r.vals[i] / A.pesoSel * 100;
        return w > 0 ? `<span style="flex-basis:${w.toFixed(2)}%;background:${muestra(i)}"></span>` : '';
      }).join('');
      const e = ESTADOS[r.estado];
      return `<div class="r-row" data-tip="${r.id}" tabindex="0" aria-label="${esc(r.nombre)}: ${pctTxt(r.avance)}, ${e.label}">
        <span class="r-name"><span class="dot sev-${e.sev}" title="${e.label}"></span><span class="t"><span class="full">${esc(r.nombre)}</span><span class="short">${esc(corto(r.nombre))}</span></span></span>
        <div class="stack thin" aria-hidden="true">${segs}<span class="rest"></span></div>
        <span class="num">${pctTxt(r.avance)}</span>
      </div>`;
    }).join('');
    el.querySelector('.ranking').innerHTML = (con.length ? escala + html : '<p class="empty">Ningún condominio con avance en este alcance.</p>') +
      (sin.length ? `<details class="sin-avance"><summary>${plural(sin.length, 'condominio sin avance', 'condominios sin avance')}</summary><p>${sin.map(r => esc(r.nombre)).join(' · ')}</p></details>` : '');
  },
};
