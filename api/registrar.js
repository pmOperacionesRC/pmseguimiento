// Registra un hito desde la pestaña «Registrar» del tablero y lo guarda en la hoja.
//   GET  /api/registrar  → { activo, falta: [variables], nombre? }   (con el encabezado x-clave: quién registra)
//   POST /api/registrar  { condominio, clave?, criterio, valor, anterior, fecha, evidencia?, nota? }
//
// Camino de una escritura:
//   navegador ──x-clave──▶ aquí: identifica a la persona, relee la hoja al instante y aplica las reglas del plan
//                          (logica.js › validarRegistro, las mismas que ve la pantalla)
//             ──secreto──▶ hoja/Registro.gs (Apps Script dentro de la hoja): bloquea, comprueba que nada cambió,
//                          escribe el porcentaje y agrega la fila a «Hitos». Si algo falla, no queda nada a medias.
//
// Variables de Vercel (las captura el dueño de la hoja; manual 3.5):
//   REGISTRO_URL      dirección de la aplicación web de Apps Script (https://script.google.com/macros/s/…/exec)
//   REGISTRO_SECRETO  la misma clave que la propiedad SECRETO del Apps Script
//   REGISTRO_CLAVES   una clave por persona, separadas por «;»:  Aldo (PM)=clave-larga-1; Admin Norte=clave-larga-2
import { timingSafeEqual, createHash } from 'node:crypto';
import { ETAPAS, construir, validarRegistro, pctTxt, etiquetaNivel } from '../public/assets/logica.js';
import { enlaceDe, aDescarga, descargar } from './hoja.js';

const HOJA_BITACORA = 'Hitos';
const MIN_CLAVE = 8;
const ZONA = 'America/Mexico_City';

const responder = (cuerpo, estado = 200) => Response.json(cuerpo, { status: estado, headers: { 'Cache-Control': 'no-store' } });
const hash = s => createHash('sha256').update(String(s)).digest();
const espera = ms => new Promise(r => setTimeout(r, ms));

/** «Nombre=clave; Nombre 2=clave2» → [{ nombre, clave }]. Se ignoran claves de menos de 8 caracteres. */
export function personas(texto = '') {
  return String(texto).split(/[;\n]/).map(p => p.trim()).filter(Boolean).map(p => {
    const i = p.indexOf('=');
    return i > 0 ? { nombre: p.slice(0, i).trim(), clave: p.slice(i + 1).trim() } : null;
  }).filter(p => p && p.nombre && p.clave.length >= MIN_CLAVE);
}

/** Nombre de la persona dueña de la clave, o null. Compara todas en tiempo constante. */
export function quien(clave, env = process.env) {
  if (!clave) return null;
  const h = hash(clave);
  let encontrado = null;
  for (const p of personas(env.REGISTRO_CLAVES)) if (timingSafeEqual(h, hash(p.clave)) && !encontrado) encontrado = p.nombre;
  return encontrado;
}

/** Variables que faltan para que el registro funcione (vacío = activo). */
export function faltan(env = process.env) {
  const f = [];
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(String(env.REGISTRO_URL || '').trim())) f.push('REGISTRO_URL');
  if (String(env.REGISTRO_SECRETO || '').trim().length < MIN_CLAVE) f.push('REGISTRO_SECRETO');
  if (!personas(env.REGISTRO_CLAVES).length) f.push('REGISTRO_CLAVES');
  return f;
}

/** Fecha de hoy en México (AAAA-MM-DD) y fecha y hora para la bitácora (AAAA-MM-DD HH:MM). */
export const hoyMX = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(d);
const ahoraMX = (d = new Date()) => d.toLocaleString('sv-SE', { timeZone: ZONA }).slice(0, 16);

// Texto libre → siempre texto en la hoja: sin saltos de línea y con apóstrofo inicial
// (evita que «=…» se ejecute como fórmula o que «3-4» se convierta en fecha).
const texto = (s, max = 500) => { const t = String(s ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max); return t ? "'" + t : ''; };

function fechaValida(f, hoy) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
  const [y, m, d] = f.split('-').map(Number), dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCMonth() === m - 1 && f >= '2020-01-01' && f <= hoy;
}

class Rechazo extends Error { constructor(estado, mensaje, extra = {}) { super(mensaje); this.estado = estado; this.extra = extra; } }

export async function GET(request) {
  const falta = faltan();
  const resp = { activo: !falta.length, falta };
  const clave = request.headers.get('x-clave');
  if (resp.activo && clave) {
    const nombre = quien(clave);
    if (!nombre) { await espera(400); return responder({ ...resp, error: 'Clave incorrecta.' }, 401); }
    resp.nombre = nombre;
  }
  return responder(resp);
}

