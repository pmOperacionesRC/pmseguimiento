// Veredicto: la situación del alcance elegido en una sola lectura.
import { pctTxt } from '../logica.js';
import { esc, plural } from '../nucleo/ui.js';

const unir = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : (l[0] || '');

export default {
  id: 'veredicto',
  pestana: 'resumen',
  marco: false,
  titulo: 'Veredicto',
  descripcion: 'La situación del alcance elegido en una sola lectura.',

  montar(el) { el.innerHTML = '<p class="veredicto">Leyendo la hoja de seguimiento…</p>'; },

  render(el, { A, alcance }) {
    if (!A.n) { el.innerHTML = '<p class="veredicto">No hay condominios en este alcance.</p>'; return; }
    const alc = { todos: 'del programa', activos: 'del frente activo', avance: 'con avance' }[alcance];
    const f = A.funnel;
    const uno = A.sel.length === 1;
    const meta = A.parcial ? (uno ? 'ese criterio cerrado' : 'esos criterios cerrados') : 'entregable terminado';
    const medida = A.parcial ? `el avance de ${uno ? 'ese criterio' : 'esos criterios'}` : 'el avance ponderado';
    const partes = [];
    if (A.parcial) partes.push(`<span class="crit-aviso">Solo ${esc(unir(f.map(x => x.etapa.label)))}</span>`);
    partes.push(`De <b>${A.n} condominios ${alc}</b>, ${A.entregados === 0 ? '<b>ninguno tiene</b>' : `<b>${A.entregados} ${A.entregados === 1 ? 'tiene' : 'tienen'}</b>`} ${meta}; ${medida} es <b>${pctTxt(A.avance, 1)}</b>.`);
    if (f.length > 1 || !A.parcial) {
      const tramos = f.slice(0, 3).map((x, j) => j ? `${x.etapa.label.toLowerCase()} en ${x.completo}` : `${x.etapa.label} está completa en ${x.completo}`);
      partes.push(`${unir(tramos)}.`);
    }
    if (A.cuello) partes.push(`El mayor atasco está en <b>${A.cuello.etapa.label.toLowerCase()}</b>: ${plural(A.cuello.espera, 'condominio espera', 'condominios esperan')} con la etapa previa lista.`);
    if (A.vencidos + A.atrasados > 0) partes.push(`<b>${plural(A.vencidos + A.atrasados, 'condominio va', 'condominios van')} tarde</b> contra su fecha compromiso.`);
    else if (!A.conFechas) partes.push('Sin fechas compromiso en la hoja no es posible decir qué va tarde.');
    if (A.enEspera > 0) partes.push(`${plural(A.enEspera, 'condominio con trabajo iniciado está', 'condominios con trabajo iniciado están')} fuera del frente activo.`);
    el.innerHTML = `<p class="veredicto">${partes.join(' ')}</p>`;
  },
};
