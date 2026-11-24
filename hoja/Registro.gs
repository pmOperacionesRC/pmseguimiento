/**
 * @OnlyCurrentDoc  Permiso mínimo: el script solo puede tocar ESTA hoja, ninguna otra del Drive.
 *
 * Registro de hitos del tablero Seguimiento Operación Condominial (RealCity México).
 *
 * Vive DENTRO de la hoja: Extensiones › Apps Script. Lo llama solo el servidor del tablero (api/registrar.js),
 * que ya revisó quién registra y las reglas del plan. Aquí solo se escribe, con cuidado:
 *   1. comprueba el secreto (lo crea activarRegistro(); vive en Propiedades del script › SECRETO)
 *   2. bloquea la hoja para que dos registros no se pisen
 *   3. comprueba que la columna, la fila y el valor sigan siendo los que vio el tablero; si algo cambió, no escribe
 *   4. escribe el porcentaje y agrega una fila a la bitácora «Hitos»; si la bitácora falla, deshace el porcentaje
 *
 * Instalación: docs/MANUAL.md, sección 3.5. Si cambias este código, publica una versión nueva:
 * Implementar › Gestionar implementaciones › Editar (lápiz) › Versión: Nueva versión › Implementar.
 */

// Columnas de la bitácora, en este orden. No las reordenes en la hoja: el registro escribe por posición.
var ENCABEZADOS = ['Registrado', 'ID', 'Condominio', 'Criterio', 'Hito', 'Porcentaje', 'Anterior',
  'Fecha del hito', 'Lo hizo', 'Registró', 'Evidencia', 'Nota'];

/**
 * PASO DE ACTIVACIÓN. Ejecútala una vez desde el editor (barra de arriba › «activarRegistro» › Ejecutar) y autoriza.
 * Crea el SECRETO si no existe (aleatorio, 64 caracteres: nadie tiene que inventarlo) y lo muestra abajo, en el
 * «Registro de ejecución», para copiarlo a Vercel como REGISTRO_SECRETO. Volver a ejecutarla muestra el mismo.
 * Para cambiarlo: Configuración del proyecto › Propiedades del script › borra SECRETO y ejecútala de nuevo
 * (y actualiza REGISTRO_SECRETO en Vercel).
 */
function activarRegistro() {
  var propiedades = PropertiesService.getScriptProperties();
  var secreto = propiedades.getProperty('SECRETO');
  var nuevo = !secreto;
  if (nuevo) {
    secreto = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    propiedades.setProperty('SECRETO', secreto);
  }
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  [
    nuevo ? 'Listo: se creó el SECRETO.' : 'El SECRETO ya existía; no cambió.',
    'Cópialo a Vercel como REGISTRO_SECRETO (Settings › Environment Variables, marcado como Sensitive):',
    secreto,
    'Hoja: ' + libro.getName() + ' · pestaña «Hitos»: ' + (libro.getSheetByName('Hitos') ? 'lista' : 'se creará con el primer registro'),
    'Siguiente: Implementar › Nueva implementación › Aplicación web (manual, sección 3.5).',
  ].forEach(function (linea) { console.log(linea); });
  return secreto;
}

/** Para revisar que la dirección funciona: abrirla en el navegador responde {"ok":true,…}. */
function doGet() {
  return salida_({ ok: true, servicio: 'Registro de hitos · RealCity' });
}

function doPost(e) {
  var p;
  try { p = JSON.parse(e.postData.contents); } catch (err) { return salida_({ ok: false, codigo: 400, error: 'Solicitud inválida.' }); }

  var secreto = PropertiesService.getScriptProperties().getProperty('SECRETO');
  if (!secreto) return salida_({ ok: false, codigo: 503, error: 'Falta la propiedad SECRETO en el Apps Script de la hoja.' });
  if (p.secreto !== secreto) return salida_({ ok: false, codigo: 401, error: 'REGISTRO_SECRETO (Vercel) no coincide con SECRETO (Apps Script).' });

  var candado = LockService.getDocumentLock();
  if (!candado.tryLock(15000)) return salida_({ ok: false, codigo: 503, error: 'La hoja está ocupada con otro registro. Intenta de nuevo.' });
  try {
    return salida_(escribir_(p));
  } catch (err) {
    return salida_({ ok: false, codigo: 500, error: 'No se pudo escribir en la hoja: ' + err.message });
  } finally {
    candado.releaseLock();
  }
}

function escribir_(p) {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = libro.getSheets().filter(function (h) { return h.getSheetId() === Number(p.gid); })[0];
  if (!hoja) return { ok: false, codigo: 404, error: 'No encontré la pestaña de seguimiento de la hoja.' };

  if (texto_(hoja.getRange(1, p.columna).getDisplayValue()) !== texto_(p.encabezado)) {
    return { ok: false, codigo: 409, error: 'La columna «' + p.encabezado + '» cambió de lugar. Actualiza el tablero y vuelve a intentar.' };
  }
  if (texto_(hoja.getRange(p.fila, p.columnaNombre).getDisplayValue()) !== texto_(p.condominio)) {
    return { ok: false, codigo: 409, error: 'Las filas de la hoja cambiaron de lugar. Actualiza el tablero y vuelve a intentar.' };
  }
  var celda = hoja.getRange(p.fila, p.columna);
  var antes = celda.getValue();
  // Se compara en puntos enteros, como se ve la celda (12.5 % se muestra 13 %). Una celda con texto también es «cambio».
  if (Math.round(numero_(antes) * 100) !== Math.round(Number(p.esperado) * 100)) {
    return { ok: false, codigo: 409, error: 'Alguien más cambió este dato mientras registrabas. Actualiza el tablero y revisa.' };
  }

  var nombre = p.hojaBitacora || 'Hitos';
  var bitacora = libro.getSheetByName(nombre);
  if (!bitacora) {
    bitacora = libro.insertSheet(nombre);
    bitacora.appendRow(ENCABEZADOS);
    bitacora.setFrozenRows(1);
  }

  // Con etiqueta (lista desplegable de la hoja) se escribe el texto; sin ella, el número con formato de porcentaje.
  if (p.etiqueta) celda.setValue(String(p.etiqueta));
  else celda.setValue(Number(p.valor)).setNumberFormat('0%');
  try {
    bitacora.appendRow(p.bitacora.slice(0, ENCABEZADOS.length).map(seguro_));
  } catch (err) {
    celda.setValue(antes);   // sin bitácora no hay registro: se deshace el porcentaje
    throw err;
  }
  SpreadsheetApp.flush();
  return { ok: true };
}

/** Texto comparable: sin espacios repetidos ni mayúsculas. */
function texto_(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().toLowerCase(); }

/** Valor de una celda de porcentaje → 0–1 (0.5, «50%», «50»; vacío = 0). */
function numero_(v) {
  if (typeof v === 'number') return v > 1 ? v / 100 : v;
  var s = String(v == null ? '' : v).replace(/\s/g, '');
  if (!s) return 0;
  var conPct = s.match(/^(\d+(?:[.,]\d+)?)%/);              // etiqueta de la lista: «40% · Contratos…»
  if (conPct) return parseFloat(conPct[1].replace(',', '.')) / 100;
  var n = parseFloat(s.replace('%', '').replace(',', '.'));
  if (isNaN(n)) return NaN;
  return /%$/.test(s) || n > 1 ? n / 100 : n;
}

/** Defensa extra: un texto que empiece con = + - @ se guarda como texto, nunca como fórmula. */
function seguro_(v) {
  var s = String(v == null ? '' : v).slice(0, 1000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function salida_(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}
