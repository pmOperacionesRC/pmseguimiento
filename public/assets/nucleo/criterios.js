// Botón «Criterios»: elige qué etapas del entregable alimentan KPIs y paneles (reglas en docs/MANUAL.md).
// Solo maneja la interfaz; el cálculo vive en logica.js (indicesDe, aplicarCriterios, analizar).
import { ETAPAS, PESO_TOTAL } from '../logica.js';
import { esc, muestra } from './ui.js';

// boton: abre y cierra el menú · menu: contenedor del menú · valor: texto dentro del botón
// obtener(): claves elegidas · cambiar(claves): guarda la selección y redibuja
export function montarCriterios({ boton, menu, valor, obtener, cambiar }) {
  menu.innerHTML = `<div class="crit-head"><span>Criterios del entregable</span><button type="button" class="crit-todos">Todos</button></div>
    <ul class="crit-lista">${ETAPAS.map((e, i) => `<li><label>
      <input type="checkbox" value="${esc(e.key)}">
      <span class="sw" style="background:${muestra(i)}"></span>
      <span class="crit-nombre">${esc(e.label)}</span>
      <span class="crit-peso">${Math.round((+e.peso || 0) / PESO_TOTAL * 100)}%</span>
    </label></li>`).join('')}</ul>
    <p class="crit-nota">Con una parte, el avance se recalcula solo con esos criterios y sus pesos. Estados, puntualidad y calidad usan siempre el entregable completo.</p>`;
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
  menu.querySelector('.crit-todos').addEventListener('click', () => { cambiar(ETAPAS.map(e => e.key)); pintar(); });
  document.addEventListener('click', ev => { if (!menu.hidden && !menu.contains(ev.target) && !boton.contains(ev.target)) abrir(false); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !menu.hidden) { abrir(false); boton.focus(); } });
  pintar();
  return { pintar };
}
