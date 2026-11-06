# Planeación Operativa Anual · RealCity México

Tablero de la **Planeación Operativa Anual** de los condominios (análisis de criticidad → presupuesto aprobado). Para usarlo y alimentarlo: [`docs/MANUAL.md`](docs/MANUAL.md) (sin términos técnicos). Este README es para quien mantenga el código.

## Cómo está armado

```
Asana ──integración oficial──▶ Google Sheets ──descarga directa──▶ /api/hoja (Vercel) ◀── navegador
                                      └── versión publicada (respaldo) ──┘
                                                                      ▲
                                        GitHub pmOperacionesRC/pmseguimiento (cada push publica)
```

El tablero solo lee la hoja. `api/hoja.js` la descarga en el servidor (el enlace no aparece en la página) y la devuelve como filas. La CDN guarda la respuesta 60 s; el botón «Actualizar» la salta.

```
Enlace en la variable                         Cómo se lee                  Retraso   Requisito
…/spreadsheets/d/<ID>/edit#gid=<pestaña>      …/export?format=csv&gid=…    ninguno   Compartir: «Cualquier persona con el enlace: Lector»
…/spreadsheets/d/e/…/pub?…output=csv          tal cual                     ~5 min    Archivo › Compartir › Publicar en la web
```

Si la lectura directa de la pestaña de seguimiento falla, se usa la versión publicada escrita en `api/hoja.js` y la respuesta trae `alInstante: false` y `aviso`; la página lo muestra («Con retraso de ~5 min»).

```
api/hoja.js                  Lee la hoja (al instante o publicada; enlace por pestaña en variables de Vercel)
middleware.js                Usuario y contraseña opcionales (DASH_USER / DASH_PASS)
public/index.html            Armazón de la página
public/assets/
  config.js                  Criterios con sus hitos, pesos, dependencias, fases, interruptores  ← lo que se edita
  logica.js                  Cálculos: avance, siguiente paso, espera y cuello, estados, aprobaciones, calidad
  app.js                     Núcleo: lee, aplica criterios → alcance → cifras, y dibuja las secciones
  nucleo/ui.js · datos.js · criterios.js
  secciones/                 Un bloque de pantalla por archivo + index.js (orden) + _plantilla.js
  tablero.css                Identidad RealCity (colores en :root, modo oscuro automático)
test/                        39 pruebas con datos inventados (sin conexión a Google)
```

## Variables de Vercel

```
CSV_URL             Enlace de la pestaña de seguimiento. Sin ella se usa el escrito en api/hoja.js (al instante, gid=0)
CSV_HISTORIAL_URL   Enlace de «Historial» (activa la tendencia): el del navegador estando en esa pestaña
CSV_<NOMBRE>_URL    Cualquier otra pestaña, leída con /api/hoja?nombre=<nombre>
DASH_USER, DASH_PASS  Opcional: pide usuario y contraseña en todo el sitio
```

Para leer al instante basta el enlace del navegador estando en la pestaña (lleva su `gid`). Después de capturar o cambiar una variable: Deployments › Redeploy.

**Acceso de Dirección:** con la protección actual del proyecto («todo salvo dominios propios»), hasta `pmseguimiento.vercel.app` pide sesión de Vercel. Para que Dirección entre sin cuenta: Settings › Deployment Protection › protección estándar (solo vistas previas) y, si se quiere contraseña, `DASH_USER` / `DASH_PASS`.

**Seguridad:** compartir «con el enlace» deja ver **toda la hoja** (todas sus pestañas) a quien tenga su identificador; publicar en la web expone solo la pestaña publicada. El identificador vive en el servidor y en este repositorio, que es **privado**: si el repositorio se vuelve público o el enlace se filtra, haz una copia de la hoja (identificador nuevo), cambia `CSV_URL` y quita el acceso por enlace a la hoja anterior. No pongas en la hoja datos sensibles (montos, contactos) mientras se lea así.

## Dónde cambiar qué

| Quiero…                                   | Archivo |
| ----------------------------------------- | ------- |
| Cambiar criterios, pesos, hitos, fases    | `public/assets/config.js` (y el manual, 4.2) |
| Encender los estados de tiempo            | `config.js › estadosDeTiempo: true` (manual, 4.5) |
| Cambiar una regla de cálculo              | `public/assets/logica.js` + `test/logica.test.js` |
| Colores y tipografía                      | `public/assets/tablero.css` |
| Agregar o quitar un bloque de pantalla    | `public/assets/secciones/` (ver abajo) |
| Leer otra pestaña de la hoja              | Variable `CSV_<NOMBRE>_URL` con su enlace + `hojas: ['<nombre>']` en la sección |

## Modelo de criterios (`config.js › etapas`)

```
key, label, alias, peso   identidad, nombres de columna aceptados y peso de la fórmula «Entregable»
responsable               quién lleva el criterio (atajos del botón «Criterios»)
depende: ['clave']        requisitos al 100% para poder terminarlo → espera, cuello y siguiente paso
paralelo: true            no compite con la ruta principal al elegir el siguiente paso
continuo: true            el % es promedio o proporción: no se revisa contra la escala
niveles[]                 hitos: { valor, hito, hace, registra, evidencia, aprobacion?, requiere? }
                          aprobacion: true → puerta en «Requiere decisión» (la registra el PM)
                          requiere: { clave: mínimo } → regla «Avance sin su requisito»
```

`ACTORES` (en `config.js`) nombra a quien hace o decide. Los niveles son también el contrato con Asana: cada nivel será una subtarea con el mismo nombre, y la prueba «cada nivel de la configuración está completo y en orden» impide dejar uno a medias.

Otros ajustes: `diasAntesDeAsamblea` (fecha límite), `complejidad` (umbrales Baja/Media), `vigenciaAnalisisMeses`, `estadosDeTiempo` (apagado), `plazoEstandarDias` y `umbrales` (solo con estados de tiempo).

Cada fila interpretada (`construir`) trae, además de los porcentajes: `paso` (`etapa`, `nivel.hito`, `hace`, `aprobacion`, `paralelos`), `estado`, `diasLimite`, `complejidad`, `analisisVencido`, `clave` (ID), `administrador`. `analizar` agrega `enManos` y `aprobaciones` (mapas actor → filas, ordenadas por fecha límite).

## Agregar una sección

```
1 Copia secciones/_plantilla.js con un nombre nuevo
2 Ajusta id, pestaña, ancho y título; escribe render(el, ctx)
3 Impórtala en secciones/index.js y colócala en la lista (el orden de la lista es el de la pantalla)
4 ¿Necesita otra pestaña de la hoja?  hojas: ['nombre']  → llega en ctx.hojas.nombre
5 npm test  (la prueba de secciones revisa que se registre y dibuje sin errores)
```

`ctx` trae: `CONFIG, D` (hoja interpretada), `todas`, `filas` (del alcance), `A` (cifras; `A.sel` = criterios elegidos, `A.parcial`, `A.enManos`, `A.aprobaciones`), `alcance, hojas, errores, secciones, pestanas`. Una sección que dibuje criterios debe recorrer `A.funnel` o `A.sel`, no `CONFIG.etapas`. Si una sección falla, las demás siguen.

## Desarrollo

```bash
npm install
npx vercel dev   # http://localhost:3000 (sin variables usa el enlace escrito en api/hoja.js)
npm test         # 39 pruebas
```

Todo cambio de reglas se refleja en `docs/MANUAL.md` en el mismo commit.
