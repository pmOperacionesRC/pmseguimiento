// Guía: manual de lectura generado desde config.js y desde el registro de secciones.
// Al agregar una sección al Resumen, aparece sola en «Orden de lectura».
import { ETAPAS, K, PESO_TOTAL, COLS, ESTADOS } from '../logica.js';
import { esc, chip, muestra } from '../nucleo/ui.js';

export default {
  id: 'guia',
  pestana: 'guia',
  marco: false,
  requiereDatos: false,
  titulo: 'Guía',
  descripcion: 'Cómo leer el tablero y cómo se calcula cada cifra.',

  render(el, { CONFIG, D, hojas, secciones, pestanas }) {
    const u = CONFIG.umbrales;
    const pesos = ETAPAS.map(e => `${esc(e.label)} ${Math.round((+e.peso || 0) / PESO_TOTAL * 100)}%`).join(' · ');
    const orden = secciones.filter(s => s.pestana === pestanas[0].id)
      .map(s => `<li><b>${esc(s.titulo)}:</b> ${esc(s.descripcion || '')}</li>`).join('');
    const fases = (CONFIG.fases || []).map(fz => {
      const et = ETAPAS.filter(e => e.fase === fz.id);
      return `<li><span class="ph"><b>${esc(fz.n)}</b>${esc(fz.label)}</span>
        <span class="note">${esc(fz.desc || '')}</span>
        ${et.length ? `<span class="et">${et.map(e => `<span><span class="sw" style="background:${muestra(ETAPAS.indexOf(e))}"></span>${esc(e.label)}</span>`).join('')}</span>` : '<span class="note">Fuera del alcance del programa: empieza cuando el entregable llega al 100%.</span>'}</li>`;
    }).join('');
    const reglas = Object.keys(ESTADOS).map(k => `<tr><td>${chip(k)}</td><td>${esc(ESTADOS[k].regla(u))}</td></tr>`).join('');
    const extras = Object.keys(hojas);
    el.innerHTML = `<div class="guia">
      <article class="panel">
        <header><h2>Orden de lectura</h2><p>Para una revisión de dos minutos con Dirección.</p></header>
        <ol>${orden}</ol>
      </article>
      <article class="panel">
        <header><h2>Método y etapas</h2><p>Fases publicadas por RealCity para Mantenimiento y Conservación.</p></header>
        <ul class="fase-lista">${fases}</ul>
      </article>
      <article class="panel">
        <header><h2>Indicadores</h2><p>Cómo se calcula cada cifra del tablero.</p></header>
        <dl class="def">
          <div><dt>Avance ponderado</dt><dd>Columna «${esc(CONFIG.total ? CONFIG.total.label : 'Entregable')}» de la hoja, que suma peso × % de cada etapa. Pesos actuales: ${pesos}. Si la columna falta, el tablero hace la misma suma; una etapa vacía cuenta 0%.</dd></div>
          <div><dt>Botón «Criterios»</dt><dd>Limita cifras, embudo, avance, detalle y tendencia a las etapas elegidas; sus pesos se reparten el 100% (ej.: Comparativos 25% + Presupuesto 30% → 45% / 55%). Estados, puntualidad y calidad de datos usan siempre el entregable completo. La selección se recuerda en este navegador.</dd></div>
          <div><dt>Entregables terminados</dt><dd>Condominios con las ${K} etapas al 100%. Son los que pasan a la fase de ejecución.</dd></div>
          <div><dt>Cuello de botella</dt><dd>Etapa con más condominios en espera, es decir, con la etapa previa al 100% y esta incompleta. Es donde se acumula el trabajo (teoría de restricciones).</dd></div>
          <div><dt>Etapa sin salida</dt><dd>Primera etapa que no ha cerrado ningún condominio aunque la anterior sí tenga cerrados.</dd></div>
          <div><dt>Puntualidad</dt><dd>Plan lineal: (hoy − inicio) ÷ (compromiso − inicio). Si falta el compromiso se usa inicio + ${CONFIG.plazoEstandarDias} días, marcado como «estándar».</dd></div>
          <div><dt>Pronóstico</dt><dd>Regresión lineal sobre las últimas 8 fotos semanales. Fecha estimada = lo que falta ÷ ritmo semanal.</dd></div>
        </dl>
      </article>
      <article class="panel">
        <header><h2>Estados</h2><p>Cada condominio recibe uno. El color siempre va acompañado de su nombre.</p></header>
        <div class="reglas"><table><tbody>${reglas}</tbody></table></div>
      </article>
      <article class="panel">
        <header><h2>Origen de los datos</h2></header>
        <ul>
          <li><b>Fuente:</b> hoja de seguimiento de la empresa en Google Sheets. El tablero la vuelve a leer cada ${CONFIG.refrescoMin} minutos o al pulsar «Actualizar».</li>
          <li><b>Condominios leídos:</b> ${D ? D.rows.length : '—'}.${extras.length ? ` <b>Otras pestañas:</b> ${extras.map(n => `«${esc(n)}» (${Math.max(0, (hojas[n] || []).length - 1)} filas)`).join(', ')}.` : ''}</li>
          <li><b>Columnas que acepta la hoja:</b> ${Object.values(COLS).map(c => esc(c.label)).join(', ')} y las ${K} etapas. Cuáles detectó está en la pestaña Calidad de datos.</li>
          <li>Manual completo: archivo MANUAL.md de la carpeta docs.</li>
        </ul>
      </article>
    </div>`;
  },
};
