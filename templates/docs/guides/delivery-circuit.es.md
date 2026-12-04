# Circuito de entrega — de la intención al cierre

El estándar de entrega spec-driven (guiado por especificaciones). Define qué artefacto se crea en cada paso, quién lo escribe (humano + rol de agente) y cómo se encadenan. Todo agente que participe en cualquier paso debe conocer este documento.

**Principio rector:** una fuente de verdad por artefacto, siempre en el repo. Los agentes consumen las especificaciones leyendo los archivos directamente — una especificación nunca se re-pega en un prompt. Se escribe una vez y se consume N veces (implementación, QA, validación, auditoría). Un tracker externo, si se usa, guarda solo estado + responsable + un link.

## El circuito

![Circuito de entrega: intención, análisis, implementación, validación y cierre](./assets/delivery-circuit.es.jpg)

### 0. Compuerta del sponsor (cuando aplica)

Las iniciativas que necesitan la aprobación de un **decisor no técnico** —proyectos nuevos, nuevas ideas de producto, requirements con costo significativo— empiezan como un brief ejecutivo en `briefs/` (escrito por `PROD`, decidido por el sponsor declarado en el mapa de propiedad). No empieza trabajo de backlog mientras el brief no esté aprobado. Las funcionalidades pequeñas dentro de un alcance ya aprobado se saltan esta compuerta. Convenciones: [`../briefs/README.md`](../briefs/README.md).

### 1. Intención

El dueño de producto (rol `PROD`) decide qué se construye. Reglas de negocio estables → `product/` (o el documento de visión del proyecto). Trabajo técnico que no necesita análisis funcional → un requirement en `requirements/<plan>/`, escrito por el rol arquitecto correspondiente. Todo lo demás → abre la carpeta de la funcionalidad en `stories/<feature>/` con un README de contexto de una línea.

### 2. Análisis

El analista funcional (humano, asistido por `FA`) descompone la intención en stories según la plantilla en [`../stories/README.md`](../stories/README.md). Cada story que llega a Ready lleva al menos un **escenario de prueba** — un recorrido concreto y con datos reales (nombre legible, pasos low-level, resultado esperado) que `QA` formaliza después en un caso e2e automatizado; el analista confirma con el autor que los datos que referencia cada escenario ya existen en la base de datos. Las stories entran al repo **vía PR** aprobado por el dueño de producto — esa aprobación las pone Ready (listas). Los analistas no tocan código: su superficie de escritura es solo `docs/stories/`; revisan desde la UI web del host de Git, sin git local.

Si surge una decisión técnica durante el análisis, el analista NO la resuelve: se registra como pregunta abierta y se enruta al rol técnico dueño.

### 3. Implementación

Un dev toma una story o requirement Ready:

- **Branch:** `story/<feature>-NNN-slug` o `req/<plan>-NNN-slug`.
- Anota el branch en el encabezado del work item; estado → In progress (commits en ese mismo branch).
- **Compuerta de estimación (planning):** la story se redacta sin estimación — las horas no son entregable del analista; la estimación gruesa de proyecto vive en el brief. Cuando el work item se toma para implementar, **quien ejecuta agrega** la tabla `## Estimation` antes de codificar: cada hito estimado a ritmo de persona (`Est. hours`) y en tiempo de agentes (`Est. AI hours`), la revisión humana como hito propio, cerrada por una fila **Total**. Durante la ejecución se registra el inicio/fin real por hito **en tiempo real**: `Started` se anota al arrancar el hito y `Finished` inmediatamente al cerrarlo — antes de arrancar el siguiente; los timestamps llevan offset de zona horaria y el guard rechaza valores reconstruidos. Si una sesión se corta a mitad de un hito, `Finished` es la hora real del cierre al retomar y el corte se deja anotado en Notes. Ningún work item avanza con una tabla de estimación vacía.
- **Compuerta de verificación (planning, mismo momento):** junto a la estimación, la misma persona agrega la tabla `## Verification` — una fila por comportamiento: nivel, arnés, artefacto, estado. Lleva el *método*; la story sigue siendo dueña del escenario. Escribir los tests es trabajo, así que es un hito de la tabla de arriba y no un descubrimiento en la revisión. El arnés sale de `crew.json` `testing`, nunca de esta guía; si el proyecto no declara ninguno, la fila lo dice y el motivo queda escrito. Reglas completas: [`../AGENTS.md`](../AGENTS.md#verification-discipline) · qué verifica este proyecto: [`testing.es.md`](testing.es.md).
- **Modo factory** (cuando `crew.json` declara `factory`): la story conserva la especificación y los criterios; la actividad (estimación, estado, tiempo) vive en factory, enlazada con una línea `**Factory activity:** <uuid>` en la cabecera del work item o con el bloque que escribe debajo la sincronización de historias de factory. La story sube a factory al pasar a Ready (en el módulo de su carpeta, salvo que su línea `**Module:**` nombre otro), cada cambio de `Status` se replica en la actividad de factory y las filas de hitos se quedan en el archivo. La estimación se carga en la actividad de factory en lugar de la tabla `## Estimation`, el tiempo lo capturan los hooks del plugin y se confirma cada semana en factory, y el cierre exige el enlace. La tabla de verificación sigue igual. Ver `docs/es/factory.md` del plugin.
- **Oficio execution:** antes de la primera edición de código, quien implementa carga la skill `execution` (un procedimiento por tipo de cambio, escalado al riesgo y cerrado con evidencia) y la especificación de stack que el proyecto declara para el área en `crew.json` `stack`.
- **Evidencia al cierre:** cada fila de verificación cita el criterio de aceptación que prueba como `AC<n>` (obligatorio con `testing.criteria: true`); con `testing.receipts: true`, una fila `passing` cita un recibo de `/crew:check` tomado sobre el código actual.
- **Ejecutar un plan completo:** `COORD: ejecutá <carpeta del plan>` corre los items listos de un plan en lotes paralelos que no comparten archivos, cada uno en su worktree, y los integra de a uno cuando las suites declaradas pasan. Un item que espera la decisión de una persona lleva `- **Blocked:** <dueño> — <qué hace falta>` en su cabecera; solo esperan él y los que dependen de él.
- El agente que implementa lee el work item como su especificación: el prompt de arranque es "implementa `docs/stories/<feature>/NNN-slug.md`" — nada más. Si el agente necesita más contexto, el hueco está en el archivo: arréglalo en el archivo.
- El PR de implementación enlaza el archivo del work item. Al hacer merge, estado → Delivered.

### 4. Validación

Stories: el analista (asistido por `FA` en modo validación) recorre los criterios de aceptación contra el comportamiento real, registra un veredicto por criterio en la sección Validación de la story. Pasa todo → Validated. Cualquier fallo → de vuelta al dev (esperado vs. observado), el estado vuelve a In progress. La validación es contra los criterios **escritos** — si los criterios pasan pero el resultado se siente mal, la validación pasa igual y el hallazgo va a `PROD` como señal de producto nueva.

Requirements: verificados contra el Entregable esperado por el rol autor o `QA` en modo veredicto.

### 5. Cierre

Estado → Closed (el archivo se congela). Trabajo significativo → entrada en `work/YYYY-MM/`. Horas reales por hito completadas en la tabla de estimación, totales incluidos, y la tabla de verificación reflejando lo que realmente quedó escrito — cerrar con una tabla de estimación incompleta es inválido, y también lo es cerrar con una tabla de verificación sin responder cuando el proyecto declara `testing`.

**Cerrar una sesión, archivarla.** Una sesión se informa cerrada, o se archiva, recién cuando el chequeo de cierre (`scripts/closure-check.js` del plugin crew) corrió sobre los work items que tocó y la persona decidió sobre lo que encontró. El chequeo lista cuatro cosas: hitos con Started y sin Finished (la fila Total incluida), items en Delivered sin una validación registrada en `## Changes`, archivos que la sesión escribió y no están commiteados, y la pregunta que su último reporte dejó sin responder. Que una sesión esté inactiva nunca prueba que su trabajo esté cerrado. Todo reporte de cierre termina con una línea `Pendiente:` sacada de los archivos, que dice `ninguno` cuando no queda nada. La guarda de archivado del plugin rechaza el pedido de archivar de un agente hasta que ese chequeo esté limpio o tenga la decisión de la persona.

## Tamaño — ceremonia proporcional al pedido

No todo pedido necesita todos los pasos. Antes de arrancar el circuito, el rol que coordina dimensiona el pedido con la señal más alta que aplique y lo registra en el campo opcional `Size:` del work item:

| Tamaño | Señales (gana la más alta) | Pasos que corren |
|---|---|---|
| **trivial** | 1–3 archivos, sin contrato nuevo, sin ambigüedad sobre lo pedido | un requirement o una story, implementación, cierre |
| **small** | hasta ~10 archivos, sin contrato ni dependencia nuevos | análisis sin compuerta del sponsor, implementación, validación, cierre |
| **standard** | un contrato, una dependencia o una pantalla nuevos; preguntas de diseño abiertas; **o cualquier disparador de seguridad** | el circuito completo salvo la compuerta del sponsor, a menos que el costo la pida |
| **large** | varios módulos, una migración o un costo significativo | el circuito completo: brief y compuerta del sponsor, ADRs, plan por fases |

**El tamaño quita pasos, nunca cierres.** Todo work item que existe cierra con sus tablas de estimación y de verificación, sea del tamaño que sea. Un disparador de seguridad nunca es trivial ni small. `/crew:metrics` informa el desvío de estimación por tamaño, así el equipo ve si su dimensionamiento se sostiene.

## Matriz rol → artefacto

| Paso | Humano | Rol de agente | Escribe | Lee |
|------|--------|---------------|---------|-----|
| Intención | Dueño de producto | `PROD` | `product/`, `stories/<feature>/README.md`, `requirements/` | todo |
| Análisis | Analistas funcionales | `FA` | `stories/<feature>/*.md` | `product/`, `guides/`, `glossary/` |
| Implementación | Devs | por dominio (`SYS`/`DA`/`FE`/...) | código, `guides/`, `decisions/`, changelog | `stories/`, `requirements/`, `guides/` |
| Validación | Analistas funcionales | `FA` | sección Validación de la story | la story + el producto corriendo |
| Cierre | Implementador | implementador | `work/`, tabla de estimación | — |

## Política de encadenamiento — cuándo correr el siguiente rol, cuándo parar

Tras cerrar su entregable un rol, la siguiente etapa puede encadenarse en la misma sesión o pasarse por el artefacto. La decisión sigue una regla fija:

1. **Busca al dueño** del rol de la siguiente etapa en el `AGENTS.md` del proyecto § Mapa de propiedad de roles.
2. **Mismo humano que el usuario de la sesión** → encadena: corre el siguiente rol ahora, produce su salida como borrador, deja que el usuario apruebe todo junto.
3. **Humano distinto** → para en el artefacto: registra el work item / spec en el repo y termina. El repo es la interfaz asíncrona entre humanos; su compuerta de aprobación (revisión de PR, pase a Ready) no debe ser simulada por un agente.
4. **Encadena solo lo que desbloquea la siguiente decisión del usuario de la sesión**, y deja el resto de la cola. Cada rol encadenado suma tokens y volumen de salida; corre la etapa cuyo resultado condiciona todo lo demás (p. ej. modelo de datos, postura de seguridad) y deja el resto para después de la aprobación.

"Dueño" significa quién aprueba la transición de la etapa (el PR, el pase a Ready). Los agentes siempre ejecutan; la propiedad solo decide si el resultado se encadena hacia adelante o espera.

**Fallback:** si falta el mapa de propiedad o el rol no está mapeado, pregunta al usuario una vez y escribe la respuesta en el mapa — la pregunta nunca debe repetirse.

## Economía de tokens — reglas para agentes

1. **Nunca re-expliques una especificación en un prompt.** Apunta al archivo. Si el archivo no alcanza, el archivo está incompleto — arréglalo ahí.
2. **Nunca dupliques contenido entre artefactos.** La story enlaza el ADR; el ADR no repite los criterios; el tracker solo enlaza. Cada duplicación es drift futuro y contexto gastado dos veces.
3. **Lee solo la capa que el paso necesita.** Implementar una story no requiere leer `work/` (es historial) ni cada guía — solo lo que la story lista en Depends on.
4. **Conversación corta, artefacto completo.** Si una sesión de chat produce una definición que habrá que volver a contar mañana, el circuito falló: la definición pertenecía a un archivo.
