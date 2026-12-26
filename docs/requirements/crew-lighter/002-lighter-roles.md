# 002 — Roles sin texto repetido

- **Status:** In progress
- **Plan:** crew-lighter ([README](README.md))
- **Date:** 2026-12-22
- **Author role:** CREW
- **Branch:** main (the plugin ships from main; no feature branch)
- **Depends on:** [Punto de partida en laboratorio](001-lab-baseline.md)

## Context

Los 17 roles de crew suman 290.490 caracteres. Tres secciones casi iguales en todos ocupan más de la mitad: «Chat replies», que dice cómo contestar en el chat (36 %); «Estimation discipline», que ya vive en la skill de planificación (11 %); y «Standards over dictated formats» (4 %). Cada consulta a un rol carga todo eso, aunque un rol consultado por otro agente devuelva una conclusión y nunca escriba en el chat.

Ese texto se escribió para modelos anteriores. La [guía oficial de Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6) dice que el modelo ya escribe conciso y que las reglas de estilo viejas empeoran su redacción. También avisa que puede tomar la advertencia de otro agente como una regla. Eso pasó en este plan: las condiciones de los roles consultados llevaron la medición a 64 horas, y Julio tuvo que sacarlas una por una.

Hay además dos datos equivocados. Catorce roles afirman que un subagente no puede lanzar otro, y Claude Code hoy lo permite hasta tres niveles. Y los roles de documentación e investigación corren con Sonnet, por debajo del modelo mínimo que usa el equipo.

## Goal

- Lo común a todos los roles está escrito una sola vez. Cada rol conserva lo propio: su propósito, su autoridad, su alcance, su forma de trabajar y su entregable.
- Un rol consultado recibe una indicación corta de cómo devolver su conclusión: primero el veredicto, con qué verificó y qué supone.
- El texto total de los roles baja al menos un 45 %, a 160.000 caracteres o menos.
- Ningún rol fija modelo: todos usan el de la sesión.
- La consulta entre roles se describe sin afirmar qué puede cada programa: si el programa permite delegar, se delega; si no, el rol lee la definición del otro y razona con ella.
- Lo que propone un rol consultado y el dueño no pidió se presenta como opción, con sus horas fuera del total. Las reglas que sí obligan (seguridad de datos personales, permisos, producción) siguen siendo obligatorias y están nombradas.
- Lo que queda en los roles está escrito en afirmativo, sin las estructuras que el propio texto prohíbe y sin topes de cantidad de oraciones.
- Un test impide que la repetición vuelva.

## Areas to investigate

