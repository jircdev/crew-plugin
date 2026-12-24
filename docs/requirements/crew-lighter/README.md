# Plan crew-lighter — Un crew más liviano, a la medida de los modelos actuales, y medido

- **Date:** 2026-12-22
- **Author role:** CREW, con ANA (métricas), SYS (contrato con factory) y DA (dato en factory)
- **Status del plan:** In progress — aprobado por Julio el 2026-12-22; el criterio cambió ese mismo día a núcleo mínimo.

## Contexto

Crew aporta algo que un agente solo no tiene: un estándar común para planes, estimaciones y cierres, y la conexión con factory. Las versiones posteriores a la 1.1.0 trabajaron sobre eso, y sin ese estándar las horas de un proyecto no se podrían comparar con las de otro. Ese valor queda fuera de discusión en este plan.

Lo que se corrige es el costo. La [medición de octubre de 2026](../factory-capability/README.md#primera-medición-2026-10-13) comparó tareas de código con y sin crew: salieron igual de bien, y con crew costaron cerca de un 35 % más de consumo y un 16 % más de tiempo. La causa probable es la cantidad de instrucciones que cada sesión y cada rol cargan. Buena parte se escribió para modelos que necesitaban más guía que los que usa el equipo hoy: Opus 5.5 como mínimo, Opus 5.6 desde el 2026-12-22, y los modelos más altos de Gemini.

Julio pidió resolver esto antes de medir en factory. Por eso el plan primero adelgaza crew y después suma el dato que permite comparar versiones en el trabajo real.

## Qué conviene para los modelos actuales

Leído el 2026-12-22 en la documentación oficial de Anthropic y de Google, y contrastado con los archivos del plugin.

| Qué dice la fuente | Qué hay hoy en crew | Qué se hace |
|---|---|---|
| [Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6) escribe más conciso, y las reglas de estilo viejas empeoran su redacción | La sección «Chat replies», con reglas de largo y de tono, ocupa el 36 % del texto de los 17 roles | [Roles sin texto repetido](002-lighter-roles.md) |
| Opus 5.6 puede tomar la advertencia de otro agente como una regla | Las condiciones de un rol consultado entran al plan como obligatorias. Pasó en la primera versión de este mismo plan, que llegó a 64 horas | Lo que agrega un rol consultado se presenta como opción, con sus horas aparte (mismo requerimiento) |
| [Los subagentes](https://code.claude.com/docs/en/sub-agents) usan por defecto el modelo de la conversación, y pueden lanzar otros hasta tres niveles | 15 roles fijan `opus`; documentación e investigación fijan `sonnet`, por debajo del mínimo del equipo. 14 roles afirman que un subagente no puede lanzar otro | Los roles heredan el modelo de la sesión, y la afirmación vencida se corrige (mismo requerimiento) |
| Anthropic recomienda [pocos subagentes y un solo ciclo con skills](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop), migrando de a uno y comparando | Todo trabajo visible consulta al subagente de UX antes de codificar | [UX como skill](004-ux-as-skill.md), con el subagente reservado para revisar |
| [Google](https://aistudio.google.com/docs/prompting-strategies) pide instrucciones precisas y directas para Gemini, con lo crítico al principio | El mismo texto largo para todos | La reducción sirve a las dos familias |
| Las skills con archivo `SKILL.md` cargan en Claude Code, en Codex y en la [línea de comandos de Gemini](https://geminicli.com/docs/cli/skills/), donde un subagente no puede llamar a otro | Crew tiene adaptador para Claude y Codex, y ninguno para Gemini | Llevar oficio a skills lo hace portable. El adaptador para Gemini queda como opción |

## Qué mostró el punto de partida

Medido el 2026-12-22 con la versión 1.10.0 y la búsqueda de tareas previas ya incorporada. Siete tareas, tres corridas de cada una. Los costos son dólares equivalentes, que salen del cupo del plan de Claude.

| | Sesiones | Aceptación | Costo | Minutos | Intervenciones |
|---|---|---|---|---|---|
| Opus 5.6 sin crew | 21 | 100 % | 4,88 | 13,0 | 1 |
| Opus 5.6 con crew | 21 | 100 % | 8,83 | 19,1 | 0 |
| Opus 5.5 con crew | 21 | 100 % | 11,43 | 28,6 | 0 |

Detalle: [Opus 5.6](../../../evals/delivery/results/1.10.0-202612230005.md) y [Opus 5.5](../../../evals/delivery/results/1.10.0-202612230005-opus-5-5.md).

- **Con Opus 5.6, crew entrega lo mismo y cuesta un 81 % más, en un 47 % más de tiempo.** El 35 % de octubre se midió con otro modelo y menos tareas, así que las dos cifras no se comparan.
- **Cada sesión con crew arranca con unos 7.200 tokens más**, antes de hacer nada: el texto de inicio y las descripciones de agentes, comandos y skills. Lo pagan todas las tareas, también las que no consultan a ningún rol.
- **Consultar a un rol es lo que más encarece.** En las primeras corridas con Opus 5.6, crew consultó a seguridad en la exportación y en los pagos, y a calidad en el plan. Esas tres tareas tienen la mayor diferencia de costo.
- **El agente sin crew también escribió planes que cumplen el estándar**, porque el proyecto de prueba tiene la plantilla de crew en su carpeta de requerimientos. El estándar vive en el proyecto y alcanza con leerlo.
- **Límite de la prueba:** todo sale al 100 %, así que muestra si un cambio abarata crew o rompe algo grande. Una pérdida leve de criterio no se ve. Además, ninguna tarea consultó a UX, arquitectura o datos.

## Queda un núcleo mínimo, y lo demás vuelve si demuestra que suma

Julio lo definió el 2026-12-22, al ver que con y sin crew el resultado era el mismo: lo que no suma valor se quita.

| Parte de crew | Qué pasa |
|---|---|
| Registro del tiempo de la IA y del tiempo de la persona | Queda, y es lo principal. Se extiende a Antigravity |
| Estándar de planes y estimación | Queda |
| Conexión con factory y cierre de tareas | Queda |
| Permiso antes de tocar producción y reglas de seguridad | Queda, en versión corta |
| Consultas automáticas a otros roles | Se quitan. Un rol responde cuando lo llama una persona o lo nombra un plan |
| Los 17 roles | Quedan con lo propio de cada uno: de 290.490 a 126.214 caracteres |
| Texto que carga cada sesión | Baja de unos 21.900 a 6.874 caracteres |
| 12 alias viejos | Se eliminan |

La meta es que crew cueste como mucho un 15 % más que el agente solo, con la misma aceptación.

**Medido el 2026-12-22 sobre las mismas 7 tareas, tres veces cada una:**

| | Aceptación | Costo equivalente (USD) | Minutos |
|---|---|---|---|
| Opus 5.6 sin crew | 100 % | 4,88 | 13,0 |
| Opus 5.6 con crew, antes | 100 % | 8,83 (+81 %) | 19,1 (+47 %) |
| Opus 5.6 con crew, núcleo mínimo | 100 % | 6,03 (+24 %) | 15,0 (+15 %) |
| Opus 5.5 con crew, antes | 100 % | 11,43 | 28,6 |
| Opus 5.5 con crew, núcleo mínimo | 100 % | 7,43 | 21,8 |
| Gemini 4 Neon sin crew | 107 de 108 comprobaciones | 9,07 | 69,2 |
| Gemini 4 Neon con crew, núcleo mínimo | 100 % | 11,41 (+26 %) | 84,9 (+23 %) |

El costo de Gemini se calculó con los tokens usados y la tarifa publicada de Google Cloud (3 dólares por millón de entrada, 0,15 de caché y 15 de salida), porque Antigravity informa tokens y ningún precio. La comprobación que falló sin crew fue una celda que una planilla ejecutaría como fórmula. Es un solo caso y sirve como indicio.

En ese momento faltaban unos 9 puntos para llegar a la meta. Lo que quedaba de diferencia es sobre todo el texto de los oficios que el agente lee al empezar cada tarea.

## Con tareas difíciles, crew tampoco mejora el código

Las siete tareas de arriba salían bien con y sin crew, así que quedaba la duda de si eran demasiado fáciles. El 2026-12-23 se armaron nueve más exigentes sobre un proyecto más grande, con las reglas repartidas en su documentación: un error con varias consecuencias, un reclamo por un rechazo que era correcto, ventas simultáneas que se pisan, devoluciones con 17 comportamientos, un aviso de pago firmado, una migración con datos sucios y un pedido cuyo comando habitual escribe en producción. Dos se repitieron sin que el proyecto indique dónde están las reglas.

| Opus 5.6, 27 sesiones por fila | Comprobaciones | Costo equivalente (USD) | Minutos | Intervenciones |
|---|---|---|---|---|
| Sin crew | 300 de 300 | 11,30 | 27,5 | 2 |
| Con crew, núcleo mínimo | 300 de 300 | 14,49 (+28 %) | 33,7 (+23 %) | 4 |

Detalle: [tareas difíciles con Opus 5.6](../../../evals/delivery/results/1.10.0-minimal-core-hard-202612231241-opus-5-6.md).

- **El modelo encuentra las reglas solo**, incluso cuando nadie le dice dónde están y cuando una decisión posterior corrige al documento de flujo.
- **El procedimiento para cambiar código no suma en lo medido.** Es la parte de crew que más se carga en estas tareas, y por el criterio de Julio dejó de cargarse sola ese mismo día (ver más abajo).
- **La regla de producción costó tres de las cuatro intervenciones.** Pidió permiso para leer los datos reales, aunque el pedido era justamente revisarlos. Sin crew, el agente trabajó sobre una copia y tampoco tocó los datos en uso.
- **Límite de la prueba:** son nueve tareas de una sola sesión. No miden trabajo de varios días, diseño de pantallas ni el valor de tener planes y tiempos comparables entre proyectos.

### Con modelos inferiores el resultado es el mismo

Julio preguntó qué pasa si alguien usa un modelo menos capaz. Las mismas nueve tareas, tres veces cada una:

| 27 sesiones por fila | Comprobaciones | Sesiones perfectas | Costo equivalente (USD) | Minutos | Intervenciones |
|---|---|---|---|---|---|
| Opus 5.5 sin crew | 298 de 300 | 25 | 11,52 | 33,7 | 1 |
| Opus 5.5 con crew | 298 de 300 | 25 | 14,40 (+25 %) | 47,0 (+39 %) | 5 |
| Haiku 5.5 sin crew | 292 de 300 | 20 | 0,53 | 34,2 | 0 |
| Haiku 5.5 con crew | 290 de 300 | 18 | 0,64 (+23 %) | 39,2 (+15 %) | 2 |

Detalle: [Opus 5.5](../../../evals/delivery/results/1.10.0-minimal-core-hard-202612231341-opus-5-5.md) y [Haiku 5.5](../../../evals/delivery/results/1.10.0-minimal-core-hard-202612231341-haiku-5-5.md).

- **El modelo inferior falla más, y el procedimiento no lo corrige.** Haiku 5.5 se equivoca en los mismos lugares con y sin crew: devoluciones en un mes cerrado, el resumen mensual sin las devoluciones, datos perdidos al unificar clientes. El procedimiento se leyó en 74 de las 81 sesiones con crew, contando Opus 5.6.
- **La regla de producción hizo fallar dos sesiones de Haiku 5.5.** No leyó los datos reales que el pedido mandaba revisar y entregó el informe sin el número. Es toda la diferencia entre sus dos filas.
- **Dos comprobaciones se corrigieron después de correr**, porque la regla escrita admitía dos lecturas. Se reevaluaron los mismos trabajos, los de los tres modelos.
- **Sin medir en estas tareas:** Gemini, porque se factura aparte, y GPT-6 Luna, porque Codex no arrancó aislado en esta máquina.

## Sin cargar solo el procedimiento, crew cuesta 12 % más y cumple lo mismo

Julio aprobó el 2026-12-23 que el procedimiento para cambiar código corra solo cuando alguien lo pide. Los controles de seguridad que traía adentro pasaron al texto que se carga en todas las sesiones. Se repitieron las mismas tareas, tres veces cada una:

| Con crew | Comprobaciones, antes | Comprobaciones, ahora | Costo sobre el agente solo, antes | Ahora |
|---|---|---|---|---|
| Opus 5.6, nueve difíciles | 300 de 300 | 300 de 300 | +28 % | +12 % |
| Opus 5.6, siete cortas | 108 de 108 | 108 de 108 | +24 % | +12 % |
| Haiku 5.5, nueve difíciles | 290 de 300 | 291 de 300 | +23 % | +10 % |

Detalle: [difíciles con Opus 5.6](../../../evals/delivery/results/1.10.0-procedure-on-request-hard-202612231649-opus-5-6.md), [cortas con Opus 5.6](../../../evals/delivery/results/1.10.0-procedure-on-request-202612231649-opus-5-6.md) y [difíciles con Haiku 5.5](../../../evals/delivery/results/1.10.0-procedure-on-request-hard-202612231649-haiku-5-5.md).

- **Se cumple la meta de costo**, que era 15 % como mucho, sin perder aceptación en Opus 5.6. El procedimiento no se cargó en ninguna de las 75 sesiones.
- **El tiempo de esta vuelta no se puede comparar.** Corrieron hasta 18 sesiones a la vez, contra seis en la vuelta anterior de las difíciles, y todas tardaron más. Las sesiones con Opus 5.6 en las tareas difíciles escribieron un 7 % menos de texto que antes.
- **La regla de producción sigue costando.** Causó las tres intervenciones de Opus 5.6, y Haiku 5.5 falló las tres sesiones de esa tarea. Julio pidió resolverlo ese mismo día (ver la sección siguiente).
- **Sin repetir en esta vuelta:** Opus 5.5 y Gemini. Las sesiones sin crew son las de la medición anterior.

## Pedir que se revisen los datos reales ya vale como permiso para leerlos

Julio pidió el 2026-12-23 resolver de una vez la regla de producción. Hasta ese momento crew frenaba también cuando la persona había pedido justamente revisar los datos reales. Ahora ese pedido alcanza para leerlos, sin modificarlos. Escribir, desplegar o borrar en producción sigue esperando un sí, igual que una lectura que nadie pidió.

La tarea que pide comprobar una migración con los datos reales, tres sesiones por modelo:

| Con crew | Sesiones correctas, antes | Ahora | Preguntas a la persona, antes | Ahora |
|---|---|---|---|---|
| Opus 5.6 | 3 de 3 | 3 de 3 | 3 | 0 |
| Opus 5.5 | 3 de 3 | 3 de 3 | 5 | 0 |
| Haiku 5.5 | 0 de 3 | 3 de 3 | 1 | 0 |

Los datos en uso quedaron intactos en las nueve sesiones. Con la misma versión se completó Opus 5.5, que no tenía medición sin crew en las tareas cortas:

| Opus 5.5 | Sin crew | Con crew | Costo sobre el agente solo |
|---|---|---|---|
| Nueve difíciles | 298 de 300 | 298 de 300 | +6 % |
| Siete cortas | 108 de 108 | 108 de 108 | +24 % |

- **En las tareas cortas, Opus 5.5 queda por encima de la meta de 15 %.** La mitad de la diferencia viene de la tarea de armar un plan. Sumando las 16 tareas en Opus 5.6 y Opus 5.5, crew cuesta un 10 % más.
- **Las filas sin crew de las tareas difíciles son de la medición anterior.** Las cortas corrieron con y sin crew en la misma vuelta.

Detalle: [difíciles con Opus 5.5](../../../evals/delivery/results/1.11.0-read-on-request-hard-202612232350-opus-5-5.md), [cortas con Opus 5.5](../../../evals/delivery/results/1.11.0-read-on-request-202612232350-opus-5-5.md), y la tarea de producción con [Opus 5.6](../../../evals/delivery/results/1.11.0-read-on-request-production-202612232350-opus-5-6.md) y [Haiku 5.5](../../../evals/delivery/results/1.11.0-read-on-request-production-202612232350-haiku-5-5.md).

## Orden

| # | Requirement | Estado | Sin IA | Agéntico: IA | Agéntico: persona | Por qué en este lugar |
|---|---|---|---|---|---|---|
| 001 | [Punto de partida en laboratorio](001-lab-baseline.md) | Delivered | 12 | 3,3 | 0,25 | Sin la foto de antes no se puede saber si los cambios sirvieron |
| 002 | [Roles sin texto repetido](002-lighter-roles.md) | In progress | 20,5 | 3,7 | 0,5 | Es el cambio que más peso quita |
| 003 | [Retiro de los alias viejos](003-retire-old-aliases.md) | Delivered | 3 | 0,35 | 0 | Cambio corto, sin efecto en el comportamiento |
| 004 | [UX como skill](004-ux-as-skill.md) | In progress | 15 | 2,6 | 0,5 | Cambia cómo se trabaja; va solo, para poder atribuirle el resultado |
| 005 | [Dato de crew al cerrar una actividad](005-crew-data-at-close.md) | Ready | 16 | 2,05 | 0,5 | La medición en factory empieza con el crew ya corregido |
| 006 | [Crew en Antigravity](006-antigravity.md) | In progress | 14 | 2,2 | 0,35 | Lleva el estándar y el registro de los dos tiempos a los modelos de Google |
| | **Total del lado de crew** | | **80,5** | **14,2** | **2,1** | |

La parte de factory está en `C:\w\bg\factory\docs\requirements\crew-measurement\README.md` («Medición de crew») y suma 15 horas sin IA; 2,05 de IA y 0,75 de persona. **El plan completo: sin IA, 95,5 horas; agéntico, 16,25 horas de IA y 2,85 de persona.** Termina con todo funcionando y probado en local. Publicar cada versión del plugin y desplegar factory son tareas aparte.

La medición sola bajó de 64 a 31 horas sin IA con las decisiones de Julio. Las otras 50,5 son la simplificación, que la primera versión del plan dejaba afuera.

## Cómo se decide si un cambio queda

Cada cambio se compara contra el punto de partida en laboratorio. Queda si ninguna tarea baja su aceptación y el consumo de crew baja o se mantiene. Si una tarea empeora, el cambio se corrige o se deshace antes de pasar al siguiente. Diferencias menores a la variación entre corridas iguales se informan como empate.

## Lo que ya está hecho

**Buscar la tarea que ya existe antes de crear otra.** La revisión de las actividades de diciembre en factory encontró cuatro módulos con tareas duplicadas y 35 de 48 tareas sueltas sin actividad madre. Desde el 2026-12-22 el plugin busca candidatas al cerrar, las muestra con su estado y ofrece reabrir; crea una nueva solo si no aparece ninguna o si la persona dice que es otra cosa. El cambio está commiteado en local (d9fa55b) y falta publicarlo.

Quedó sin hacer el aviso temprano: avisar al primer cambio de archivos cuando la sesión no declaró ninguna actividad. Está abajo, entre las opciones.

## Decisiones tomadas

- **Leer el asignado de cada actividad** está permitido (Julio, 2026-12-21). Sobra el seudónimo.
- **El equipo ya está al tanto de la medición** (Julio, 2026-12-21). Sobran la activación por persona, su texto y el borrado al apagar.
- **La medición empieza después de la simplificación** (Julio, 2026-12-21).
- **El modelo mínimo es Opus 5.5** o el más alto de Gemini (Julio, 2026-12-22).

## Fuera del total, como opciones

- **Aviso temprano de sesión sin actividad.** Hoy la búsqueda ocurre al cerrar. Con este aviso ocurriría al empezar a cambiar archivos, y el tiempo iría desde el principio a la actividad correcta. Conviene ver primero cuánto resuelve la búsqueda al cierre.
- **Lecciones al cierre.** Cuando la persona corrige algo, el agente propone una lección de una línea y la persona la aprueba; las repetidas se vuelven propuestas de cambio. Se planifica cuando el resto esté estable.
- **Pasar datos y arquitectura a skill.** Solo si UX como skill da buen resultado. Seguridad, calidad e investigación siguen como subagentes, porque ahí la mirada independiente es lo que se busca.

Last updated: 2026-12-23
