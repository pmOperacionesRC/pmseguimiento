// Requiere decisión: lo que no avanza sin una instrucción de Dirección.
import { ESTADOS, pctTxt } from '../logica.js';
import { esc, fmtFecha, chip, etapaActualTxt } from '../nucleo/ui.js';

export default {
  id: 'decisiones',
  pestana: 'resumen',
  ancho: 'medio',
  titulo: 'Requiere decisión',
  descripcion: 'Lo que no avanza solo. Ordenado por gravedad y por avance en juego.',

  render(el, { D, filas }) {
    const graves = filas.filter(r => ['vencido', 'atrasado', 'en_riesgo'].includes(r.estado) || (r.bloqueo && r.estado !== 'entregado'))
      .sort((a, b) => ESTADOS[a.estado].rank - ESTADOS[b.estado].rank || b.avance - a.avance);
    const ids = new Set(graves.map(r => r.id));
    const espera = filas.filter(r => r.estado === 'en_espera' && !ids.has(r.id)).sort((a, b) => b.avance - a.avance);
    const sinArranque = filas.filter(r => r.estado === 'por_iniciar' && !ids.has(r.id));
    const out = [];

    if (graves.length) {
      out.push(`<div class="att-group"><h3>Fuera de plan o bloqueados <span>${graves.length}</span></h3>${graves.slice(0, 6).map(r => {
        const e = ESTADOS[r.estado];
        const meta = [`Etapa: ${etapaActualTxt(r)}`, `Avance ${pctTxt(r.avance)}`];
        if (r.desv != null) meta.push(`${(r.desv * 100).toFixed(0)} pp vs plan`);
        if (r.compromiso) meta.push(`Compromiso ${fmtFecha(r.compromiso)}`);
        if (r.responsable) meta.push(esc(r.responsable));
        return `<div class="att-item sev-${r.bloqueo && e.sev !== 'crit' ? 'serious' : e.sev}">
          <div class="row1">${esc(r.nombre)} ${chip(r.estado)}${r.bloqueo ? ' <span class="chip sev-serious"><i></i>Bloqueado</span>' : ''}</div>
          <div class="meta">${meta.join(' · ')}</div>
          ${r.bloqueo ? `<div class="ask"><b>Bloqueo:</b> ${esc(r.bloqueo)}</div>` : ''}
          ${r.siguiente ? `<div class="meta"><b>Siguiente acción:</b> ${esc(r.siguiente)}</div>` : ''}
        </div>`;
      }).join('')}${graves.length > 6 ? `<p class="decide">+${graves.length - 6} más en la pestaña Detalle.</p>` : ''}</div>`);
    }
    if (espera.length) {
      out.push(`<div class="att-group"><h3>Trabajo iniciado fuera del frente activo <span>${espera.length}</span></h3>
        <ul class="att-list">${espera.slice(0, 5).map(r => `<li><span>${esc(r.nombre)}</span><span class="et">${esc(etapaActualTxt(r))}</span><span class="num">${pctTxt(r.avance)}</span></li>`).join('')}</ul>
        ${espera.length > 5 ? `<p class="decide">+${espera.length - 5} más con avance parcial.</p>` : ''}
        <p class="decide"><b>Decidir:</b> reactivar, calendarizar o cerrar. Mientras esperan, el diagnóstico envejece y las cotizaciones pierden vigencia.</p></div>`);
    }
    if (sinArranque.length) {
      out.push(`<div class="att-group"><h3>Frente activo sin arrancar <span>${sinArranque.length}</span></h3>
        <ul class="att-list">${sinArranque.map(r => `<li><span>${esc(r.nombre)}</span><span class="et">${r.compromiso ? 'Compromiso ' + esc(fmtFecha(r.compromiso)) : 'Sin fecha'}</span><span class="num">0%</span></li>`).join('')}</ul></div>`);
    }
    if (!out.length) out.push('<p class="empty">Nada requiere decisión con este alcance.</p>');
    if (D.idx.bloqueo < 0) out.push('<p class="decide">Agrega la columna «Bloqueo» en la hoja: lo que escribas ahí aparece aquí como petición directa al Director.</p>');
    el.innerHTML = `<div class="att">${out.join('')}</div>`;
  },
};
