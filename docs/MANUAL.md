# Manual del Tablero de Criticidad

**RealCity México · Mantenimiento y Conservación · PMO**
Versión 7.3 · noviembre 2026 · Responsable: PM de Proyectos

Este manual es para quien usa y alimenta el tablero: Dirección y el PM. Lo técnico (código, publicación, variables) está en `README.md`. La pestaña **Guía** del tablero repite en corto las definiciones de este manual.

```
Quiero…                                         → Sección
Saber para qué sirve el tablero                 → 1
Entender de dónde salen los datos               → 2
Saber qué columnas lleva la hoja y cómo llenarla → 3
Saber cómo se calcula cada cifra                → 4
Leer la pantalla                                → 5
Operarlo cada semana                            → 6
Conectar Asana                                  → 7
Resolver un problema                            → 8
Saber quién es dueño de qué / dejar el proyecto → 9
```

---

## 1. Para qué sirve

**Pregunta central:** ¿cómo avanza el análisis de criticidad en los condominios y qué necesita decidir Dirección para destrabarlo?

```
Usuario               Uso                                   Frecuencia
Director General      Lectura rápida (pestaña Resumen)      Semanal
Gerente de Operación  Revisión de atascos y decisiones      Semanal
PM de Proyectos       Llena la hoja, revisa calidad         Diaria
```

```
Pregunta de Dirección              → Dónde se responde
¿Cuánto llevamos?                   → Banda de cifras: Avance ponderado
¿Cuánto está terminado?             → Banda de cifras: Entregables terminados
¿Dónde se atora?                    → Embudo y Cuello de botella
¿Qué va tarde?                      → Puntualidad (necesita fechas en la hoja)
¿Qué necesitas de mí?               → Requiere decisión (columna Bloqueo)
¿Cuándo terminamos a este ritmo?    → Tendencia y pronóstico (necesita Historial)
¿Puedo confiar en las cifras?       → Calidad de datos
```

---

## 2. De dónde salen los datos

```
  ASANA (opcional, sección 7)
     │  la integración oficial de Asana copia sus datos a la hoja
     ▼
  HOJA DE GOOGLE «BD-Segumiento-PM»  ◀── el PM captura aquí
     │  compartida como «Cualquier persona con el enlace: Lector»
     ▼
  TABLERO  ── la lee al instante: cada 10 minutos o al pulsar «Actualizar»
             nunca escribe en la hoja
             respaldo: si no puede leerla, usa la versión publicada en la web (unos 5 min de retraso)
```

- **La hoja es la única fuente.** Lo que no está en la hoja no existe para el tablero.
- **Sin retraso:** un cambio en la hoja se ve al pulsar «Actualizar». Si el indicador del encabezado dice «Con retraso de ~5 min», el tablero está usando la versión publicada en la web porque no pudo leer la hoja directa (sección 8).
- **Requisito:** la hoja debe estar compartida como **Cualquier persona con el enlace: Lector** (Compartir › Acceso general). Quien tenga el enlace puede ver todas sus pestañas; por eso el enlace solo vive en el servidor del tablero y nunca aparece en la página. Además, sigue publicada en la web como respaldo.
- **Si la hoja no responde:** el tablero muestra la última lectura guardada en ese navegador, con un aviso amarillo y la hora de esa lectura.

---

## 3. La hoja

### 3.1 Columnas (encabezado en la fila 1, una fila por condominio)

No importan acentos ni mayúsculas en los nombres de columna.

```
Columna            ¿Obligatoria?  Formato                Ejemplo        Para qué sirve
Condominio         Sí             Texto, sin repetir     Torre Norte    Todo
Activo PM          Recomendada    TRUE / FALSE           TRUE           Filtro «Frente activo» y estados
Criticidad         Sí             Porcentaje             100%           Criterio 1 · peso 25%
Fichas Técnicas    Sí             Porcentaje             80%            Criterio 2 · peso 10%
Comparativos       Sí             Porcentaje             0%             Criterio 3 · peso 25%
Cronograma         Sí             Porcentaje             50%            Criterio 4 · peso 10%
Presupuesto        Sí             Porcentaje             55%            Criterio 5 · peso 30%
Entregable         Sí             FÓRMULA, no se escribe 64%            Avance total del condominio
Fecha inicio       Opcional       DD/MM/AAAA             01/09/2026     Permite medir puntualidad
Fecha compromiso   Opcional       DD/MM/AAAA             30/11/2026     Vencido / atrasado / en riesgo
Responsable        Opcional       Texto                  Ing. Pérez     Detalle y decisiones
Bloqueo            Opcional       Lo que se necesita     Falta cotización de impermeabilizante
                                                                        → aparece en «Requiere decisión»
Siguiente acción   Opcional       Texto                  Visita 15/10   Detalle y decisiones
```

