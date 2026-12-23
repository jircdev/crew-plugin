# 001 — Punto de partida en laboratorio

- **Status:** Delivered
- **Plan:** crew-lighter ([README](README.md))
- **Date:** 2026-12-22
- **Author role:** CREW, con QA en el diseño de las tareas
- **Branch:** main (the plugin ships from main; no feature branch)
- **Depends on:** None

## Context

El plan [Un crew más liviano](README.md) cambia los roles y la forma de consultarlos para bajar el costo sin perder calidad. Para saber si lo logra hace falta una foto de cómo rinde crew antes de los cambios.

El repositorio ya tiene una prueba para eso (`evals/delivery/`). Lanza sesiones automáticas de Claude sobre un proyecto chico, con crew y sin crew, y comprueba el resultado con tests que el agente nunca ve. Se corrió una vez, en octubre de 2026, con la versión 1.1.0. Cuatro de sus cinco tareas tienen resultados y tres salieron perfectas en las dos variantes, así que son demasiado fáciles para distinguir. Además, ninguna mide lo que crew aporta: un plan escrito con el estándar y con horas comparables.

La prueba usa el programa `claude` de terminal. Quedó instalado en la máquina de Julio el 2026-12-22 (versión 2.1.354) y le falta iniciar sesión. Con la cuenta de Julio, el consumo sale del cupo de su plan.

## Goal

- La prueba tiene dos tareas nuevas: una funcionalidad larga con un pedido ambiguo, que toca varios archivos, y un plan pedido en lenguaje común, que se aprueba si cumple el estándar del proyecto.
- El resultado de cada corrida informa además el peso fijo: cuánto texto carga una sesión al empezar y cuánto cada rol.
- Existe un resultado archivado de la versión 1.10.0 con la búsqueda de tareas previas ya incorporada, con Opus 5.6, con crew y sin crew.
- La variante sin crew se corre una sola vez. Las comparaciones siguientes repiten solo la variante con crew, que es la que cambia.

## Areas to investigate

- Cómo comprobar el plan sin premiar solo la forma: además de la conformidad, que los totales sumen, que cada hito nombre lo que cambia y que el archivo esté donde el proyecto lo pide. La variante sin crew recibe el mismo `AGENTS.md` del proyecto, para que la comparación sea justa.
- Cuánto del cupo consume una corrida. En octubre cada sesión costó entre 0,47 y 0,93 dólares equivalentes. Con siete tareas son 42 sesiones: estimo entre 30 y 40 dólares equivalentes del cupo. Conviene lanzarla cuando Julio no necesite el cupo ese día.

## Expected deliverable

- Dos tareas nuevas con sus tests ocultos.
- Informe del peso fijo dentro del resultado de la prueba.
- Resultado archivado en `evals/delivery/results/`.
- `evals/delivery/README.md` actualizado.

## Estimation

| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |
|-----------|-----------------|------------------|----------------------|---------|----------|--------------|-----------------|-------|
| Tarea de planificar con el estándar | 4 | 0,5 | 0 | — | 2026-12-22 20:33 -03:00 | 0 | — | 1 pedido, 1 aclaración, 1 archivo de tests ocultos que reutiliza `conformance.js` |
| Tarea de funcionalidad larga y ambigua | 5 | 0,6 | 0 | — | 2026-12-22 20:33 -03:00 | 0 | — | 1 pedido, 1 aclaración, 1 archivo de tests ocultos y 2 o 3 archivos nuevos en el proyecto de prueba |
| Peso fijo en el resultado | 2 | 0,2 | 0 | — | 2026-12-22 20:33 -03:00 | 0 | — | 1 función que suma el inicio de sesión, las descripciones y cada rol; 1 test |
| Corrida de partida con Opus 5.6 | 1 | 2 | 0,25 | 2026-12-22 20:34 -03:00 | 2026-12-22 21:05 -03:00 | | — | 42 sesiones automáticas de unos 3 minutos. La persona inicia sesión en el programa de terminal, 5 minutos, y lee la tabla de resultados, 10 minutos |
| **Total** | **12** | **3,3** | **0,25** | — | — | | | |

Sin contraste con horas reales de tareas parecidas: este repositorio no está conectado a factory.

## Verification

| Scenario | Level | Harness | Artifact | Status |
|----------|-------|---------|----------|--------|
| Los tests ocultos de cada tarea nueva fallan sobre el proyecto sin tocar y pasan con una solución de referencia | integration | node:test | tests/delivery-eval.test.js | passing |
| Un plan con totales que no suman reprueba la tarea de planificar | integration | node:test | tests/delivery-eval.test.js | passing |
| El resultado informa el peso fijo de la sesión y de cada rol | unit | node:test | tests/delivery-eval.test.js | passing |
| La corrida de partida queda archivada y se lee | manual | none | Ver Human test | planned |

## Human test

### La corrida de partida queda archivada y se lee
- **Setup:** el programa `claude` instalado y una terminal nueva, para que tome la ruta actualizada.
- **Steps:**
  1. Ejecutar `claude auth login` y aprobar en el navegador con la cuenta del plan.
  2. Avisar al agente, que lanza la corrida.
  3. Abrir el archivo de resultados que el agente enlaza al terminar.
- **Expected:** el archivo muestra, por tarea y por variante, la aceptación, las intervenciones, los minutos y el consumo, más el peso fijo de crew.

## Changes

- 2026-12-22: plan aprobado por Julio.
- 2026-12-22: se suman dos cosas al alcance. La prueba deja de ver los conectores de la cuenta de Claude (correo, calendario, archivos), que estaban al alcance de un agente que trabaja sin pedir permisos. Y las corridas se pueden hacer por tarea y unir después, para no perder lo hecho si una se corta.
- 2026-12-22: se agrega la misma corrida con Opus 5.5, solo con crew, porque los requerimientos siguientes comparan también contra el modelo mínimo.
- 2026-12-22: la tarea larga se corrigió y se repitió en los dos modelos después de ver los primeros resultados. Con Opus 5.5 había fallado en las tres corridas. En dos, solo los administradores podían anular un pago, y el proyecto no decía quién podía: ahora lo dice su glosario. En la tercera, el agente frenó a pedir permiso con un mensaje que no terminaba en pregunta, y la prueba no le contestó: ahora una sesión que no cambió nada también espera respuesta y cuenta como intervención.
- 2026-12-22: los tres primeros hitos se hicieron de corrido y su hora de inicio no se anotó.
