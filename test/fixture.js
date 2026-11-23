// Datos sintéticos para pruebas. No uses nombres reales de clientes en el repositorio.
// «Entregable» reproduce la fórmula de la hoja: C*0.25 + D*0.10 + E*0.25 + F*0.10 + G*0.30
export const ENCABEZADO = ['Activo PM', 'Condominio', 'Criticidad', 'Fichas Técnicas', 'Comparativos', 'Cronograma', 'Presupuesto', 'Entregable'];
export const FILAS = [
  ['TRUE',  'Condominio A',          '100%', '80%',  '0%',   '50%',  '50%',  '53%'],
  ['FALSE', 'Condominio B',          '100%', '100%', '0%',   '0%',   '0%',   '35%'],
  ['FALSE', 'Condominio C',          '100%', '100%', '40%',  '100%', '0%',   '55%'],
  ['TRUE',  'Condominio D',          '100%', '0%',   '0%',   '0%',   '0%',   '25%'],
  ['TRUE',  'Condominio E',          '0%',   '0%',   '0%',   '0%',   '0%',   '0%'],
  ['',      'Condominio F',          '0%',   '0%',   '0%',   '0%',   '0%',   '0%'],
  ['FALSE', 'Condominio G',          '',     '0%',   '0%',   '0%',   '0%',   '0%'],
  ['TRUE',  'Condominio H, Torre 1', '100%', '100%', '100%', '100%', '100%', '100%'],
];
export const TABLA = [ENCABEZADO, ...FILAS];
export const CSV = TABLA.map(r => r.map(c => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\r\n');

// Plan Operativo Anual con columnas opcionales: puertas de aprobación, requisitos, escala y vigencia.
// Referencia: hoy = 6 nov 2026 · fecha límite = asamblea − 7 días.
export const POA = [
  ['ID', 'Activo PM', 'Condominio', 'Administrador', 'Fecha asamblea', 'Actividades ruta crítica', 'Ultimo AC',
    'Criticidad', 'Fichas Técnicas', 'Comparativos', 'Cronograma', 'Presupuesto', 'Entregable'],
  // Ruta crítica lista: espera la validación de Dirección de Operaciones
  ['RC-001', 'TRUE',  'Torre Norte',      'Admin Uno', '2026-11-27', '4',  '9 de abril 2026', '75%',  '25%',  '0%',   '0%',   '0%',  '21.25%'],
  // Comparativos evaluados por el PM: espera a la mesa directiva. Análisis de enero 2025: vencido
  ['RC-002', 'TRUE',  'Parque Sur',       'Admin Uno', '2026-12-15', '12', '2025-01-10',      '100%', '100%', '80%',  '100%', '40%', '77%'],
  // Presupuesto con visto bueno del PM: espera a las gerencias (aunque esté fuera del frente activo)
  ['RC-003', 'FALSE', 'Residencial Este', 'Admin Dos', '',           '20', '',                '100%', '100%', '100%', '100%', '80%', '94%'],
  // Comparativos sin análisis enviado (requisito) y presupuesto 30% (fuera de escala)
  ['RC-004', 'TRUE',  'Plaza Oeste',      'Admin Dos', '2026-11-20', '',   '',                '50%',  '0%',   '20%',  '0%',   '30%', '26.5%'],
  // ID repetido; sin avance
  ['RC-004', 'TRUE',  'Jardines',         'Admin Uno', '',           '',   '',                '0%',   '0%',   '0%',   '0%',   '0%',  '0%'],
];
