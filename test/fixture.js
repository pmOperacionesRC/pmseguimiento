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
