// =====================================================================
// PLANTILLA DE SECCIÓN — cópiala con otro nombre (ej. bloqueos.js) para una funcionalidad nueva.
// Luego impórtala y agrégala a la lista en secciones/index.js. Pasos completos: README, «Agregar una sección».
// Este archivo no se carga: el guion bajo al inicio lo marca como plantilla.
// =====================================================================
import { pctTxt } from '../logica.js';
import { esc } from '../nucleo/ui.js';

export default {
  id: 'mi-seccion',              // único, en minúsculas y sin espacios
  pestana: 'resumen',            // dónde aparece: un id de CONFIG.pestanas (o agrega una pestaña nueva ahí)
  ancho: 'completo',             // 'completo' (fila entera) o 'medio' (media fila en escritorio)
  // marco: false,               // sin marco ni título (como el veredicto)
  // requiereDatos: false,       // se dibuja aunque la hoja principal no haya cargado (como la Guía)
  // hojas: ['bloqueos'],        // otras pestañas de la hoja que necesita (ver README: «Leer otra pestaña»)
  titulo: 'Mi sección',
  descripcion: 'Una frase sobre qué pregunta responde. Aparece bajo el título y en la Guía.',

  // Opcional, una sola vez: estructura fija y eventos.
  // montar(el, ctx) {},

  // Obligatorio: se llama al cargar datos, al cambiar alcance o criterios y al pulsar «Actualizar».
  // ctx trae: CONFIG, D (hoja interpretada), todas (todas las filas), filas (filas del alcance elegido),
  //           A (medidas: avance, embudo, cuello…; A.sel = índices de criterios elegidos, A.parcial = no son todos),
  //           alcance, hojas (otras pestañas, filas crudas), errores (por pestaña), secciones, pestanas.
  render(el, { A, filas }) {
    el.innerHTML = `<p class="note">${esc(filas.length)} condominios · avance ${pctTxt(A.avance, 1)}</p>`;
  },

  // Opcional: se llama al mostrar su pestaña o al cambiar el tamaño de la ventana (útil para gráficas).
  // alMostrar(el, ctx) {},

  // Opcional: número o texto junto al nombre de la pestaña (como en Calidad de datos).
  // insignia(ctx) { return ''; },
};
