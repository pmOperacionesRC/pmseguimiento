// Botón «Criterios»: elige qué criterios del plan alimentan cifras y paneles (reglas en docs/MANUAL.md, 4.6).
// Solo maneja la interfaz; el cálculo vive en logica.js (indicesDe, aplicarCriterios, analizar).
// Atajos: «Todos», y uno por cada responsable (PM, Administrador) para ver qué parte del avance depende de quién.
import { ETAPAS, PESO_TOTAL } from '../logica.js';
import { esc, muestra } from './ui.js';

// boton: abre y cierra el menú · menu: contenedor del menú · valor: texto dentro del botón
// obtener(): claves elegidas · cambiar(claves): guarda la selección y redibuja
export function montarCriterios({ boton, menu, valor, obtener, cambiar }) {
  const responsables = [...new Set(ETAPAS.map(e => e.responsable).filter(Boolean))];
  menu.innerHTML = `<div class="crit-head"><span>Criterios del plan</span>
      <span class="crit-atajos"><button type="button" data-atajo="">Todos</button>${responsables.map(r => `<button type="button" data-atajo="${esc(r)}">${esc(r)}</button>`).join('')}</span></div>
    <ul class="crit-lista">${ETAPAS.map((e, i) => `<li><label>
      <input type="checkbox" value="${esc(e.key)}">
      <span class="sw" style="background:${muestra(i)}"></span>
      <span class="crit-nombre">${esc(e.label)}<small>${esc(e.responsable || '')}</small></span>
      <span class="crit-peso">${Math.round((+e.peso || 0) / PESO_TOTAL * 100)}%</span>
    </label></li>`).join('')}</ul>
    <p class="crit-nota">Con una parte, el avance se recalcula solo con esos criterios y sus pesos. Estado, siguiente paso y calidad usan siempre el plan completo.</p>`;
  const cajas = [...menu.querySelectorAll('input[type="checkbox"]')];

  const pintar = () => {
    const sel = new Set(obtener());
    cajas.forEach(c => { c.checked = sel.has(c.value); });
    const n = cajas.filter(c => c.checked).length;
    cajas.forEach(c => { c.disabled = c.checked && n === 1; });   // siempre queda al menos uno
    valor.textContent = n === cajas.length ? `Todos (${n})` : `${n} de ${cajas.length}`;
    boton.classList.toggle('parcial', n < cajas.length);
  };
  const abrir = si => { menu.hidden = !si; boton.setAttribute('aria-expanded', String(si)); };

  boton.addEventListener('click', () => abrir(menu.hidden));
  menu.addEventListener('change', () => { cambiar(cajas.filter(c => c.checked).map(c => c.value)); pintar(); });
  menu.querySelector('.crit-atajos').addEventListener('click', ev => {
    const b = ev.target.closest('[data-atajo]'); if (!b) return;
    const quien = b.dataset.atajo;
    cambiar(ETAPAS.filter(e => !quien || e.responsable === quien).map(e => e.key)); pintar();
  });
  document.addEventListener('click', ev => { if (!menu.hidden && !menu.contains(ev.target) && !boton.contains(ev.target)) abrir(false); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !menu.hidden) { abrir(false); boton.focus(); } });
  pintar();
  return { pintar };
}
