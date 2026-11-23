// Proyectos activos: lo que cada condominio tiene en curso (pestaña «Proyectos» de la hoja: Condominio, Número,
// Título, Estado). Respeta el alcance elegido. Estado vacío = Activo; Terminado, Cancelado o En pausa no aparecen.
// Unión con los condominios y reglas: logica.js › leerProyectos. Captura: docs/MANUAL.md, 3.7.
import { leerProyectos, proyectoTxt } from '../logica.js';
import { esc } from '../nucleo/ui.js';

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export default {
  id: 'proyectos',
  pestana: 'detalle',
  ancho: 'completo',
  hojas: ['proyectos'],
  titulo: 'Proyectos activos',
  descripcion: 'Proyectos en curso de cada condominio del alcance, con su número y título (pestaña «Proyectos» de la hoja).',

  render(el, { filas, hojas, errores }) {
    if (errores && errores.proyectos) { el.innerHTML = `<p class="empty">No se pudo leer la pestaña «Proyectos»: ${esc(errores.proyectos)}</p>`; return; }
    const P = leerProyectos(hojas && hojas.proyectos, filas);
    if (!P.configurada) {
      el.innerHTML = '<p class="empty">Falta la pestaña «Proyectos» en la hoja, con las columnas Condominio, Número, Título y Estado (manual, 3.7).</p>';
      return;
    }
    const con = filas.filter(r => P.porFila.has(r.id))
      .sort((a, b) => P.porFila.get(b.id).length - P.porFila.get(a.id).length || a.nombre.localeCompare(b.nombre, 'es'));
    const fuera = P.sinCondominio.filter(p => p.activo);
    const resumen = con.length
      ? `<p class="proy-resumen"><b>${plural(P.activos, 'proyecto activo', 'proyectos activos')}</b> en ${plural(con.length, 'condominio', 'condominios')} · ${plural(filas.length - con.length, 'condominio', 'condominios')} del alcance sin proyectos activos.</p>`
      : '<p class="empty">Aún no hay proyectos activos en estos condominios. Se agregan en la pestaña «Proyectos» de la hoja: una fila por proyecto.</p>';
    const lista = con.map(r => `<div class="proy-grupo">
        <h3>${esc(r.nombre)} <span>${P.porFila.get(r.id).length}</span></h3>
        <ul>${P.porFila.get(r.id).map(p => `<li>${p.numero ? `<b>${esc(p.numero)}</b> ` : ''}${esc(p.titulo || '(sin título)')}${p.estado && p.estado !== 'Activo' ? ` <small>${esc(p.estado)}</small>` : ''}</li>`).join('')}</ul>
      </div>`).join('');
    const aviso = fuera.length
      ? `<p class="decide"><b>Revisar en la hoja:</b> ${plural(fuera.length, 'proyecto', 'proyectos')} con un condominio que no está en la lista: ${esc(fuera.slice(0, 5).map(p => `${p.condominio || '(vacío)'} — ${proyectoTxt(p)}`).join('; '))}${fuera.length > 5 ? '…' : ''}</p>`
      : '';
    el.innerHTML = `${resumen}<div class="proy-lista">${lista}</div>${aviso}`;
  },
};
