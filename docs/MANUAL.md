# Manual del tablero de Planeación Operativa Anual

**RealCity México · Mantenimiento y Conservación · PMO**
Versión 7.7 · noviembre 2026 · Responsable: PM de Proyectos

Este manual es para quien usa y alimenta el tablero: Dirección y el PM. Lo técnico (código, publicación, variables) está en `README.md`. La pestaña **Guía** del tablero repite en corto las definiciones de este manual.

```
Quiero…                                         → Sección
Saber para qué sirve el tablero                 → 1
Entender de dónde salen los datos               → 2
Saber qué columnas lleva la hoja y cómo llenarla → 3
Registrar un hito desde el tablero              → 3.4
Registrar proyectos y su cuadro comparativo     → 3.7
Activar el registro (una vez)                   → 3.5
Saber qué significa cada porcentaje (hitos)     → 4.2
Saber cómo se calcula cada cifra                → 4
Leer la pantalla                                → 5
Operarlo cada semana                            → 6
Conectar Asana                                  → 7
Resolver un problema                            → 8
Saber quién es dueño de qué / dejar el proyecto → 9
```

---

## 1. Para qué sirve

**Objetivo:** que cada condominio tenga su Plan Operativo Anual con presupuesto aprobado antes de su fecha límite (fecha de asamblea menos 7 días), y saber cada semana cuánto falta, dónde se detiene y qué aprobación o decisión lo destraba.

**Indicador principal:** planes aprobados (presupuesto aprobado por PM y gerencias) contra el total.

```
Usuario (en orden de prioridad)       Pregunta que le responde                        Dónde
1 Director General                    ¿Cuántos planes están aprobados? ¿Qué necesitas  Veredicto, Banda de cifras,
                                      de mí?                                           Requiere decisión
2 Dirección de Operaciones            ¿Qué análisis esperan mi validación?             Requiere decisión
3 Gerencia contable y de operaciones  ¿Qué presupuestos esperan mi aprobación?         Requiere decisión
4 PM de Proyectos                     ¿Qué sigue en cada condominio? ¿El dato es       Registrar, Detalle,
                                      confiable?                                       Calidad de datos
— Administradores                     Hacen el trabajo; no capturan: el PM registra su avance
— Mesa directiva                      Externa: solo aparece como punto de espera
```

**Principio de diseño:** la primera pantalla responde al Director en 10 segundos; lo demás son capas para quien opera.

---

## 2. De dónde salen los datos

```
  PESTAÑA «REGISTRAR» (sección 3.4) ── quien cumple o documenta un hito lo registra con su clave
     │  revisa las reglas del plan y escribe: el porcentaje en la fila del condominio
     ▼                                      + una fila con fecha y evidencia en la pestaña «Hitos»
  HOJA DE GOOGLE «BD-Segumiento-PM»  ◀── a mano, solo lo que «Registrar» no cubre (3.2)
     │  compartida como «Cualquier persona con el enlace: Lector»
     ▼
  TABLERO  ── la lee al instante: cada 10 minutos, al pulsar «Actualizar» y después de cada registro
             respaldo: si no puede leerla, usa la versión publicada en la web (unos 5 min de retraso)
  ASANA (próxima fase, sección 7) ── cerrar una subtarea hará el mismo registro
```

- **La hoja es la única fuente.** Lo que no está en la hoja no existe para el tablero.
- **Sin retraso:** un cambio en la hoja se ve al pulsar «Actualizar». Si el indicador del encabezado dice «Con retraso de ~5 min», el tablero está usando la versión publicada en la web porque no pudo leer la hoja directa (sección 8).
- **Requisito:** la hoja debe estar compartida como **Cualquier persona con el enlace: Lector** (Compartir › Acceso general). Quien tenga el enlace puede ver todas sus pestañas; por eso el enlace solo vive en el servidor del tablero y nunca aparece en la página. Además, sigue publicada en la web como respaldo.
- **Si la hoja no responde:** el tablero muestra la última lectura guardada en ese navegador, con un aviso amarillo y la hora de esa lectura.

---

## 3. La hoja

### 3.1 Columnas (encabezado en la fila 1, una fila por condominio)

**La hoja se explica sola:** cada encabezado tiene una nota (pasa el cursor) con qué mide, quién lo captura y su alcance; los colores separan qué es cada columna (gris: datos del condominio · azul: avance de los criterios · gris claro en cursiva: se calcula, no escribir). **Todo avance lo registra el PM**; el paréntesis de cada opción («(Adm.)», «(Mesa)»…) dice quién hace el trabajo, no quién lo captura. La pestaña **«Guía de captura»** de la hoja reúne todo: columnas, escalas de cada criterio y reglas. Lo marcado [por confirmar] espera la definición del PM.

