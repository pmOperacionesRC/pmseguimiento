// Veredicto: la situación del alcance elegido en una sola lectura (pensado para el Director: 10 segundos).
// Orden: planes aprobados → qué espera una aprobación → dónde se atora → fecha límite más próxima.
import { ACTORES } from '../config.js';
import { pctTxt, porFechaLimite } from '../logica.js';
import { esc, plural, unir, diasTxt } from '../nucleo/ui.js';

// Cómo se nombra a cada aprobador dentro de una frase.
const DE = { [ACTORES.dirOps]: 'de Dirección de Operaciones', [ACTORES.mesa]: 'de la mesa directiva', [ACTORES.gerencias]: 'de las gerencias' };

export default {
  id: 'veredicto',
  pestana: 'resumen',
  marco: false,
  titulo: 'Veredicto',
  descripcion: 'La situación del alcance elegido en una sola lectura: planes aprobados, aprobaciones pendientes y atasco.',

  montar(el) { el.innerHTML = '<p class="veredicto">Leyendo la hoja de seguimiento…</p>'; },

  render(el, { A, alcance, filas, CONFIG }) {
    if (!A.n) { el.innerHTML = '<p class="veredicto">No hay condominios en este alcance.</p>'; return; }
    const alc = { todos: 'del programa', activos: 'del frente activo', avance: 'con avance' }[alcance];
    const uno = A.sel.length === 1;
    const partes = [];
    const cuantos = A.entregados === 0 ? '<b>ninguno tiene</b>' : `<b>${A.entregados} ${A.entregados === 1 ? 'tiene' : 'tienen'}</b>`;
    if (A.parcial) {
      partes.push(`<span class="crit-aviso">Solo ${esc(unir(A.funnel.map(x => x.etapa.label)))}</span>`);
      partes.push(`De <b>${A.n} condominios ${alc}</b>, ${cuantos} ${uno ? 'ese criterio cerrado' : 'esos criterios cerrados'}; el avance de ${uno ? 'ese criterio' : 'esos criterios'} es <b>${pctTxt(A.avance, 1)}</b>.`);
    } else {
      partes.push(`De <b>${A.n} condominios ${alc}</b>, ${cuantos} su plan aprobado; el avance ponderado es <b>${pctTxt(A.avance, 1)}</b>.`);
      const total = [...A.aprobaciones.values()].reduce((s, l) => s + l.length, 0);
      if (total) {
        const detalle = [...A.aprobaciones].map(([actor, l]) => `${l.length} ${DE[actor] || 'de ' + actor}`);
        partes.push(`<b>${plural(total, 'espera', 'esperan')} una aprobación</b>: ${unir(detalle)}.`);
      }
    }
    if (A.cuello) {
      const resp = A.cuello.etapa.responsable ? ` (${esc(A.cuello.etapa.responsable)})` : '';
      const req = A.cuello.requisitos.map(s => s.toLowerCase());
      partes.push(A.cuelloPor === 'proceso'
        ? `Donde más se acumula el trabajo es en <b>${esc(A.cuello.etapa.label.toLowerCase())}</b>${resp}: ${plural(A.cuello.proceso, 'condominio lo tiene', 'condominios lo tienen')} iniciado sin cerrar.`
        : `El mayor atasco está en <b>${esc(A.cuello.etapa.label.toLowerCase())}</b>${resp}: ${plural(A.cuello.espera, 'condominio espera', 'condominios esperan')} con ${esc(unir(req))} ${req.length > 1 ? 'listos' : 'lista'}.`);
    }
    const proximo = filas.filter(r => !r.completo && r.diasLimite != null && r.diasLimite >= 0).sort(porFechaLimite)[0];
    if (proximo) partes.push(`La fecha límite más próxima es la de <b>${esc(proximo.nombre)}</b> (${diasTxt(proximo.diasLimite)}), con ${pctTxt(proximo.avance)} de avance.`);
    if (CONFIG.estadosDeTiempo && A.vencidos + A.atrasados > 0) partes.push(`<b>${plural(A.vencidos + A.atrasados, 'condominio va', 'condominios van')} tarde</b> contra su fecha compromiso.`);
    if (A.enEspera > 0) partes.push(`${plural(A.enEspera, 'condominio con trabajo iniciado está', 'condominios con trabajo iniciado están')} fuera del frente activo.`);
    el.innerHTML = `<p class="veredicto">${partes.join(' ')}</p>`;
  },
};