export async function POST(request) {
  try {
    const falta = faltan();
    if (falta.length) throw new Rechazo(503, `El registro no está activado: falta ${falta.join(', ')} en Vercel (manual 3.5).`);
    const persona = quien(request.headers.get('x-clave'));
    if (!persona) { await espera(400); throw new Rechazo(401, 'Clave incorrecta: vuelve a escribirla.'); }

    // 1) Lo que pide el navegador
    const crudo = await request.text();
    if (crudo.length > 5000) throw new Rechazo(413, 'Solicitud demasiado grande.');
    let b; try { b = JSON.parse(crudo); } catch { throw new Rechazo(400, 'Solicitud inválida.'); }
    const i = ETAPAS.findIndex(e => e.key === b?.criterio);
    const e = ETAPAS[i];
    const condominio = String(b?.condominio ?? '').trim().replace(/\s+/g, ' ');
    const valor = Number(b?.valor), anterior = Number(b?.anterior);
    const hoy = hoyMX(), fecha = String(b?.fecha ?? '').trim();
    const evidencia = String(b?.evidencia ?? '').trim(), nota = String(b?.nota ?? '').trim();
    if (!e) throw new Rechazo(400, 'Criterio desconocido.');
    if (!condominio || condominio.length > 200) throw new Rechazo(400, 'Falta el condominio.');
    if (!Number.isFinite(valor) || !Number.isFinite(anterior)) throw new Rechazo(400, 'Porcentaje inválido.');
    if (!fechaValida(fecha, hoy)) throw new Rechazo(400, 'La fecha del hito debe ser válida, desde 2020 y no posterior a hoy.');
    if (evidencia.length > 500 || nota.length > 500) throw new Rechazo(400, 'Evidencia y nota: máximo 500 caracteres.');

    // 2) La hoja tal como está ahora (al instante; la versión publicada llega con retraso y no sirve para escribir)
    const enlace = enlaceDe('');
    const fuente = aDescarga(enlace);
    if (!fuente.alInstante) throw new Rechazo(503, 'Para registrar, CSV_URL debe ser el enlace normal de la hoja (…/edit#gid=…), no el publicado en la web.');
    const gid = Number((enlace.match(/[#?&]gid=(\d+)/) || [])[1] || 0);
    let tabla; try { tabla = await descargar(fuente); } catch (err) { throw new Rechazo(502, `No pude leer la hoja: ${err.message}.`); }
    const D = construir(tabla, new Date());
    const col = D.idx['e_' + e.key];
    if (col < 0) throw new Rechazo(409, `La hoja no tiene la columna «${e.label}».`);
    let filas = D.rows.filter(r => r.nombre === condominio);
    const id = String(b?.clave ?? '').trim();
    if (filas.length > 1 && id) filas = filas.filter(r => r.clave === id);
    if (!filas.length) throw new Rechazo(404, `No encontré «${condominio}» en la hoja. Actualiza el tablero.`);
    if (filas.length > 1) throw new Rechazo(409, `Hay más de una fila «${condominio}» en la hoja: corrígela antes de registrar (pestaña Calidad de datos).`);
    const r = filas[0];

    // 3) Reglas del plan: nadie cambió el dato y el paso es válido
    if (Math.abs(r.vals[i] - anterior) > 1e-6) {
      throw new Rechazo(409, `Mientras registrabas, ${e.label} de ${r.nombre} cambió a ${pctTxt(r.vals[i])}. Revisa y vuelve a intentar.`, { actual: r.vals[i] });
    }
    const v = validarRegistro(r.vals, i, valor);
    if (!v.ok) throw new Rechazo(422, v.motivo);
    if (v.pideEvidencia && !evidencia) throw new Rechazo(422, 'Las aprobaciones se registran con su evidencia: pega el enlace o la referencia del correo o la minuta.');
    if (v.pideNota && !nota) throw new Rechazo(422, 'Al corregir hacia atrás, escribe el motivo en la nota.');

    // 4) Escritura en la hoja (hoja/Registro.gs). Columnas de «Hitos»: ver ENCABEZADOS en ese archivo.
    const hito = (v.retroceso ? 'Corrección: ' : '') + (v.nivel ? v.nivel.hito : 'Sin iniciar');
    const encabezado = tabla.find(f => f && f.some(c => String(c ?? '').trim()))[col];
    const pedido = {
      secreto: process.env.REGISTRO_SECRETO.trim(), gid, hojaBitacora: HOJA_BITACORA,
      fila: r.fila, columna: col + 1, columnaNombre: D.idx.nombre + 1, encabezado: String(encabezado).trim(),
      condominio: r.nombre, esperado: r.vals[i], valor, etiqueta: etiquetaNivel(e, valor),
      bitacora: [ahoraMX(), texto(r.clave, 50), texto(r.nombre, 200), texto(e.label), texto(hito), pctTxt(valor), pctTxt(r.vals[i]),
        fecha, texto(v.nivel ? v.nivel.hace : ''), texto(persona, 100), texto(evidencia), texto(nota)],
    };
    let resp;
    try {
      const res = await fetch(process.env.REGISTRO_URL.trim(), {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(pedido),
        redirect: 'follow', signal: AbortSignal.timeout(25000),
      });
      resp = JSON.parse(await res.text());
    } catch (err) {
      throw new Rechazo(502, err.name === 'TimeoutError'
        ? 'La hoja tardó demasiado en responder; revisa en unos segundos si el registro quedó antes de repetirlo.'
        : 'La hoja no respondió como se esperaba: revisa REGISTRO_URL y que el Apps Script esté implementado (manual 3.5).');
    }
    if (!resp || !resp.ok) throw new Rechazo(resp?.codigo === 409 ? 409 : 502, resp?.error || 'La hoja rechazó el registro.');

    return responder({ ok: true, condominio: r.nombre, criterio: e.label, valor, hito, mensaje: `${r.nombre} · ${e.label} ${pctTxt(valor)} · ${hito}` });
  } catch (err) {
    if (err instanceof Rechazo) return responder({ error: err.message, ...err.extra }, err.estado);
    console.error('registrar', err);
    return responder({ error: 'Error inesperado al registrar.' }, 500);
  }
}
