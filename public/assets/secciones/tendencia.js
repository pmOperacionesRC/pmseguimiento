// Tendencia y pronóstico: curva semanal desde la pestaña «Historial» de la hoja.
import { CONFIG } from '../config.js';
import { construirHistorial, serieHistorial, pronostico, pctTxt } from '../logica.js';
import { esc, fmtFecha, mostrarTip, ocultarTip } from '../nucleo/ui.js';

export default {
  id: 'tendencia',
  pestana: 'resumen',
  titulo: 'Tendencia y pronóstico',
  descripcion: 'Avance ponderado semana a semana y fecha estimada de cierre al ritmo actual.',
  hojas: [CONFIG.hojaHistorial],          // pestañas extra que esta sección necesita

  render(el, ctx) { dibujar(el, ctx); },
  alMostrar(el, ctx) { if (ctx.D) dibujar(el, ctx); },   // redibuja con el ancho real al cambiar de pestaña o tamaño
};

function dibujar(el, { filas, hojas, errores, A }) {
  const nombre = CONFIG.hojaHistorial;
  const serie = serieHistorial(construirHistorial(hojas[nombre] || []), filas.map(r => r.nombre), A ? A.sel : undefined);
  const etiqueta = A && A.parcial ? 'Avance (criterios elegidos)' : 'Avance ponderado';
  if (serie.length < 2) {
    const uno = serie.length === 1 ? `<p>Hay 1 foto (${esc(fmtFecha(serie[0].fecha))}). La curva aparece desde la segunda.</p>` : '';
    el.innerHTML = `<div class="trend-empty">${uno}
      <p>Sin historial no hay tendencia ni fecha estimada de cierre: la hoja solo guarda el estado de hoy.${errores[nombre] ? ` <b>No se pudo leer el historial:</b> ${esc(errores[nombre])}` : ''}</p>
      <ol>
        <li>En la hoja, crea la pestaña «Historial» con las mismas columnas y una columna «Fecha» al inicio.</li>
        <li>Cada viernes, copia las filas de seguimiento al final de «Historial» (pegar solo valores) con la fecha del día.</li>
        <li>Estando en la pestaña «Historial», copia el enlace del navegador y pide a quien administra el tablero que la conecte (una sola vez).</li>
      </ol></div>`;
    return;
  }
  const W = Math.max(300, el.clientWidth || 600), H = 220, ml = 40, mr = 64, mt = 14, mb = 28;
  const t0 = serie[0].fecha.getTime(), t1 = serie[serie.length - 1].fecha.getTime(), span = Math.max(1, t1 - t0);
  const x = d => ml + (d.getTime() - t0) / span * (W - ml - mr);
  const y = v => mt + (1 - v) * (H - mt - mb);
  const grid = [0, 0.25, 0.5, 0.75, 1].map(v => `<line x1="${ml}" x2="${W - mr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${ml - 6}" y="${y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('');
  const pts = serie.map(p => [x(p.fecha), y(p.avance)]);
  const linea = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = `${linea} L${pts[pts.length - 1][0].toFixed(1)} ${y(0)} L${pts[0][0].toFixed(1)} ${y(0)} Z`;
  const ult = serie[serie.length - 1], pu = pts[pts.length - 1];
  const xl = [serie[0], serie[Math.floor((serie.length - 1) / 2)], ult].filter((p, i, a) => a.indexOf(p) === i)
    .map(p => `<text x="${x(p.fecha)}" y="${H - 8}" text-anchor="middle">${esc(p.fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }))}</text>`).join('');
  const F = pronostico(serie);
  let texto = '';
  if (F && !F.eta) texto = `En las últimas ${F.puntos} fotos el avance <b>no ha subido</b>. Al ritmo actual el programa no tiene fecha de cierre.`;
  else if (F) {
    const años = (F.eta - new Date()) / (365 * 864e5);
    texto = `Ritmo de las últimas ${F.puntos} fotos: <b>+${(F.semanal * 100).toFixed(1)} pp por semana</b>. A ese ritmo el alcance seleccionado termina hacia <b>${años > 5 ? 'más de 5 años' : esc(fmtFecha(F.eta))}</b>.`;
  }
  el.innerHTML = `<svg class="trend-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Avance ponderado por fecha">
      ${grid}
      <path d="${area}" fill="var(--accent)" fill-opacity="0.10"/>
      <path d="${linea}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${pu[0]}" cy="${pu[1]}" r="5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>
      <text x="${pu[0] + 10}" y="${pu[1] + 4}" style="fill:var(--ink);font-weight:700;font-size:13px">${pctTxt(ult.avance, 1)}</text>
      ${xl}
      <line class="cross" x1="0" x2="0" y1="${mt}" y2="${y(0)}" stroke="var(--muted)" stroke-width="1" visibility="hidden"/>
      <rect class="hit" x="${ml}" y="${mt}" width="${W - ml - mr}" height="${H - mt - mb}" fill="transparent"/>
    </svg>${texto ? `<p class="forecast">${texto}</p>` : ''}`;
  const svg = el.querySelector('svg'), cross = svg.querySelector('.cross'), hit = svg.querySelector('.hit');
  hit.addEventListener('pointermove', ev => {
    const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * (W / r.width);
    let k = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - px) < Math.abs(pts[k][0] - px)) k = i; });
    cross.setAttribute('x1', pts[k][0]); cross.setAttribute('x2', pts[k][0]); cross.setAttribute('visibility', 'visible');
    const p = serie[k];
    mostrarTip(`<b>${esc(fmtFecha(p.fecha))}</b><table><tr><td>${etiqueta}</td><td>${pctTxt(p.avance, 1)}</td></tr><tr><td>${A && A.parcial ? 'Criterios cerrados' : 'Planes aprobados'}</td><td>${p.entregados} de ${p.n}</td></tr></table>`, ev.clientX, ev.clientY);
  });
  hit.addEventListener('pointerleave', () => { cross.setAttribute('visibility', 'hidden'); ocultarTip(); });
}
