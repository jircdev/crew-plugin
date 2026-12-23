# 004 — UX como skill, con el subagente para revisar

- **Status:** In progress
- **Plan:** crew-lighter ([README](README.md))
- **Date:** 2026-12-22
- **Author role:** CREW, con UX (qué criterio se conserva) y QA (comparación)
- **Branch:** main (the plugin ships from main; no feature branch)
- **Depends on:** [Roles sin texto repetido](002-lighter-roles.md)

## Context

Una skill es un conjunto de instrucciones que el agente principal carga cuando las necesita, sin perder lo conversado. Un subagente es otro agente que empieza de cero, recibe un encargo y devuelve un resumen. Hoy, todo trabajo que cambia algo visible obliga a consultar al subagente de UX antes de programar. Ese subagente no conoce la conversación, así que hay que explicarle el pedido, y su respuesta llega resumida.

Anthropic publicó en octubre de 2026 que conviene [reunir los subagentes especializados en un solo ciclo con skills](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop), y dejar subagentes para verificar, para trabajo en paralelo y para lo que llena el contexto. Recomienda pasar de a uno y comparar.

UX es el candidato para empezar: es el rol más usado junto con seguridad en las sesiones de Julio, y ya existe una skill de diseño con el método.

## Goal

- Al diseñar o programar algo visible, el agente principal carga la skill de diseño y trabaja con ella, dentro de la misma conversación.
- La skill contiene el criterio de composición, jerarquía, interacción y accesibilidad que hoy vive en el rol. El detalle que se usa pocas veces está en archivos de referencia que se leen a pedido.
- El subagente de UX conserva una tarea: revisar con ojos nuevos un resultado ya hecho, mirando la pantalla real.
- `/crew:ux` y el prefijo `UX:` siguen funcionando. Para diseñar cargan la skill; para revisar llaman al subagente.
- Presentar la composición antes de programar sigue siendo obligatorio.
- Si la comparación empeora, el cambio se deshace y el resultado queda escrito.

## Areas to investigate

- Qué partes del rol ya están en la skill de diseño, para no sumar repetición.
- Cómo pedir la revisión independiente sin que se vuelva una consulta por cada cambio chico. Propuesta: pantallas nuevas y rediseños.
- El prefijo `UX:` en el archivo global de Julio dice que se lanza el subagente. El ajuste de esa línea se le propone a Julio.

## Expected deliverable

- Skill de diseño ampliada, con sus archivos de referencia, y rol de UX reducido a revisor.
- Texto de inicio de sesión, comando, adaptador de Codex, guías y changelog.
- Comparación antes y después, archivada en `evals/design/`.

## Estimation

| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |
|-----------|-----------------|------------------|----------------------|---------|----------|--------------|-----------------|-------|
| Criterio de UX dentro de la skill de diseño | 6 | 0,7 | 0 | | | | | 1 skill y 2 o 3 archivos de referencia. Integra unos 24.000 caracteres del rol con 15.000 de la skill, sin repetir |
| Subagente de UX reducido a revisor | 3 | 0,35 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | 1 rol. Define cuándo se lo llama y qué devuelve |
| Disparadores, comando, adaptador y guías | 3 | 0,35 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | Texto de inicio de sesión, 1 comando, 1 adaptador, 2 guías y changelog |
| Comparación antes y después | 3 | 1,2 | 0,5 | | | | | Los 9 casos de `evals/design/` con la forma actual y con la nueva, más 4 pantallas de prueba. La persona mira las 4 pantallas de a pares, sin saber cuál es cuál, y elige la mejor de cada par, 30 minutos |
| **Total** | **15** | **2,6** | **0,5** | — | — | | | |

Sin contraste con horas reales de tareas parecidas: este repositorio no está conectado a factory.

## Verification

| Scenario | Level | Harness | Artifact | Status |
|----------|-------|---------|----------|--------|
| La skill de diseño tiene menos de 500 líneas y sus referencias existen | unit | node:test | tests/catalog.test.js | planned |
| El texto de inicio de sesión y el comando piden la skill para diseñar y el subagente para revisar | unit | node:test | tests/baseline.test.js | planned |
| Los 9 casos de diseño puntúan igual o mejor que antes | integration | evals/design | evals/design/ | planned |
| Las pantallas nuevas son iguales o mejores que las anteriores | manual | none | Ver Human test | planned |

## Human test

### Las pantallas nuevas son iguales o mejores que las anteriores
- **Setup:** cuatro pares de capturas que prepara el agente, con la forma actual y la nueva mezcladas y sin rótulo.
- **Steps:**
  1. Mirar cada par y elegir la mejor, o marcar empate.
  2. Anotar en una línea el motivo.
  3. Pedirle al agente que revele cuál era cada una.
- **Expected:** la forma nueva gana o empata en al menos tres de los cuatro pares. Con menos, el cambio se deshace.

## Changes

- 2026-12-22: plan aprobado por Julio.
- 2026-12-22: por el criterio de núcleo mínimo, el agente ya diseña con la skill y el rol de UX queda para revisar y para el sistema visual. La skill no creció: suma criterio del rol solo si la comparación de pantallas muestra que hace falta. Esa comparación sigue pendiente.