Las columnas opcionales se activan solas en el tablero en cuanto existen en la hoja.

### 3.2 Reglas de captura

```
✔ Escribe 0% cuando un criterio no ha iniciado (una celda vacía se marca como error)
✔ Usa formato de porcentaje ("80%")
✔ Un condominio por fila y un nombre único, sin espacios al final
✔ Criterios en orden: si uno posterior supera al anterior, el tablero lo marca para revisar
✔ Columnas nuevas, siempre al final
✘ No combines celdas ni metas filas de totales o separadores
✘ No cambies los nombres del encabezado sin avisar a quien administra el tablero
✘ No escribas a mano en «Entregable»
```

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

---

## 4. Cómo se calcula cada cifra

### 4.1 Pesos

```
Criticidad 25% · Fichas técnicas 10% · Comparativos 25% · Cronograma 10% · Presupuesto 30%
```

Son los de la fórmula «Entregable» de la hoja. El tablero los conoce para dibujar el aporte de cada criterio y para revisar la fórmula. Si alguien cambia la fórmula o escribe un valor a mano, la pestaña Calidad de datos lo señala. **Si Dirección cambia los pesos, se cambian en la hoja y en el tablero el mismo día.**

### 4.2 Cifras

```
Avance de un condominio     = su «Entregable» (si falta, el tablero hace la misma suma; vacío cuenta 0%)
Avance ponderado            = promedio del avance de los condominios a la vista
Etapa actual                = primer criterio que no está al 100% (todos al 100% = Entregado)
Cerrados de un criterio     = condominios con ese criterio al 100%
En espera en un criterio    = el criterio anterior está al 100% y este no
Cuello de botella           = criterio con más condominios en espera
Etapa sin salida            = primer criterio que no ha cerrado ninguno aunque el anterior sí
Entregables terminados      = condominios con los 5 criterios al 100%
```

El **cuello de botella** es donde se amontona el trabajo: mejorar cualquier otro paso no acelera el programa. La **etapa sin salida** es otra señal: no cierra nada, normalmente por una dependencia externa (por ejemplo, proveedores en Comparativos).

### 4.3 Puntualidad (solo con fechas)

```
Avance planeado = días transcurridos ÷ días entre inicio y compromiso
Desviación      = avance real − avance planeado
Sin compromiso pero con inicio → se supone inicio + 90 días, marcado «estándar»
```

### 4.4 Estados (cada condominio recibe uno, en este orden)

```
Con fechas                                    Sin fechas
1 Entregado    Los 5 criterios al 100%        6 Sin clasificar  «Activo PM» vacío
2 Vencido      Pasó su compromiso             7 En curso        Activo y con avance
3 Atrasado     Más de 25 puntos bajo el plan  8 Por iniciar     Activo y en 0%
4 En riesgo    Entre 10 y 25 puntos bajo      9 En espera       Inactivo con avance
5 En tiempo    Menos de 10 puntos bajo        10 Sin iniciar    Inactivo y en 0%
```

El color siempre va acompañado del nombre del estado.

### 4.5 Pronóstico

Con al menos dos fotos en «Historial», el tablero mide el ritmo de las últimas 8 semanas y estima cuándo llegaría al 100% si sigue igual. Si el avance no ha subido, lo dice y no da fecha.

### 4.6 Botón «Criterios»

Permite ver el programa por criterio: por ejemplo, solo Presupuesto, o Comparativos + Presupuesto.

```
Con una parte de los criterios, cambia:          No cambia (siempre con los 5):
Avance: solo los elegidos, con sus pesos         Estado de cada condominio
  repartidos al 100% (Comparativos 25 +           Puntualidad
  Presupuesto 30 → 45% / 55%)                    Calidad de datos
«Entregables terminados» → «Criterios cerrados»  Etapa actual
Embudo, cuello, barras, Detalle y Tendencia
```

Cuando no están los 5, el botón se pinta de azul y el veredicto empieza con «Solo …», para que nadie confunda esa vista con el avance oficial. Siempre queda al menos un criterio elegido.

### 4.7 Calidad de datos

```
Crítico   Faltan columnas de criterio
Serio     Frente activo sin fechas · criterios fuera de orden · «Entregable» no coincide con los pesos
Aviso     «Activo PM» vacío · porcentajes vacíos · condominios repetidos · compromiso estándar de 90 días ·
          «Entregable» vacío
Neutro    Nombres con espacios sobrantes
```

