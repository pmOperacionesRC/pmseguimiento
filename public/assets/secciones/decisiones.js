// Requiere decisión: lo que no avanza sin que alguien decida. Pensado para Dirección y gerencias.
// Orden: 1) puertas de aprobación (Dirección de Operaciones, mesa directiva, gerencias),
//        2) bloqueos (y estados de tiempo, si están encendidos), 3) trabajo detenido, 4) frente sin arrancar.
// Dentro de cada grupo: fecha límite más próxima primero (fecha de asamblea − 7 días).
import { ACTORES } from '../config.js';
import { ETAPAS, pctTxt, porFechaLimite } from '../logica.js';
import { esc, chip, pasoTxt, diasTxt, actorTag } from '../nucleo/ui.js';

// Cada puerta de aprobación: título del grupo y qué tiene que pasar para destrabarla.
const PUERTAS = [
  { actor: ACTORES.dirOps,    titulo: 'Validación del análisis',     accion: 'Validar el análisis de criticidad y su ruta crítica para enviarlos al administrador.' },
  { actor: ACTORES.mesa,      titulo: 'Decisión sobre comparativos', accion: 'El administrador presenta los comparativos evaluados por el PM: ejecutar ya o agregar al presupuesto.' },
  { actor: ACTORES.gerencias, titulo: 'Aprobación del presupuesto',  accion: 'Gerencia contable y gerencia de operaciones aprueban el presupuesto con sus correctivos y mejoras.' },
];
const MAX = 6;   // filas por grupo antes de remitir a Detalle

const quien = r => r.administrador || r.responsable || '';
const linea = (r, extra) => `<li><span>${esc(r.nombre)}${quien(r) ? ` <small>· ${esc(quien(r))}</small>` : ''}</span><span class="et">${esc(extra)}</span><span class="num">${pctTxt(r.avance)}</span></li>`;
const mas = (n, txt) => n > MAX ? `<p class="decide">+${n - MAX} ${txt}</p>` : '';

export default {
  id: 'decisiones',
  pestana: 'resumen',
  ancho: 'medio',
  titulo: 'Requiere decisión',
  descripcion: 'Primero lo que espera una aprobación; después, bloqueos y trabajo detenido. Ordenado por fecha límite más próxima.',

  render(el, { D, A, filas, CONFIG }) {
    const out = [];

    // 1) Puertas de aprobación
    for (const p of PUERTAS) {
      const lista = A.aprobaciones.get(p.actor) || [];
      if (!lista.length) continue;
      const criterio = (ETAPAS.find(e => (e.niveles || []).some(n => n.aprobacion && n.hace === p.actor)) || {}).label || '';
      out.push(`<div class="att-group"><h3>${actorTag(p.actor)} ${esc(p.titulo)} <span>${lista.length}</span></h3>
        <ul class="att-list">${lista.slice(0, MAX).map(r => linea(r, [criterio, diasTxt(r.diasLimite)].filter(Boolean).join(' · '))).join('')}</ul>
        ${mas(lista.length, 'más en la pestaña Detalle.')}
        <p class="decide"><b>Para destrabar:</b> ${esc(p.accion)}</p></div>`);
    }

    // 2) Bloqueos (y fuera de plan, solo con estados de tiempo encendidos)
    const tiempo = CONFIG.estadosDeTiempo ? ['vencido', 'atrasado', 'en_riesgo'] : [];
    const graves = filas.filter(r => !r.completo && (r.bloqueo || tiempo.includes(r.estado))).sort(porFechaLimite);
    if (graves.length) {
      out.push(`<div class="att-group"><h3>${CONFIG.estadosDeTiempo ? 'Bloqueados o fuera de plan' : 'Bloqueados'} <span>${graves.length}</span></h3>${graves.slice(0, MAX).map(r => {
        const meta = [`Sigue: ${pasoTxt(r)}`, `Avance ${pctTxt(r.avance)}`, diasTxt(r.diasLimite), quien(r)].filter(Boolean);
        return `<div class="att-item sev-serious">
          <div class="row1">${esc(r.nombre)} ${chip(r.estado)}${r.bloqueo ? ' <span class="chip sev-serious"><i></i>Bloqueado</span>' : ''}</div>
          <div class="meta">${meta.map(esc).join(' · ')}</div>
          ${r.bloqueo ? `<div class="ask"><b>Bloqueo:</b> ${esc(r.bloqueo)}</div>` : ''}
          ${r.siguiente ? `<div class="meta"><b>Siguiente acción:</b> ${esc(r.siguiente)}</div>` : ''}
        </div>`;
      }).join('')}${mas(graves.length, 'más en la pestaña Detalle.')}</div>`);
    }

    // 3) Trabajo iniciado fuera del frente activo
    const vistos = new Set([...A.aprobaciones.values()].flat().concat(graves).map(r => r.id));
    const espera = filas.filter(r => r.estado === 'en_espera' && !vistos.has(r.id)).sort(porFechaLimite);
    if (espera.length) {
      out.push(`<div class="att-group"><h3>Trabajo iniciado fuera del frente activo <span>${espera.length}</span></h3>
        <ul class="att-list">${espera.slice(0, MAX).map(r => linea(r, pasoTxt(r))).join('')}</ul>
        ${mas(espera.length, 'más con avance parcial.')}
        <p class="decide"><b>Decidir:</b> reactivar, calendarizar o cerrar. Mientras esperan, el diagnóstico envejece y las cotizaciones pierden vigencia.</p></div>`);
    }

    // 4) Frente activo sin arrancar
    const sinArranque = filas.filter(r => r.estado === 'por_iniciar' && !vistos.has(r.id)).sort(porFechaLimite);
    if (sinArranque.length) {
      out.push(`<div class="att-group"><h3>Frente activo sin arrancar <span>${sinArranque.length}</span></h3>
        <ul class="att-list">${sinArranque.slice(0, MAX).map(r => linea(r, diasTxt(r.diasLimite) || 'Sin fecha de asamblea')).join('')}</ul>
        ${mas(sinArranque.length, 'más en la pestaña Detalle.')}</div>`);
    }

    if (!out.length) out.push('<p class="empty">Nada requiere decisión con este alcance.</p>');
    if (D.idx.bloqueo < 0) out.push('<p class="decide">Agrega la columna «Bloqueo» en la hoja: lo que escribas ahí aparece aquí como petición directa a Dirección.</p>');
    el.innerHTML = `<div class="att">${out.join('')}</div>`;
  },
};
