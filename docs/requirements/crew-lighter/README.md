# Plan crew-lighter — Un crew más liviano, a la medida de los modelos actuales, y medido

- **Date:** 2026-12-22
- **Author role:** CREW, con ANA (métricas), SYS (contrato con factory) y DA (dato en factory)
- **Status del plan:** Ready — aprobado por Julio el 2026-12-22.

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

## Orden

| # | Requirement | Estado | Sin IA | Agéntico: IA | Agéntico: persona | Por qué en este lugar |
|---|---|---|---|---|---|---|
| 001 | [Punto de partida en laboratorio](001-lab-baseline.md) | Delivered | 12 | 3,3 | 0,25 | Sin la foto de antes no se puede saber si los cambios sirvieron |
| 002 | [Roles sin texto repetido](002-lighter-roles.md) | Ready | 20,5 | 3,7 | 0,5 | Es el cambio que más peso quita |
| 003 | [Retiro de los alias viejos](003-retire-old-aliases.md) | Ready | 3 | 0,35 | 0 | Cambio corto, sin efecto en el comportamiento |
| 004 | [UX como skill](004-ux-as-skill.md) | Ready | 15 | 2,6 | 0,5 | Cambia cómo se trabaja; va solo, para poder atribuirle el resultado |
| 005 | [Dato de crew al cerrar una actividad](005-crew-data-at-close.md) | Ready | 16 | 2,05 | 0,5 | La medición en factory empieza con el crew ya corregido |
| | **Total del lado de crew** | | **66,5** | **12** | **1,75** | |

La parte de factory está en `C:\w\bg\factory\docs\requirements\crew-measurement\README.md` («Medición de crew») y suma 15 horas sin IA; 2,05 de IA y 0,75 de persona. **El plan completo: sin IA, 81,5 horas; agéntico, 14,05 horas de IA y 2,5 de persona.** Termina con todo funcionando y probado en local. Publicar cada versión del plugin y desplegar factory son tareas aparte.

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
- **Adaptador para Gemini.** Crew no se instala hoy en ninguna herramienta de Google. La documentación de Gemini CLI avisa que Antigravity CLI la reemplazó en junio de 2026, así que primero hay que saber con qué programa usa Gemini el equipo.
- **Lecciones al cierre.** Cuando la persona corrige algo, el agente propone una lección de una línea y la persona la aprueba; las repetidas se vuelven propuestas de cambio. Se planifica cuando el resto esté estable.
- **Pasar datos y arquitectura a skill.** Solo si UX como skill da buen resultado. Seguridad, calidad e investigación siguen como subagentes, porque ahí la mirada independiente es lo que se busca.

Last updated: 2026-12-22