El número junto a la pestaña Calidad de datos cuenta los hallazgos que importan (todo menos «Neutro»).

---

## 5. Cómo leer la pantalla

```
Encabezado   Logo · «En vivo» o «Última lectura guardada» · hora de lectura · botón Actualizar
Pestañas     Resumen · Detalle · Calidad de datos · Guía
Alcance      Todos · Frente activo · Con avance
Criterios    Qué criterios entran en las cifras (4.6)
             Alcance y Criterios se recuerdan en cada navegador

RESUMEN, en orden de lectura
 1 Veredicto              Una frase con lo esencial
 2 Banda de cifras        Avance ponderado · Entregables · Cuello de botella · Puntualidad
 3 Embudo del programa    01 Diagnóstico → 02 Plan maestro → 03 Ejecución y control
 4 Requiere decisión      Fuera de plan o bloqueados · trabajo detenido · frente activo sin arrancar
 5 Avance por condominio  Barra por criterio, de mayor a menor (pasa el cursor para el desglose)
 6 Tendencia              Curva semanal y fecha estimada (con Historial)
DETALLE    Tabla de todos los condominios; se ordena con un clic en el título y tiene buscador
CALIDAD    Hallazgos en la hoja y columnas que el tablero reconoce
GUÍA       Definiciones, pesos y estados vigentes
```

---

## 6. Rutina

**Semana**

```
Lun–Jue   El PM actualiza porcentajes, fechas y Bloqueo ─▶ el tablero lo refleja en minutos
Viernes   El PM agrega la foto semanal a «Historial» (3.3)
Lunes     Revisión con Dirección: Resumen → Requiere decisión → acuerdos a la hoja (Bloqueo / Siguiente acción)
```

**Antes de presentar a Dirección**

```
☐ Calidad de datos sin hallazgos críticos ni serios
☐ Frente activo con Fecha inicio y Fecha compromiso
☐ Bloqueos escritos como petición concreta («Aprobar proveedor X»)
☐ Indicador verde «En vivo»
☐ Botón Criterios en «Todos» (salvo que se quiera mostrar un criterio a propósito)
```

---

## 7. Conexión con Asana

Asana sirve para gestionar el trabajo diario; la hoja sigue siendo la fuente del tablero. Asana tiene una **integración oficial con Google Sheets** que copia los datos de un proyecto a una pestaña de la hoja y la mantiene al día. Va en un solo sentido: de Asana a la hoja.

```
ASANA · proyecto «Análisis de criticidad»
  una tarea por condominio, con su ID (RC-001, RC-002…)
  campos: % de cada criterio, fecha inicio, fecha compromiso, bloqueo
     │ integración oficial Asana → Google Sheets
     ▼
HOJA · pestaña «Asana»            la escribe Asana; nadie la edita a mano
     │ fórmulas que buscan cada condominio por su ID
     ▼
HOJA · pestaña de seguimiento     la que lee el tablero
```

**Reglas para que nada se rompa**

```
1 Columna «ID» en la hoja y en Asana    El nombre de un condominio puede cambiar; el ID no
2 Un solo responsable por dato           Porcentajes, fechas y Bloqueo: Asana · Activo PM: el PM ·
                                         Historial: el PM los viernes
3 Columnas nuevas solo al final          Insertar en medio rompe fórmulas
4 «Entregable» con la fórmula de 3.2     Así las filas nuevas calculan solas
5 La pestaña «Asana» no se edita         Cualquier cambio manual se pierde en la siguiente sincronización
```

**Antes de activarla:** confirma que el plan de Asana de la empresa incluye la integración con Google Sheets y cada cuánto sincroniza. Mientras tanto, la captura sigue siendo manual en la hoja y el tablero funciona igual.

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
Un criterio aparece como «falta»                  Se cambió el nombre de la columna: regrésalo al de 3.1
Una sección dice «no pudo dibujarse»              Avisa a quien administra el tablero; las demás siguen funcionando
```

---

## 9. Quién es dueño de qué

```
Pieza                 Cuenta de la empresa                      Quién la cuida
Hoja de datos         Google pm.operaciones@realcity.mx         PM
Asana                 Espacio de trabajo de RealCity            PM
Código del tablero    GitHub pmOperacionesRC/pmseguimiento      Quien administra el tablero
Publicación           Vercel, proyecto pmseguimiento            Quien administra el tablero
```

**Al dejar el proyecto**

```
☐ Hoja: quitar cualquier correo personal de «Compartir»; si el enlace pudo filtrarse, hacer una copia de la
  hoja (cambia el identificador) y pedir que se actualice el tablero
☐ Asana: transferir la integración con Google Sheets a una cuenta de la empresa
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
```