No importan acentos ni mayúsculas en los nombres de columna. Las opcionales se activan solas en el tablero en cuanto existen; agrégalas **al final**.

```
Columna                   ¿Obligatoria?  Formato                   Ejemplo         Para qué sirve
Condominio                Sí             Texto, sin repetir        Torre Norte     Todo
Activo PM                 Recomendada    TRUE / FALSE              TRUE            Filtro «Frente activo» y estados
Criticidad                Sí             Nivel de la lista (4.2)   75%             Criterio 1 · peso 25%
Fichas Técnicas           Sí             Porcentaje (4.2)          60%             Criterio 2 · peso 10%
Comparativos              Sí             Porcentaje (4.2)          40%             Criterio 3 · peso 25%
Cronograma                Sí             Nivel de la lista (4.2)   50%             Criterio 4 · peso 10%
Presupuesto               Sí             Nivel de la lista (4.2)   20%             Criterio 5 · peso 30%
Entregable                Sí             FÓRMULA, no se escribe    41%             Avance total del condominio
ID                        Recomendada    Texto único               RC-001          Llave para Asana e historial (no la ciudad)
Administrador             Recomendada    Texto                     Lic. Gómez      Detalle y Requiere decisión
Ciudad                    Opcional       Texto                     CDMX            Columna en Detalle (también «Plaza» o «Zona»)
Próxima asamblea          Recomendada    DD/MM/AAAA                03/12/2026      Fecha límite = próxima − 7 días (ordena)
                                                                                   («Fecha asamblea» también se acepta)
Última asamblea           Opcional       DD/MM/AAAA                20/11/2026      Detalle; avisa si es posterior a hoy
Actividades ruta crítica  Recomendada    Número entero             12              Complejidad (Baja ≤ 5 · Media ≤ 15 · Alta)
Ultimo AC                 Opcional       Fecha                     9 de abril 2026 Avisa si el análisis tiene más de 12 meses
Responsable               Opcional       Texto                     Ing. Pérez      Detalle
Bloqueo                   Opcional       Lo que se necesita        Falta cotización de impermeabilizante
                                                                                   → aparece en «Requiere decisión»
Siguiente acción          Opcional       Texto                     Visita 15/10    Detalle y decisiones
```

«Fecha inicio» y «Fecha compromiso» solo se usan si se encienden los estados de tiempo (4.5).

**Después de cada asamblea:** pasa su fecha a «Última asamblea» y escribe la siguiente en «Próxima asamblea». Si la próxima ya pasó, «Calidad de datos» lo avisa («Fechas de asamblea por actualizar»).

**Fecha asamblea escrita como texto** («20 nov», «Jueves 19 de Nov», «25/26 Noviembre»): el tablero la entiende (sin año, toma el más cercano a hoy; con varias fechas, la más temprana) y la marca en Calidad de datos para que se capture como fecha. Los comentarios («Informativa…», «Ordinaria…») van en otra columna. «*», «-» o «n/a» en Administrador o Ciudad cuentan como vacío.

### 3.2 Reglas de captura

```
✔ Los hitos se registran en la pestaña «Registrar» (3.4): pone el porcentaje correcto, la fecha y la evidencia
✔ A mano en la hoja solo: condominios nuevos, Activo PM, ID, Administrador, Fecha asamblea, Actividades,
  Bloqueo, Siguiente acción, y porcentajes intermedios de Fichas o Comparativos (son continuos)
✔ En los criterios, elige de la lista: la celda queda como «40% · Contratos, pólizas y recibos (Adm.)», así que se lee qué significa el porcentaje. El tablero toma el número del inicio. Fichas y Comparativos aceptan además un porcentaje intermedio (35%)
✔ Fichas y Comparativos: porcentaje continuo (proporción de fichas; promedio de las actividades de la ruta crítica)
✔ Escribe 0% cuando un criterio no ha iniciado (una celda vacía se marca como error)
✔ Un condominio por fila, nombre e ID únicos, sin espacios al final
✔ Las aprobaciones las registra el PM en menos de 48 horas, con la fecha de la aprobación (no la de captura)
✔ Columnas nuevas, siempre al final
✘ No combines celdas ni metas filas de totales o separadores
✘ No cambies los nombres del encabezado sin avisar a quien administra el tablero
✘ No escribas a mano en «Entregable»
✘ No edites la pestaña «Hitos» ni cambies el orden de sus columnas (3.6)
```

**Listas de la hoja.** Ya están puestas en las columnas de los criterios y salen de la misma configuración que el tablero (4.2). Si cambia una escala, se actualizan juntas la lista, la «Guía de captura» y el tablero; no las edites a mano. «Entregable» es una sola fórmula en la primera fila de datos que lee el número de cada etiqueta: no escribas en esa columna.

