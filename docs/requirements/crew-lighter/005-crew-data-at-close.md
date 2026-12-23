# 005 — Dato de crew al cerrar una actividad

- **Status:** Ready
- **Plan:** crew-lighter ([README](README.md))
- **Date:** 2026-12-22
- **Author role:** CREW, con SYS (contrato con factory) y ANA (campos)
- **Branch:** main (the plugin ships from main; no feature branch)
- **Depends on:** [UX como skill](004-ux-as-skill.md), para medir el crew ya corregido; y «Dato de crew por actividad cerrada», en `C:\w\bg\factory\docs\requirements\crew-measurement\001-measurement-data-model.md`, que recibe el dato

## Context

Factory ya guarda casi todo lo necesario para saber cómo rinde el trabajo con crew: las horas estimadas y reales de persona y de IA de cada actividad, y si se reabrió y por qué. Le falta saber con qué se hizo cada una: qué versión de crew, qué modelo, y qué roles y skills. Sin eso no se puede comparar una versión con otra.

El plugin conoce esos tres datos mientras la sesión trabaja, y ya sabe qué actividad declaró la sesión y cuándo se cierra. Este requerimiento los envía a factory en ese momento. Los arma el plugin, sin intervención del agente, para que nada dependa de que el modelo se describa a sí mismo.

El equipo ya está al tanto de la medición, según informó Julio el 2026-12-21. Por eso no hay una activación aparte: el dato viaja con la misma conexión a factory que ya usa la captura de horas, y quien desconecta su máquina deja de enviarlo.

## Goal

- Al cerrar una actividad de factory, el plugin envía cuatro cosas: la actividad, la versión de crew, el identificador del modelo, y los roles y skills de crew usados.
- El modelo viaja con su versión, para distinguir Opus 5.5 de Opus 5.6.
- Un nombre que no es del catálogo de crew viaja como `other`. El envío no lleva texto libre, rutas ni contenido de la conversación.
- Si factory todavía no recibe este dato, el plugin lo descarta y la captura de horas sigue igual.
- Reabrir y volver a cerrar una actividad actualiza su dato.

## Areas to investigate

- **De dónde sale el modelo.** Ningún gancho del plugin lo lee hoy. Hay dos fuentes posibles: lo que recibe el gancho de inicio de sesión, o el último mensaje de la transcripción, que el plugin ya consulta. Se comprueba antes de programar, también en Codex.
- **Actividades trabajadas en varias sesiones.** Se decide si alcanza con lo usado en la sesión que cierra o si se acumula en la máquina, junto a la cola de intervalos.
- **El registro local de uso del catálogo** es optativo y propio de cada máquina. Sigue como está.

## Expected deliverable

- Acumulación de lo usado por actividad y envío al cierre (dos módulos en `hooks/lib/`), sobre el cliente de red y la cola que ya usa la captura.
- Tests, guías de factory y de métricas en inglés y español, y changelog. Las guías dicen en prosa qué se envía y cuándo.

## Estimation

| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |
|-----------|-----------------|------------------|----------------------|---------|----------|--------------|-----------------|-------|
| Roles y skills acumulados por actividad | 4 | 0,3 | 0 | | | | | 1 archivo nuevo y 2 que cambian (estado de sesión, declaración de ganchos) |
| Versión de crew y modelo resueltos | 2 | 0,3 | 0 | | | | | 1 función con dos fuentes para el modelo. Incluye comprobar qué entrega cada programa |
| Cierre detectado y dato enviado | 4 | 0,5 | 0 | | | | | 1 archivo nuevo y 2 que cambian (gancho de captura, cola). Dos respuestas con comportamiento propio: factory sin la ruta y token rechazado |
| Tests | 3 | 0,4 | 0 | | | | | 2 archivos, con un servidor falso |
| Guías y changelog | 2 | 0,25 | 0 | | | | | 4 documentos y changelog |
| Circuito completo contra factory en local | 1 | 0,3 | 0,5 | | | | | La persona cierra dos actividades desde una sesión contra factory local y mira el dato guardado, 30 minutos con la preparación |
| **Total** | **16** | **2,05** | **0,5** | — | — | | | |

Sin contraste con horas reales de tareas parecidas: este repositorio no está conectado a factory.

## Verification

| Scenario | Level | Harness | Artifact | Status |
|----------|-------|---------|----------|--------|
| Cerrar una actividad declarada envía versión, modelo, roles y skills | integration | node:test con servidor falso | tests/crew-data.test.js | planned |
| Un nombre fuera del catálogo viaja como `other` y no viaja texto libre | unit | node:test | tests/crew-data.test.js | planned |
| Factory sin la ruta: el dato se descarta y las horas llegan igual | integration | node:test con servidor falso | tests/crew-data.test.js | planned |
| Reabrir y volver a cerrar envía el dato actualizado | integration | node:test con servidor falso | tests/crew-data.test.js | planned |
| Circuito completo contra factory en local | manual | none | Ver Human test | planned |

## Human test

### Circuito completo contra factory en local
- **Setup:** factory corriendo en local con «Dato de crew por actividad cerrada» aplicado; un repositorio de prueba vinculado a ese factory; una cuenta de prueba de las semillas, conectada con `/crew:factory login`.
- **Steps:**
  1. Abrir una sesión, declarar una actividad, cargar la skill de diseño y cerrar la actividad.
  2. Mirar en la base local el dato de esa actividad.
  3. Reabrirla, usar el rol de seguridad y cerrarla de nuevo.
- **Expected:** después del paso 1 hay un dato con la versión instalada, el modelo con su versión y la skill de diseño. Después del paso 3 sigue habiendo uno solo, actualizado. Las horas de la sesión llegaron en los dos casos.

## Changes

- 2026-12-22: plan aprobado por Julio.
- 2026-12-22: el tiempo de la IA y el de la persona es el dato principal que Julio pidió asegurar. Su captura no cambió con el recorte y ahora cubre también [Antigravity](006-antigravity.md).
