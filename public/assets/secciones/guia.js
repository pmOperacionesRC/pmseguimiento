// Guía: manual de lectura generado desde config.js y desde el registro de secciones.
// Al agregar una sección al Resumen, aparece sola en «Orden de lectura». Las escalas salen de CONFIG.etapas[].niveles,
// así que la Guía nunca contradice la configuración.
import { ETAPAS, K, PESO_TOTAL, COLS, ESTADOS } from '../logica.js';
import { esc, chip, muestra } from '../nucleo/ui.js';

const pct = v => Math.round(v * 100) + '%';

export default {
  id: 'guia',
  pestana: 'guia',
  marco: false,
  requiereDatos: false,
  titulo: 'Guía',
  descripcion: 'Cómo leer el tablero, qué significa cada porcentaje y cómo se calcula cada cifra.',

  render(el, { CONFIG, D, hojas, secciones, pestanas }) {
    const u = CONFIG.umbrales;
    const pesos = ETAPAS.map(e => `${esc(e.label)} ${Math.round((+e.peso || 0) / PESO_TOTAL * 100)}%`).join(' · ');
    const orden = secciones.filter(s => s.pestana === pestanas[0].id)
      .map(s => `<li><b>${esc(s.titulo)}:</b> ${esc(s.descripcion || '')}</li>`).join('');
    const fases = (CONFIG.fases || []).map(fz => {
      const et = ETAPAS.filter(e => e.fase === fz.id);
      return `<li><span class="ph"><b>${esc(fz.n)}</b>${esc(fz.label)}</span>
        <span class="note">${esc(fz.desc || '')}</span>
        ${et.length ? `<span class="et">${et.map(e => `<span><span class="sw" style="background:${muestra(ETAPAS.indexOf(e))}"></span>${esc(e.label)}</span>`).join('')}</span>` : '<span class="note">Fuera del alcance del plan: empieza cuando el presupuesto está aprobado.</span>'}</li>`;
    }).join('');
    const flujo = ETAPAS.map((e, i) => {
      return `<tr><td><span class="sw" style="background:${muestra(i)}"></span>${esc(e.label)}</td>
        <td>${e.calculado ? 'Se calcula desde la pestaña «Proyectos»' : e.paralelo ? 'En paralelo' : 'Ruta principal'}</td><td class="r">${Math.round((+e.peso || 0) / PESO_TOTAL * 100)}%</td></tr>`;
    }).join('');
    const escalas = ETAPAS.map((e, i) => `<div class="escala">
        <h3><span class="sw" style="background:${muestra(i)}"></span>${esc(e.label)}${e.continuo ? ' <small>porcentaje continuo: promedio o proporción</small>' : ''}</h3>
        <table><thead><tr><th>%</th><th>Hito</th><th>Evidencia</th></tr></thead><tbody>
        ${(e.niveles || []).map(n => `<tr${n.aprobacion ? ' class="es-aprob"' : ''}><td class="r">${pct(n.valor)}</td><td>${esc(n.hito)}${n.aprobacion ? ' ★' : ''}</td>
          <td>${esc(n.evidencia || '')}</td></tr>`).join('')}
        </tbody></table></div>`).join('');
    const reglas = Object.keys(ESTADOS).filter(k => CONFIG.estadosDeTiempo || !ESTADOS[k].tiempo)
      .map(k => `<tr><td>${chip(k)}</td><td>${esc(ESTADOS[k].regla(u))}</td></tr>`).join('');
    const columnas = Object.values(COLS).filter(c => CONFIG.estadosDeTiempo || !c.soloConTiempo).map(c => esc(c.label));
    const extras = Object.keys(hojas);
    el.innerHTML = `<div class="guia">
      <article class="panel">
        <header><h2>Orden de lectura</h2><p>Para una revisión de dos minutos con Dirección.</p></header>
        <ol>${orden}</ol>
      </article>
      <article class="panel">
        <header><h2>Método y fases</h2><p>Fases publicadas por RealCity para Mantenimiento y Conservación.</p></header>
        <ul class="fase-lista">${fases}</ul>
      </article>
      <article class="panel ancho">
        <header><h2>Flujo</h2><p>Cada criterio avanza libre, sin requisitos entre ellos. La ruta principal (Criticidad → Presupuesto) solo decide qué se muestra como siguiente paso. Todo avance lo registra el PM.</p></header>
        <div class="reglas"><table><thead><tr><th>Criterio</th><th>Cómo avanza</th><th class="r">Peso</th></tr></thead><tbody>${flujo}</tbody></table></div>
      </article>
      <article class="panel ancho">
        <header><h2>Qué significa cada porcentaje</h2><p>Cada porcentaje corresponde a un hito con su evidencia. Las filas resaltadas (★) son aprobaciones: se registran en menos de 48 horas, con la fecha de la aprobación (no la de captura).</p></header>
        <div class="escalas">${escalas}</div>
      </article>
      <article class="panel">
        <header><h2>Indicadores</h2><p>Cómo se calcula cada cifra del tablero.</p></header>
        <dl class="def">
          <div><dt>Entregables completos</dt><dd>Condominios con los ${K} criterios al 100%.</dd></div>
          <div><dt>Presupuestos aprobados</dt><dd>Condominios con el Presupuesto al 100% (correctivos y mejoras aprobados), aunque falten otros entregables.</dd></div>
          <div><dt>Avance ponderado</dt><dd>Columna «${esc(CONFIG.total ? CONFIG.total.label : 'Entregable')}» de la hoja, que suma peso × % de cada criterio. Pesos actuales: ${pesos}. Si la columna falta, el tablero hace la misma suma; un criterio vacío cuenta 0%.</dd></div>
          <div><dt>Siguiente paso</dt><dd>El siguiente hito del primer criterio sin cerrar, con preferencia por la ruta principal (Criticidad → Presupuesto).</dd></div>
          <div><dt>Cuello de botella</dt><dd>Criterio con más condominios iniciados y sin cerrar: ahí se acumula el trabajo.</dd></div>
          <div><dt>Fecha límite</dt><dd>Fecha de asamblea menos ${CONFIG.diasAntesDeAsamblea} días. Solo ordena las listas; no genera semáforo.</dd></div>
          <div><dt>Complejidad</dt><dd>Por actividades de la ruta crítica: hasta ${CONFIG.complejidad.baja} Baja, hasta ${CONFIG.complejidad.media} Media, más Alta. Umbrales provisionales.</dd></div>
          <div><dt>Botón «Criterios»</dt><dd>Limita cifras, flujo, avance, detalle y tendencia a los criterios elegidos; sus pesos se reparten el 100%. Estado, siguiente paso y calidad usan siempre el plan completo.</dd></div>
          <div><dt>Puntualidad</dt><dd>${CONFIG.estadosDeTiempo
            ? `Plan lineal: (hoy − inicio) ÷ (compromiso − inicio). Sin compromiso se usa inicio + ${CONFIG.plazoEstandarDias} días.`
            : 'Desactivada por ahora: con asambleas a menos de 3 semanas el semáforo mediría el calendario, no el desempeño. Se activa cuando exista una duración estándar por complejidad.'}</dd></div>
          <div><dt>Pronóstico</dt><dd>Regresión lineal sobre las últimas 8 fotos semanales. Fecha estimada = lo que falta ÷ ritmo semanal.</dd></div>
        </dl>
      </article>
      <article class="panel">
        <header><h2>Estados</h2><p>Cada condominio recibe uno. El color siempre va acompañado de su nombre.</p></header>
        <div class="reglas"><table><tbody>${reglas}</tbody></table></div>
      </article>
      <article class="panel ancho">
        <header><h2>Origen de los datos</h2></header>
        <ul>
          <li><b>Fuente:</b> hoja de seguimiento de la empresa en Google Sheets. El tablero la vuelve a leer cada ${CONFIG.refrescoMin} minutos o al pulsar «Actualizar».</li>
          <li><b>Condominios leídos:</b> ${D ? D.rows.length : '—'}.${extras.length ? ` <b>Otras pestañas:</b> ${extras.map(n => `«${esc(n)}» (${Math.max(0, (hojas[n] || []).length - 1)} filas)`).join(', ')}.` : ''}</li>
          <li><b>Columnas que acepta la hoja:</b> ${columnas.join(', ')} y los ${K} criterios. Cuáles detectó está en la pestaña Calidad de datos.</li>
          <li>Manual completo: archivo MANUAL.md de la carpeta docs.</li>
        </ul>
      </article>
    </div>`;
  },
};
