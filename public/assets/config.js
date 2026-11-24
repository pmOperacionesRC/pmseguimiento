// =====================================================================
// AJUSTES DEL TABLERO — lo único que normalmente se edita.
// Lo que cambies aquí se refleja solo en la pantalla y en la pestaña «Guía».
// Cada regla está explicada en docs/MANUAL.md (sección 4).
// =====================================================================

// Quién hace o decide cada hito. Se usan como etiquetas en pantalla («Lo hace», «En manos de»).
export const ACTORES = {
  pm: 'PM',
  admin: 'Administrador',
  dirOps: 'Dirección de Operaciones',
  mesa: 'Mesa directiva',
  gerencias: 'Gerencias contable y de operaciones',
};
const { pm, admin, dirOps, mesa, gerencias } = ACTORES;

export const CONFIG = {
  // Pestaña de la hoja con las fotos semanales (la llena el PM cada viernes; ver manual).
  hojaHistorial: 'historial',

  // Otras pestañas de la MISMA hoja que lee el tablero: nombre → gid (el número tras «gid=» en el enlace del
  // navegador estando en esa pestaña). No necesitan variable en Vercel; una variable CSV_<NOMBRE>_URL manda sobre esto.
  pestanasHoja: {},

  // Pestañas de la pantalla, en orden.
  pestanas: [
    { id: 'resumen', label: 'Resumen' },
    { id: 'detalle', label: 'Detalle' },
    { id: 'registrar', label: 'Registrar' },
    { id: 'calidad', label: 'Calidad de datos' },
    { id: 'guia',    label: 'Guía' },
  ],

  // Logo (si no carga, se muestra el nombre en texto).
  logoUrl: 'https://realcity.com.mx/storage/media/brandlogo_small_h_default_68c8554a662e77.50284364.png',

  // Fases del método de RealCity para Mantenimiento y Conservación.
  fases: [
    { id: 'diag', n: '01', label: 'Diagnóstico',         desc: 'Levantamiento técnico, riesgo y ruta crítica' },
    { id: 'plan', n: '02', label: 'Plan maestro',        desc: 'Fichas, comparativos, cronograma y presupuesto' },
    { id: 'ejec', n: '03', label: 'Ejecución y control', desc: 'Órdenes, evidencias y KPIs' },
  ],

  // ---------------------------------------------------------------------
  // Criterios del Plan Operativo Anual, en el orden de la hoja.
  //   label        nombre en pantalla
  //   alias        nombres de columna que acepta la hoja (sin importar acentos ni mayúsculas)
  //   peso         el MISMO peso de la fórmula «Entregable»: C×0.25 + D×0.10 + E×0.25 + F×0.10 + G×0.30
  //   responsable  quién lleva el criterio en general
  //   depende      criterios que deben estar al 100% para poder terminarlo (hoy ninguno: cada criterio avanza libre)
  //   paralelo     true = avanza junto a la ruta principal (Criticidad → Presupuesto)
  //   continuo     true = el porcentaje es un promedio o proporción, no tiene que caer exactamente en un nivel
  //   calculado    texto = la hoja lo calcula con fórmula; no se registra a mano ni desde «Registrar»
  //   niveles      hitos estándar; el porcentaje de la hoja debe corresponder a uno de ellos.
  //                Son también las subtareas que registrará Asana (mismos nombres, mismo orden).
  //       valor      porcentaje del criterio al cumplir el hito
  //       hito       nombre del hito
  //       hace       quién lo hace o lo decide
  //       registra   quién lo documenta (las aprobaciones las documenta siempre el PM)
  //       evidencia  qué lo demuestra
  //       aprobacion true = es una puerta de aprobación (aparece en «Requiere decisión»)
  //       requiere   { criterio: valor mínimo } que debe cumplirse para alcanzar este hito (hoy no se usa)
  // Si cambian los pesos en la hoja, cámbialos aquí; la pestaña «Calidad de datos» avisa cuando no coinciden.
  // ---------------------------------------------------------------------
  etapas: [
    {
      key: 'criticidad', label: 'Criticidad', fase: 'diag', peso: 0.25, responsable: pm, depende: [],
      alias: ['criticidad', 'analisis de criticidad'],
      niveles: [
        { valor: 0.25, hito: 'Diagnóstico disponible',         hace: pm,     registra: pm, evidencia: 'Análisis vigente revisado o reporte del recorrido en sitio' },
        { valor: 0.50, hito: 'Vulnerabilidades jerarquizadas', hace: pm,     registra: pm, evidencia: 'Lista jerarquizada: mantenimiento menor preventivo / mayor correctivo' },
        { valor: 0.75, hito: 'Ruta crítica',                   hace: pm,     registra: pm, evidencia: 'Diagrama de red con la ruta crítica' },
        { valor: 1.00, hito: 'Validado y enviado',             hace: dirOps, registra: pm, evidencia: 'Correo o minuta de validación y envío al administrador', aprobacion: true },
      ],
    },
    {
      key: 'fichas', label: 'Fichas técnicas', fase: 'plan', peso: 0.10, responsable: admin, depende: [], paralelo: true, continuo: true,
      alias: ['fichas tecnicas', 'fichas', 'ficha tecnica'],
      niveles: [
        { valor: 0.25, hito: 'Inventario de equipos',      hace: admin, registra: admin, evidencia: 'Lista de equipos del condominio (sale del recorrido)' },
        { valor: 0.50, hito: 'Mitad de las fichas',        hace: admin, registra: admin, evidencia: 'Fichas archivadas en la carpeta del condominio' },
        { valor: 0.75, hito: 'Tres cuartas partes',        hace: admin, registra: admin, evidencia: 'Fichas archivadas en la carpeta del condominio' },
        { valor: 1.00, hito: 'Todas las fichas',           hace: admin, registra: admin, evidencia: 'Una ficha por equipo del inventario' },
      ],
    },
    {
      // Avance = promedio de las actividades de la ruta crítica (correctivo mayor y proyectos de mejora).
      key: 'comparativos', label: 'Comparativos', fase: 'plan', peso: 0.25, responsable: admin, depende: [], paralelo: true, continuo: true,
      calculado: 'Se calcula solo en la hoja: promedio de los cuadros comparativos de la pestaña «Proyectos» (un proyecto = un cuadro).',
      alias: ['comparativos', 'comparativo', 'cuadro comparativo', 'cuadros comparativos'],
      niveles: [
        { valor: 0.20, hito: 'Cotizaciones solicitadas',      hace: admin, registra: admin, evidencia: 'Solicitudes enviadas a proveedores' },
        { valor: 0.40, hito: 'Tres cotizaciones recibidas',   hace: admin, registra: admin, evidencia: 'Mínimo tres cotizaciones por actividad' },
        { valor: 0.60, hito: 'Matriz llena',                  hace: admin, registra: admin, evidencia: 'Cuadro comparativo con precios y alcances' },
        { valor: 0.80, hito: 'Evaluación del PM',             hace: pm,    registra: pm,    evidencia: 'Evaluación y recomendación del PM en la matriz' },
        { valor: 1.00, hito: 'Decisión de la mesa directiva', hace: mesa,  registra: pm,    evidencia: 'Acta o minuta: ejecutar ya o agregar al presupuesto', aprobacion: true },
      ],
    },
    {
      key: 'cronograma', label: 'Cronograma', fase: 'plan', peso: 0.10, responsable: admin, depende: [], paralelo: true,
      alias: ['cronograma', 'programa de obra'],
      niveles: [
        { valor: 0.25, hito: 'Vencimientos de contratos y pólizas', hace: admin, registra: admin, evidencia: 'Fechas de firma, renovación y vencimiento' },
        { valor: 0.50, hito: 'Preventivos por equipo',              hace: admin, registra: admin, evidencia: 'Frecuencia de mantenimiento por equipo' },
        { valor: 0.75, hito: 'Fechas clave del condominio',         hace: admin, registra: admin, evidencia: 'Asambleas, pagos, trámites y correctivos programados' },
        { valor: 1.00, hito: 'Revisado por el PM',                  hace: pm,    registra: pm,    evidencia: 'Cronograma en la plantilla estándar con visto bueno' },
      ],
    },
    {
      key: 'presupuesto', label: 'Presupuesto', fase: 'plan', peso: 0.30, responsable: admin, depende: [],
      alias: ['presupuesto', 'presupuestos'],
      // Etapas de construcción del presupuesto. Después de la 5 se arma un cuadro comparativo por cada correctivo y mejora.
      niveles: [
        { valor: 0.20, hito: 'Método explicado y carpeta compartida',  hace: pm,        registra: pm,    evidencia: 'Sesión con el administrador sobre el método y acceso a la carpeta compartida' },
        { valor: 0.40, hito: 'Contratos, pólizas y recibos',          hace: admin,     registra: admin, evidencia: 'Contratos, pólizas y recibos de compra en la carpeta compartida' },
        { valor: 0.60, hito: 'Gastos fijos y variables',              hace: admin,     registra: admin, evidencia: 'Gastos fijos y variables capturados en la plantilla' },
        { valor: 0.80, hito: 'Mantenimiento preventivo documentado',  hace: admin,     registra: admin, evidencia: 'Partidas de preventivo con su contrato o cotización' },
        { valor: 1.00, hito: 'Correctivos y mejoras · aprobado',      hace: gerencias, registra: pm,    evidencia: 'Correctivos y mejoras identificados y correo de aprobación de gerencia contable y de operaciones', aprobacion: true },
      ],
    },
  ],

  // Columna de la hoja con el avance total oficial. Si no existe, el tablero lo calcula con los pesos de arriba.
  total: { label: 'Entregable', alias: ['entregable', 'avance total', 'total'], tolerancia: 0.005 },

  // Fecha límite de cada condominio = fecha de su asamblea menos estos días. Solo ordena; no genera semáforo.
  diasAntesDeAsamblea: 7,

  // Complejidad según el número de actividades de la ruta crítica (columna «Actividades ruta crítica»).
  // Umbrales provisionales: se calibran con los primeros análisis.
  complejidad: { baja: 5, media: 15 },   // ≤ 5 Baja · 6–15 Media · > 15 Alta

  // Un análisis de criticidad sigue vigente estos meses, contados desde la columna «Ultimo AC».
  vigenciaAnalisisMeses: 12,

  // Estados de tiempo (Vencido, Atrasado, En riesgo, En tiempo) y Puntualidad.
  // Apagados: hay asambleas a menos de 3 semanas y el semáforo mediría el calendario, no el desempeño.
  // Se encienden cuando exista una duración estándar por complejidad (ver manual, sección 4.5).
  estadosDeTiempo: false,
  plazoEstandarDias: 90,                  // solo con estados de tiempo: compromiso supuesto = inicio + este plazo
  umbrales: { riesgo: -0.10, atraso: -0.25 },

  formatoFecha: 'DMY',   // 'DMY' = 31/12/2026 · 'MDY' = 12/31/2026
  refrescoMin: 10,       // minutos entre lecturas automáticas
  cacheLocal: true,      // si la hoja no responde, mostrar la última lectura guardada (con aviso)
};