**Fórmula de «Entregable».** Hoy cada fila tiene su fórmula. Para que las filas nuevas calculen solas, conviene sustituirlas por una sola fórmula en la celda del encabezado (H1), después de borrar las de H2 hacia abajo:

```
={"Entregable"; ARRAYFORMULA(IF(B2:B="", , C2:C*0.25 + D2:D*0.1 + E2:E*0.25 + F2:F*0.1 + G2:G*0.3))}
```

Si Google marca error, la hoja usa coma decimal: cambia `,` por `;` y `0.25` por `0,25`.

### 3.3 Pestaña «Historial» (fotos semanales)

Sin historial no hay curva de avance ni fecha estimada de cierre. La pestaña es una copia semanal de la de seguimiento con una columna **Fecha** al inicio:

```
Fecha | Activo PM | Condominio | Criticidad | Fichas Técnicas | Comparativos | Cronograma | Presupuesto | Entregable
```

**Cada viernes (2 minutos):**

```
1 En la pestaña de seguimiento, selecciona las filas de condominios (sin el encabezado) y copia
2 En «Historial», ve a la primera fila vacía, columna B › Pegado especial › Solo valores
3 En la columna A de esas filas escribe la fecha del día (AAAA-MM-DD, ej. 2026-10-23)
```

Una foto por fecha. Para borrar una foto equivocada, borra todas las filas de esa fecha.

**Una sola vez:** estando en la pestaña «Historial», copia el enlace del navegador y pide a quien administra el tablero que la conecte. Con dos fotos aparece la curva; con ocho, el pronóstico usa su ventana completa.

### 3.4 Registrar un hito (pestaña «Registrar»)

```
1 Pestaña Registrar › escribe tu clave (una vez por equipo; «Salir» la borra de ese equipo)
2 Elige el condominio: aparecen sus cinco criterios con el hito cumplido, el siguiente, quién lo hace
  y qué evidencia lo demuestra
3 Botón «Registrar «hito»» › fecha en que se cumplió (la real, no la de hoy) › evidencia › Guardar
4 Listo: el porcentaje cambia en la hoja, se agrega una fila a «Hitos» y el tablero se actualiza solo
```

Aplica las mismas reglas de 4.2 y 4.3, antes de escribir:

```
Solo ofrece hitos de la escala                  Se acaban porcentajes como 30% en Presupuesto
Las aprobaciones ★ piden evidencia              Enlace o referencia del correo o la minuta
«Corregir» elige otro hito                      Hacia atrás pide el motivo y no deja huérfano a otro criterio
                                                (para bajar Criticidad, primero se corrige Comparativos)
Si alguien cambió el dato mientras registrabas  No escribe nada: actualiza y revisa
```

