// =====================================================================
// AJUSTES DEL TABLERO — lo único que normalmente se edita.
// Lo que cambies aquí se refleja solo en la pantalla y en la pestaña «Guía».
// =====================================================================
export const CONFIG = {
  // Pestaña de la hoja con las fotos semanales (la llena el PM cada viernes; ver manual).
  hojaHistorial: 'historial',

  // Pestañas de la pantalla, en orden.
  pestanas: [
    { id: 'resumen', label: 'Resumen' },
    { id: 'detalle', label: 'Detalle' },
    { id: 'calidad', label: 'Calidad de datos' },
    { id: 'guia',    label: 'Guía' },
  ],

  // Logo (si no carga, se muestra el nombre en texto).
  logoUrl: 'https://realcity.com.mx/storage/media/brandlogo_small_h_default_68c8554a662e77.50284364.png',

  // Fases del método de RealCity para Mantenimiento y Conservación.
  fases: [
    { id: 'diag', n: '01', label: 'Diagnóstico',         desc: 'Levantamiento técnico y riesgo' },
    { id: 'plan', n: '02', label: 'Plan maestro',        desc: 'Fichas, comparativos, cronograma y presupuesto' },
    { id: 'ejec', n: '03', label: 'Ejecución y control', desc: 'Órdenes, evidencias y KPIs' },
  ],

  // Criterios del entregable, en orden.
  //   label = nombre en pantalla · alias = nombres de columna que acepta la hoja (sin importar acentos ni mayúsculas)
  //   peso  = el MISMO peso de la fórmula «Entregable» de la hoja: C×0.25 + D×0.10 + E×0.25 + F×0.10 + G×0.30
  // Si cambian en la hoja, cámbialos aquí; la pestaña «Calidad de datos» avisa cuando no coinciden.
  etapas: [
    { key: 'criticidad',   label: 'Criticidad',      fase: 'diag', peso: 0.25, alias: ['criticidad', 'analisis de criticidad'] },
    { key: 'fichas',       label: 'Fichas técnicas', fase: 'plan', peso: 0.10, alias: ['fichas tecnicas', 'fichas', 'ficha tecnica'] },
    { key: 'comparativos', label: 'Comparativos',    fase: 'plan', peso: 0.25, alias: ['comparativos', 'comparativo', 'cuadro comparativo'] },
    { key: 'cronograma',   label: 'Cronograma',      fase: 'plan', peso: 0.10, alias: ['cronograma', 'programa de obra'] },
    { key: 'presupuesto',  label: 'Presupuesto',     fase: 'plan', peso: 0.30, alias: ['presupuesto', 'presupuestos'] },
  ],

  // Columna de la hoja con el avance total oficial. Si no existe, el tablero lo calcula con los pesos de arriba.
  total: { label: 'Entregable', alias: ['entregable', 'avance total', 'total'], tolerancia: 0.005 },

  // Si hay «Fecha inicio» pero no «Fecha compromiso», se supone este plazo. 0 = no suponer.
  plazoEstandarDias: 90,

  // Diferencia entre avance real y avance planeado que marca «En riesgo» y «Atrasado».
  umbrales: { riesgo: -0.10, atraso: -0.25 },

  formatoFecha: 'DMY',   // 'DMY' = 31/12/2026 · 'MDY' = 12/31/2026
  refrescoMin: 10,       // minutos entre lecturas automáticas
  cacheLocal: true,      // si la hoja no responde, mostrar la última lectura guardada (con aviso)
};
