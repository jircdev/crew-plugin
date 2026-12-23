# 006 — Crew en Antigravity, con el tiempo de la IA y de la persona

- **Status:** In progress
- **Plan:** crew-lighter ([README](README.md))
- **Date:** 2026-12-22
- **Author role:** CREW, con SYS (contrato de los ganchos)
- **Branch:** main (the plugin ships from main; no feature branch)
- **Depends on:** [Roles sin texto repetido](002-lighter-roles.md)

## Context

El equipo también trabaja con los modelos más altos de Gemini, y crew no se instalaba en ninguna herramienta de Google. Sin crew ahí, los planes salen sin el estándar común y factory no recibe el tiempo de esas sesiones.

Lo principal que Julio pidió asegurar (2026-12-22) es el registro de dos tiempos: el que le toma a la IA hacer las cosas y el de la persona que interviene. En Claude Code ya se captura con ganchos, que son programas que se ejecutan solos cuando empieza una sesión, cuando la persona escribe y cuando el agente termina. Antigravity, la herramienta de Google para trabajar con agentes, también tiene ganchos, con otros nombres.

El proyecto de Google Cloud para esto ya existe: «Antigravity equipo» (`bg-antigravity-equipo`), con la API de modelos habilitada. El 2026-12-22 respondió para Gemini 4 Neon, el modelo más alto.

## Goal

- Crew se instala en Antigravity con sus oficios, sus roles y su texto de inicio.
- En un repositorio conectado a factory, una sesión de Antigravity registra el tiempo de la IA y el de la persona con las mismas reglas que una de Claude Code.
- La evaluación de entrega corre con los modelos de Google, con y sin crew, y se compara con la de Claude.

## Areas to investigate

- **El nombre de las herramientas de factory en Antigravity.** Lo demás que manda cada gancho ya se vio en una sesión real. Falta una con factory conectado, para confirmar que declarar una actividad mueve el tiempo a ella.
- **El registro de la conversación.** Su formato no está documentado. Sin él, un silencio dentro de un turno cuenta como tiempo de la IA y falta sumar el tiempo de lectura.

## Expected deliverable

- Generador del plugin, adaptador de los ganchos y agente de evaluación para Antigravity.
- Guía de instalación con lo que funciona distinto.
- Resultado de la evaluación archivado en `evals/delivery/results/`.

## Estimation

| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |
|-----------|-----------------|------------------|----------------------|---------|----------|--------------|-----------------|-------|
| Plugin generado para Antigravity | 4 | 0,2 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:30:05-03:00 | — | — | 1 script. Copia 5 skills y 17 roles, y arma manifiesto, regla y ganchos. Lo revisa el validador de Antigravity |
| Tiempo de IA y de persona capturado | 5 | 0,3 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:30:05-03:00 | — | — | 1 adaptador para 4 eventos y 3 tests con reloj falso. Reusa las reglas y la cola de la captura actual |
| Evaluación con los modelos de Google | 4 | 1,5 | 0,1 | | | | | 1 agente de evaluación y 42 sesiones. La persona autoriza el acceso de Antigravity a su cuenta en el navegador, 5 minutos |
| Captura comprobada en una sesión real | 1 | 0,2 | 0,25 | | | | | La persona trabaja una tarea corta en Antigravity contra factory local y mira sus dos tiempos, 15 minutos |
| **Total** | **14** | **2,2** | **0,35** | — | — | | | |

Sin contraste con horas reales de tareas parecidas: este repositorio no está conectado a factory.

## Verification

| Scenario | Level | Harness | Artifact | Status |
|----------|-------|---------|----------|--------|
| El tiempo de la IA va del primer llamado al modelo al fin del turno, y el de la persona entre turnos | unit | node:test | tests/antigravity.test.js | passing |
| Un turno interrumpido no suma las horas hasta el siguiente | unit | node:test | tests/antigravity.test.js | passing |
| El plugin generado pasa el validador de Antigravity | integration | `agy plugin validate` | scripts/package-antigravity.js | passing |
| Los modelos de Google completan las tareas con y sin crew | integration | evals/delivery | evals/delivery/results/ | passing |
| Una sesión real de dos turnos deja los dos tiempos en la cola de envío, asociados al requerimiento editado | integration | `agy` con una carpeta de crew de prueba | hooks/antigravity.js | passing |
| Una sesión real registra los dos tiempos en factory | manual | none | Ver Human test | planned |

## Human test

### Una sesión real registra los dos tiempos en factory
- **Setup:** Antigravity con crew instalado, un repositorio conectado a factory local y la máquina con sesión iniciada en factory.
- **Steps:**
  1. Pedir en Antigravity una tarea corta y decirle a qué actividad pertenece.
  2. Leer la respuesta, esperar dos minutos y pedir un ajuste.
  3. Abrir Mis horas en factory local.
- **Expected:** la actividad muestra el tiempo de la IA de los dos turnos y unos dos minutos de la persona entre ellos.

## Changes

- 2026-12-22: pedido por Julio al aprobar el núcleo mínimo.
- 2026-12-23: 42 sesiones con Gemini 4 Neon en nivel alto, archivadas en `evals/delivery/results/`. Con crew cumplió las 108 comprobaciones y sin crew 107.
- 2026-12-22: comprobado en vivo con Gemini 4 Neon: 36 segundos de IA, 28 de la persona y 10 de IA en dos turnos. La sesión real mostró tres diferencias con lo escrito desde la documentación, ya corregidas: el nombre del dato con la ruta del archivo, los tokens de caché informados aparte y los totales acumulados al retomar una conversación.