**Quién registra:** siempre el PM, sea trabajo del Administrador, una aprobación ★ o una decisión de la mesa. Por eso en `REGISTRO_CLAVES` solo hay claves del PM (y, más adelante, la de Asana). La columna «Registró» de «Hitos» lo deja escrito. Mientras el registro no esté activado (3.5), la pestaña no aparece en el menú (se abre con …/#registrar y sirve como lista de verificación) y la captura sigue en la hoja.

### 3.5 Activar el registro (una vez, unos 15 minutos)

Lo hace el dueño de la hoja (cuenta pm.operaciones@realcity.mx). Solo hay que inventar una clave: la tuya para registrar. El secreto entre la hoja y el tablero lo genera el propio Apps Script.

```
A · EN LA HOJA
 0 Primero: Compartir › Acceso general › «Cualquier persona con el enlace» › Lector.
   Con «Editor», cualquiera con el enlace podría abrir el Apps Script y ver el secreto.
   (Si alguien más captura a mano en la hoja, compártesela con su correo como Editor.)
 1 Extensiones › Apps Script. Borra el contenido de «Código.gs» y pega el del archivo hoja/Registro.gs
   del repositorio › Guardar
 2 En la barra de arriba elige la función «activarRegistro» › Ejecutar › Revisar permisos › cuenta de la
   empresa (si aparece «Google no verificó esta app»: Configuración avanzada › Ir a…; es tu propia hoja
   y solo pide permiso sobre ella). Abajo, en «Registro de ejecución», aparece el SECRETO: cópialo
 3 Implementar › Nueva implementación › ⚙ Tipo: Aplicación web
   Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario › Implementar
 4 Copia la «URL de la aplicación web» (termina en /exec). Ábrela: debe responder {"ok":true,…}

B · EN VERCEL (proyecto pmseguimiento › Settings › Environment Variables)
   (en cada variable marca Production y Preview; las dos claves, como «Sensitive»)
 5 REGISTRO_URL      la URL del paso 4
 6 REGISTRO_SECRETO  el SECRETO del paso 2 (si lo pierdes, vuelve a ejecutar activarRegistro: muestra el mismo)
 7 REGISTRO_CLAVES   una clave por persona, separadas por «;»
                     Aldo (PM)=una-clave-larga; Admin Norte=otra-clave-larga
 8 Deployments › ⋯ › Redeploy

C · COMPROBAR
 9 Pestaña Registrar: ya no dice «no está activado». Entra con tu clave, registra un hito de prueba
   y corrígelo; revisa la hoja y la pestaña «Hitos»
```

- **Claves:** de 12 caracteres o más (las de menos de 8 se ignoran). El nombre antes de «=» es el que queda en «Registró». Para quitarle el acceso a alguien, borra su parte y vuelve a publicar (paso 8). Una clave olvidada no se recupera: se da otra.
- **Si «Cualquier usuario» no aparece en el paso 3,** la administración de Google Workspace de la empresa lo restringe: pide que lo permitan para esta hoja. Sin esa opción el tablero no puede llamar al registro.
- **Si cambia el archivo hoja/Registro.gs:** pégalo de nuevo y publica una versión: Implementar › Gestionar implementaciones › ✏ › Versión: Nueva versión › Implementar. La URL no cambia.
- **Opcional, como recordatorio:** Datos › Proteger hojas y rangos › columnas de los criterios › «Mostrar una advertencia». Quien edite a mano verá un aviso; el registro no se ve afectado.

### 3.6 Pestaña «Hitos» (bitácora)

```
Registrado | ID | Condominio | Criterio | Hito | Porcentaje | Anterior | Fecha del hito | Lo hizo | Registró | Evidencia | Nota
```

Una fila por cada hito registrado, también las correcciones («Corrección: …»). Es la historia con fechas reales: de ahí saldrán los tiempos por complejidad que permiten encender los estados de tiempo (4.5), y es el mismo formato que usará Asana (7). La escribe solo «Registrar»: no la edites ni reordenes sus columnas. Para enmendar un registro, registra la corrección. Si la pestaña se borra, se crea de nuevo en el siguiente registro (sin la historia anterior).

### 3.7 Pestaña «Proyectos»: un proyecto = un cuadro comparativo

Cada correctivo mayor o mejora que sale del análisis de criticidad es **una fila**, y cada fila es **su cuadro comparativo**. Así el número de cuadros siempre coincide con el número de proyectos.

```
Condominio ▼    Proyecto                     Tipo ▼            Cuadro comparativo ▼                  Decisión de la mesa ▼
Parque Alvea    Impermeabilización azotea    Correctivo mayor  100% · Decisión de la mesa ★ (Mesa)   Agregar al presupuesto
Parque Alvea    Cambio de bombas             Correctivo mayor  60% · Matriz llena (Adm.)             —
```

**Lo que calcula sola «Hoja 1»** (no se escribe):
- **Comparativos** = promedio de la columna «Cuadro comparativo» de sus proyectos, con el texto «· N de M con decisión de la mesa». Sin proyectos registrados = 0%.
- **Actividades Ruta Crítica** = número de proyectos del condominio. De ahí sale la complejidad.

**Reglas:**
- Se captura en «Proyectos», nunca en la columna «Comparativos» de «Hoja 1». La pestaña «Registrar» del tablero tampoco la toca.
- Un proyecto no se borra: si se descarta, se deja con su decisión «Descartado». Queda como historia del condominio.
- La «Decisión de la mesa» va solo cuando el cuadro está al 100%.

---

## 4. Cómo se calcula cada cifra

### 4.1 Pesos

```
Criticidad 25% · Fichas técnicas 10% · Comparativos 25% · Cronograma 10% · Presupuesto 30%
```

Son los de la fórmula «Entregable» de la hoja. Si alguien cambia la fórmula o escribe un valor a mano, la pestaña Calidad de datos lo señala. **Si Dirección cambia los pesos, se cambian en la hoja y en el tablero el mismo día.**

### 4.2 Qué significa cada porcentaje (hitos)

Cada porcentaje corresponde a un hito con su evidencia. ★ = puerta de aprobación: la decide otra persona y la **documenta el PM**. Estos mismos hitos serán las subtareas de Asana (sección 7). La pestaña Guía muestra estas tablas tal como están configuradas.

**Criticidad** · lo lleva PM · peso 25%

```
%     Hito                            Lo hace                              Registra       Evidencia
25%   Diagnóstico disponible          PM                                   PM             Análisis vigente revisado o reporte del recorrido en sitio
50%   Vulnerabilidades jerarquizadas  PM                                   PM             Lista jerarquizada: mantenimiento menor preventivo / mayor correctivo
75%   Ruta crítica                    PM                                   PM             Diagrama de red con la ruta crítica
100%  Validado y enviado ★            Dirección de Operaciones             PM             Correo o minuta de validación y envío al administrador
```

**Fichas técnicas** · lo lleva Administrador · peso 10% · en paralelo · porcentaje continuo

```
%     Hito                            Lo hace                              Registra       Evidencia
25%   Inventario de equipos           Administrador                        Administrador  Lista de equipos del condominio (sale del recorrido)
50%   Mitad de las fichas             Administrador                        Administrador  Fichas archivadas en la carpeta del condominio
75%   Tres cuartas partes             Administrador                        Administrador  Fichas archivadas en la carpeta del condominio
100%  Todas las fichas                Administrador                        Administrador  Una ficha por equipo del inventario
```

**Comparativos** · lo lleva Administrador · peso 25% · en paralelo · porcentaje continuo · uno por cada correctivo y mejora (sale de la etapa 5 del Presupuesto)

```
%     Hito                            Lo hace                              Registra       Evidencia
20%   Cotizaciones solicitadas        Administrador                        Administrador  Solicitudes enviadas a proveedores
40%   Tres cotizaciones recibidas     Administrador                        Administrador  Mínimo tres cotizaciones por actividad
60%   Matriz llena                    Administrador                        Administrador  Cuadro comparativo con precios y alcances
80%   Evaluación del PM               PM                                   PM             Evaluación y recomendación del PM en la matriz
100%  Decisión de la mesa directiva ★ Mesa directiva                       PM             Acta o minuta: ejecutar ya o agregar al presupuesto
```

**Cronograma** · lo lleva Administrador · peso 10% · en paralelo

```
%     Hito                            Lo hace                              Registra       Evidencia
25%   Vencimientos de contratos y pólizasAdministrador                        Administrador  Fechas de firma, renovación y vencimiento
50%   Preventivos por equipo          Administrador                        Administrador  Frecuencia de mantenimiento por equipo
75%   Fechas clave del condominio     Administrador                        Administrador  Asambleas, pagos, trámites y correctivos programados
100%  Revisado por el PM              PM                                   PM             Cronograma en la plantilla estándar con visto bueno
```

**Presupuesto** · lo lleva Administrador · peso 30% · ruta principal

```
%     Hito                                   Lo hace                              Registra       Evidencia
20%   Método explicado y carpeta compartida  PM                                   PM             Sesión con el administrador y acceso a la carpeta compartida
40%   Contratos, pólizas y recibos           Administrador                        Administrador  Contratos, pólizas y recibos de compra en la carpeta compartida
60%   Gastos fijos y variables               Administrador                        Administrador  Gastos fijos y variables capturados en la plantilla
80%   Mantenimiento preventivo documentado   Administrador                        Administrador  Partidas de preventivo con su contrato o cotización
100%  Correctivos y mejoras · aprobado ★     Gerencias contable y de operaciones  PM             Correctivos y mejoras identificados y correo de aprobación de ambas gerencias
```

La etapa 5 incluye identificar los correctivos y proyectos de mejora (de ahí sale un cuadro comparativo para cada uno) y solo cuenta como terminada cuando las gerencias aprueban el presupuesto.

Fichas: el porcentaje es la proporción de fichas reunidas sobre el inventario. Comparativos: es el promedio de las actividades de la ruta crítica (cada una pasa por los cinco hitos). Por eso esos dos criterios aceptan cualquier porcentaje.

### 4.3 Flujo

```
           ┌──── PM ────┐                 ┌──────────────────── Administrador ─────────────────────┐
Recorrido ─▶ CRITICIDAD ─▶ ★ Dir. Ops ─▶ PRESUPUESTO: 1 método y carpeta ─▶ 2 contratos, pólizas, recibos ─▶
                                         3 gastos fijos y variables ─▶ 4 preventivo ─▶ 5 correctivos y mejoras ─▶ ★ Gerencias
                                                                                          │
                                                       COMPARATIVOS (uno por correctivo o mejora) ─▶ ★ Mesa directiva
   en paralelo: FICHAS TÉCNICAS · CRONOGRAMA
```

**Sin requisitos entre criterios:** cada criterio avanza libre y el tablero no bloquea ni marca «avance sin requisito». La ruta principal (Criticidad → Presupuesto) solo decide qué se muestra como siguiente paso. Las puertas ★ pendientes aparecen en «Requiere decisión» aunque no sean el siguiente paso (por ejemplo, la decisión de la mesa directiva mientras avanza el presupuesto).

### 4.4 Cifras

```
Planes aprobados          = condominios con los 5 criterios al 100% (indicador principal)
Avance de un condominio   = su «Entregable» (si falta, el tablero hace la misma suma; vacío cuenta 0%)
Avance ponderado          = promedio del avance de los condominios a la vista
Siguiente paso            = siguiente hito del primer criterio que ya puede avanzar, con preferencia por la
                            ruta principal (Criticidad → Presupuesto); dice quién lo hace
En manos de               = condominios con trabajo abierto (frente activo o con avance), por quién tiene su
                            siguiente paso
Esperando aprobación      = condominios con una puerta ★ como siguiente hito de cualquier criterio
Cuello de botella         = criterio con más condominios iniciados y sin cerrar (ahí se acumula el trabajo)
Fecha límite              = fecha de asamblea − 7 días. Solo ordena las listas
Complejidad               = por actividades de la ruta crítica: ≤ 5 Baja · 6–15 Media · > 15 Alta (provisional)
```

### 4.5 Estados (cada condominio recibe uno)

```
Plan aprobado         Los 5 criterios al 100%
Esperando aprobación  Su siguiente hito es una puerta ★ (Dirección de Operaciones, mesa directiva o gerencias)
En espera             Fuera del frente activo, con trabajo iniciado
En curso              Frente activo con avance
Por iniciar           Frente activo en 0%
Sin iniciar           Fuera del frente activo y sin avance
Sin clasificar        «Activo PM» vacío
```

**Estados de tiempo apagados** (Vencido, Atrasado, En riesgo, En tiempo y la cifra de Puntualidad). Hay asambleas a menos de 3 semanas: un semáforo mediría el calendario, no el desempeño. Se encienden cuando exista una **duración estándar por complejidad** (mediana real de Baja, Media y Alta, con las fechas de los hitos). En el siguiente ciclo, el arranque de cada condominio se planea hacia atrás: inicio requerido = asamblea − 7 días − duración estándar.

### 4.6 Botón «Criterios»

Permite ver el programa por criterio o por responsable (atajos «PM» y «Administrador»).

```
Con una parte de los criterios, cambia:          No cambia (siempre con los 5):
Avance: solo los elegidos, con sus pesos         Estado de cada condominio
  repartidos al 100% (Comparativos 25 +           Siguiente paso
  Presupuesto 30 → 45% / 55%)                    Calidad de datos
«Planes aprobados» → «Criterios cerrados»
Flujo, cuello, barras, Detalle y Tendencia
```

Cuando no están los 5, el botón se pinta de azul y el veredicto empieza con «Solo …». Siempre queda al menos un criterio elegido.

### 4.7 Calidad de datos

```
Crítico   Faltan columnas de criterio
Serio     «Entregable» no coincide con los pesos
Aviso     Porcentaje fuera de la escala · análisis de más de 12 meses · «Activo PM» vacío · porcentajes vacíos ·
          condominios o ID repetidos · «Entregable» vacío · fecha de asamblea escrita como texto ·
          fechas de asamblea por actualizar (próxima que ya pasó, última posterior a hoy o a la próxima)
Neutro    Nombres con espacios sobrantes
```

La diferencia de medio punto entre «Entregable» y los pesos no se marca: la hoja redondea (12.5% se ve como 13%). El número junto a la pestaña Calidad de datos cuenta los hallazgos que importan (todo menos «Neutro»).

### 4.8 Pronóstico

Con al menos dos fotos en «Historial», el tablero mide el ritmo de las últimas 8 semanas y estima cuándo llegaría al 100% si sigue igual. Si el avance no ha subido, lo dice y no da fecha.

---

## 5. Cómo leer la pantalla

```
Encabezado   Logo · «En vivo» o «Con retraso de ~5 min» o «Última lectura guardada» · hora · Actualizar
Pestañas     Resumen · Detalle · Registrar · Calidad de datos · Guía
Alcance      Todos · Frente activo · Con avance
Criterios    Qué criterios entran en las cifras (4.6); Alcance y Criterios se recuerdan en cada navegador

RESUMEN, en orden de lectura
 1 Veredicto              Planes aprobados, aprobaciones pendientes, atasco y fecha límite más próxima
 2 Banda de cifras        Planes aprobados · Avance ponderado · Cuello de botella · En manos de
 3 Flujo del plan anual   01 Diagnóstico → 02 Plan maestro → 03 Ejecución y control; quién lleva cada criterio
 4 Requiere decisión      Por aprobador (Dirección de Operaciones, mesa directiva, gerencias) → bloqueos →
                          trabajo detenido → frente sin arrancar; dentro de cada grupo, fecha límite más próxima
 5 Avance por condominio  Barra por criterio (pasa el cursor: hito de cada criterio y siguiente paso)
 6 Tendencia              Curva semanal y fecha estimada (con Historial)
DETALLE    Tabla con siguiente paso, quién lo hace, criterios, fecha límite, complejidad y administrador;
           filtro por complejidad; orden inicial por fecha límite
REGISTRAR  Un condominio a la vez: hito cumplido y siguiente por criterio; registra o corrige (3.4).
           Muestra todos los condominios y los cinco criterios, sin importar Alcance ni Criterios
CALIDAD    Hallazgos en la hoja y columnas que el tablero reconoce
GUÍA       Escalas de cada criterio, flujo, definiciones y estados vigentes
```

---

## 6. Rutina

**Semana**

```
Al momento  Quien cumple un hito lo registra en «Registrar»; el PM registra las aprobaciones en menos de
            48 horas, con la fecha de la aprobación
Lun–Jue     El PM revisa «Hitos» (lo registrado por otros) y actualiza Bloqueo y fechas de asamblea
Viernes   Antes de la foto: revisar que no quede ninguna aprobación sin documentar
          El PM agrega la foto semanal a «Historial» (3.3)
Lunes     Revisión con Dirección: Veredicto → Requiere decisión (por aprobador) → acuerdos a la hoja
          (Bloqueo / Siguiente acción)
```

**Antes de presentar a Dirección**

```
☐ Calidad de datos sin hallazgos críticos ni serios
☐ Aprobaciones de la semana documentadas
☐ Bloqueos escritos como petición concreta («Aprobar proveedor X»)
☐ Indicador verde «En vivo»
☐ Botón Criterios en «Todos» (salvo que se quiera mostrar un criterio a propósito)
```

---

## 7. Conexión con Asana (próxima fase)

Asana servirá para asignar y dar seguimiento a cada hito. La pestaña «Hitos» ya existe y la escribe «Registrar»; Asana tiene que producir **las mismas filas**, para que el historial no se parta en dos.

```
ASANA · proyecto «Plan Operativo Anual <año>»
  una tarea por condominio, con su ID (RC-001…)
  subtareas = los hitos de 4.2, con el mismo nombre y orden
    · las puertas ★ se asignan al PM y se cierran con la evidencia adjunta y la fecha de la aprobación
    · Comparativos: una subtarea por actividad de la ruta crítica, cada una con sus cinco hitos
     │ al cerrar una subtarea, una regla de Asana llama al registro del tablero
     │ (con su propia clave «Asana» en REGISTRO_CLAVES)
     ▼
REGISTRO DEL TABLERO              mismas reglas que la pestaña «Registrar»: escala, requisitos, evidencia
     ▼
HOJA · porcentaje + pestaña «Hitos»
```

**Por qué así y no con la integración oficial Asana → Google Sheets:** esa integración copia Asana a una pestaña propia con sus columnas, sin revisar reglas, y dejaría dos bitácoras. Llamar al registro mantiene una sola. Requiere desarrollo (recibir el aviso de Asana y traducirlo) y un plan de Asana con reglas o webhooks: confírmalo antes de empezar.

**Reglas para que nada se rompa**

```
1 Columna «ID» en la hoja y en Asana    El nombre de un condominio puede cambiar; el ID no
2 Un solo responsable por dato           Trabajo: quien lo hace · Aprobaciones: el PM · Historial: el PM
3 Columnas nuevas solo al final          Insertar en medio rompe fórmulas
4 «Entregable» con la fórmula de 3.2     Así las filas nuevas calculan solas
5 La pestaña «Hitos» no se edita         Es la historia; las enmiendas se registran como corrección
```

---

## 8. Problemas frecuentes

```
Lo que ves                                        Qué hacer
Indicador «Con retraso de ~5 min» y aviso          La hoja dejó de estar compartida: Compartir › Acceso general ›
«no está compartida como Cualquier persona…»      «Cualquier persona con el enlace» › Lector
Aviso «la hoja no está publicada en la web»       Además falla el respaldo: Archivo › Compartir › Publicar en la web
Aviso amarillo «última lectura guardada»          La hoja no respondió; pulsa Actualizar en unos minutos
La cifra no cambió tras editar la hoja            Revisa el indicador: con «En vivo» basta pulsar Actualizar;
                                                  con «Con retraso» espera unos 5 minutos
Tendencia pide crear «Historial»                  Sección 3.3
Calidad: «Entregable no coincide con los pesos»   Alguien cambió la fórmula o escribió a mano: restaura la fórmula
Calidad: «Porcentaje fuera de la escala»          Elige el nivel de la lista (4.2)
«Esperando aprobación» de algo ya aprobado        Falta documentarlo: registra el hito con la fecha de la aprobación
Un criterio aparece como «falta»                  Se cambió el nombre de la columna: regrésalo al de 3.1
Una sección dice «no pudo dibujarse»              Avisa a quien administra el tablero; las demás siguen funcionando
Registrar: «no está activado»                     Faltan variables en Vercel: sección 3.5
Registrar: «Clave incorrecta»                     Revisa la clave; si se cambió REGISTRO_CLAVES, pide la nueva
Registrar: «cambió mientras registrabas»          Otra persona o una edición a mano cambió el dato: revisa y repite
Registrar: «la columna cambió de lugar»           Alguien movió columnas o filas: pulsa Actualizar y repite
Registrar: «REGISTRO_SECRETO no coincide»         SECRETO (Apps Script) y REGISTRO_SECRETO (Vercel) deben ser iguales
Registrar: «La hoja no respondió como se          Revisa REGISTRO_URL (termina en /exec) y que la implementación
esperaba»                                         siga activa con acceso «Cualquier usuario» (3.5)
```

---

## 9. Quién es dueño de qué

```
Pieza                   Cuenta de la empresa                      Quién la cuida
Hoja de datos           Google pm.operaciones@realcity.mx         PM
Registro (Apps Script)  Dentro de la hoja, misma cuenta           PM
Claves de registro      Vercel › REGISTRO_CLAVES                  PM
Asana                   Espacio de trabajo de RealCity            PM
Código del tablero      GitHub pmOperacionesRC/pmseguimiento      Quien administra el tablero
Publicación             Vercel, proyecto pmseguimiento            Quien administra el tablero
```

**Al dejar el proyecto**

```
☐ Hoja: quitar cualquier correo personal de «Compartir»; si el enlace pudo filtrarse, hacer una copia de la
  hoja (cambia el identificador) y pedir que se actualice el tablero
☐ Registro: cambiar el SECRETO (borrar la propiedad y ejecutar activarRegistro) y REGISTRO_SECRETO, y quitar o cambiar las claves personales
  de REGISTRO_CLAVES
☐ Asana: transferir reglas e integraciones a una cuenta de la empresa
☐ Claude: desconectar los conectores de Google, Vercel y GitHub de las cuentas de la empresa
☐ Navegador integrado de Claude: cerrar la sesión de Vercel de la empresa
☐ GitHub: retirar accesos personales y apps de terceros del repositorio
☐ Vercel: cambiar la contraseña del tablero (si se usa) y volver a publicar la hoja si el enlace pudo compartirse
☐ Entregar este manual y las credenciales de la empresa a quien quede a cargo
```

---

## 10. Identidad visual

Tomada de realcity.com.mx: tipografía Poppins, azul `#1E80FF`, azul marino `#245092` y `#0C1E47`, fondo `#F4F7FB`. Los cinco criterios usan tonos de la misma familia de azules. Rojo, naranja, amarillo y verde se reservan para estados y siempre van con su nombre. El tablero cambia solo a modo oscuro si el equipo lo tiene activado.

---

## 11. Versiones

```
v1    Tablero inicial (un solo archivo), KPI = promedio de «Entregable»
v2–v4 Avance ponderado, embudo, cuello de botella, calidad de datos, identidad RealCity
v5    Criterio «Presupuesto» y pesos 25/10/25/10/30 tomados de la hoja
v6    Pantalla dividida en secciones independientes
v7    Lectura de la hoja publicada en la web (arquitectura acordada GitHub → Vercel + Google Sheets)
v7.1  Botón «Criterios»
v7.2  Código simplificado, manual sin términos de programación, integración solo con Asana
v7.3  Lectura al instante de la hoja (botón «Actualizar» sin retraso); la versión publicada queda de respaldo
v7.4  Planeación Operativa Anual: hitos por criterio con quién lo hace, quién lo registra y evidencia; dependencias
      reales (Fichas en paralelo); siguiente paso; «En manos de»; puertas de aprobación en «Requiere decisión»;
      fecha límite y complejidad; estados de tiempo apagados; nuevas reglas de calidad
v7.5  Pestaña «Registrar»: captura de hitos desde el tablero con las reglas del plan, clave por persona,
      bitácora «Hitos» con fecha y evidencia; calidad revisa también los requisitos al 100%
v7.7  Pestaña «Proyectos» (un proyecto = un cuadro comparativo): Comparativos y Actividades se calculan solos;
      captura clara: listas con etiqueta («40% · …»), notas y colores en encabezados, pestaña «Guía de captura»;
      próxima y última asamblea; Presupuesto en 5 etapas (la 5 incluye la aprobación de gerencias); sin
      requisitos entre criterios; ruta principal Criticidad → Presupuesto; toda puerta ★ pendiente en
      «Requiere decisión»
v7.6  Entrega: fechas de asamblea escritas como texto, columna «Ciudad», «Registrar» oculta hasta activarse,
      textos para Dirección
```