- **Dónde vive lo común.** El inicio de sesión llega al agente principal; hay que comprobar qué recibe un subagente. Opciones: una skill corta que cada rol precarga, o un párrafo mínimo por rol. Se elige la que funcione también en Codex.
- **Qué de «Chat replies» es propio de un rol.** Algunas secciones mezclan reglas generales con criterio del oficio, como «hablar en el plano que sobrevive a un cambio de tecnología» en arquitectura. Ese criterio se conserva dentro del rol.
- **Esfuerzo por rol.** Claude Code permite fijarlo. Se deja el de la sesión, salvo que el laboratorio muestre una ventaja.
- **Cuánto puede bajar lo que se carga siempre.** El [punto de partida](README.md#qué-mostró-el-punto-de-partida) mostró que cada sesión paga unos 7.200 tokens de crew antes de empezar: 8.996 caracteres del texto de inicio y 12.907 de descripciones. Como lo pagan todas las tareas, recortarlo rinde más que recortar un rol que se consulta a veces. Se propone una meta con números antes de reescribir.
- **Cuándo se consulta a un rol.** Es lo que más encarece una tarea. Se revisa si los disparadores de seguridad y de calidad piden una consulta en cambios donde alcanza con la regla escrita del proyecto.
- **La orden de frenar cuando el cambio alcanza otros archivos.** La skill de ejecución la pide, y con Opus 5.5 una sesión frenó a pedir permiso para cambios que las reglas del proyecto ya exigían. Se acota a lo que el proyecto no resuelve.
- **La auditoría anterior.** La [limpieza para Opus 5.5](https://github.com/jircdev/crew-plugin/blob/v1.11.0/proposals/opus-5.5-cleanup/README.md) propuso recortes en octubre. Se revisa qué se aplicó y qué sigue pendiente, para no repetir el análisis. La propuesta salió del repositorio el 2026-12-24, reemplazada por este plan.

## Expected deliverable

- Los 17 roles, el texto de inicio de sesión, la plantilla `AGENTS.md` y la skill de planificación actualizados.
- Test de repetición y de peso máximo.
- Guías de roles en inglés y español, y changelog.
- Comparación de laboratorio contra el punto de partida, con Opus 5.6 y con Opus 5.5.

## Estimation

| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |
|-----------|-----------------|------------------|----------------------|---------|----------|--------------|-----------------|-------|
| Lo común, escrito una sola vez | 8 | 1 | 0,25 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | 17 archivos, 3 secciones en cada uno. Exige leer cada sección para separar lo general del criterio propio. La persona lee tres roles ya reducidos (arquitectura, UX y seguridad) y confirma que conservan su criterio, 15 minutos |
| Lo que queda, reescrito para los modelos actuales | 5 | 0,6 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | 17 archivos y el texto de inicio de sesión. Afirmativo, sin topes de oraciones |
| Consulta entre roles sin el dato vencido | 1 | 0,15 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | 14 roles y la plantilla `AGENTS.md` |
| Modelo heredado de la sesión | 0,5 | 0,05 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | 17 cabeceras |
| Lo que agrega un rol consultado va como opción | 1 | 0,15 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | Texto de inicio de sesión y skill de planificación. Nombra las reglas que siguen obligando |
| Test de repetición y de peso máximo | 2 | 0,25 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | 1 archivo de test: ningún párrafo repetido en tres roles o más, y tope de caracteres |
| Comparación de laboratorio, guías y changelog | 3 | 1,5 | 0,25 | | | | | 42 sesiones automáticas solo con crew (21 por modelo), 2 guías y changelog. La persona lee la comparación y decide si el cambio queda, 15 minutos |
| **Total** | **20,5** | **3,7** | **0,5** | — | — | | | |

Sin contraste con horas reales de tareas parecidas: este repositorio no está conectado a factory.

## Verification

| Scenario | Level | Harness | Artifact | Status |
|----------|-------|---------|----------|--------|
| Ningún párrafo se repite en tres roles o más | unit | node:test | tests/catalog.test.js | passing |
| Los roles suman 135.000 caracteres o menos | unit | node:test | tests/catalog.test.js | passing |
| Ningún rol fija modelo ni afirma qué subagentes puede lanzar | unit | node:test | tests/catalog.test.js | passing |
| Cada rol conserva propósito, autoridad, alcance y entregable | unit | node:test | tests/catalog.test.js | passing |
| Ninguna tarea baja su aceptación y el consumo baja o se mantiene | integration | evals/delivery | evals/delivery/results/ | passing |
| Los roles reducidos conservan su criterio | manual | none | Ver Human test | planned |

## Human test

### Los roles reducidos conservan su criterio
- **Setup:** la rama local con los roles reducidos y la comparación de laboratorio que deja el agente.
- **Steps:**
  1. Leer los roles de arquitectura, UX y seguridad.
  2. Hacerle a cada uno una pregunta real de un proyecto conocido.
  3. Leer la tabla de comparación.
- **Expected:** cada rol responde con el criterio de siempre y en menos texto. La tabla muestra la misma aceptación que el punto de partida y un consumo igual o menor.

## Changes

- 2026-12-22: plan aprobado por Julio.
- 2026-12-22: criterio nuevo, aprobado por Julio: queda un núcleo mínimo y lo demás vuelve solo si demuestra que mejora el resultado. Se quitan las consultas automáticas a otros roles. El tope de los roles baja de 160.000 a 135.000 caracteres (quedaron en 126.214), y lo que carga cada sesión tiene un tope de 8.000.
- 2026-12-22: comparación corrida con Opus 5.6 y Opus 5.5, 42 sesiones: ninguna tarea bajó su aceptación. El costo bajó 32 % y 35 %, y el tiempo 21 % y 24 %.
- 2026-12-22: los seis primeros hitos se hicieron juntos y comparten hora de inicio y de fin. Las horas de IA quedan en «—» porque nada las midió por hito.
