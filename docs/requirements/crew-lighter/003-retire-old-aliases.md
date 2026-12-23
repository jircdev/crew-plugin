# 003 — Retiro de los alias viejos

- **Status:** Delivered
- **Plan:** crew-lighter ([README](README.md))
- **Date:** 2026-12-22
- **Author role:** CREW
- **Branch:** main (the plugin ships from main; no feature branch)
- **Depends on:** [Roles sin texto repetido](002-lighter-roles.md), solo para comparar cada cambio por separado

## Context

Cuando crew pasó de 25 a 17 roles, en julio de 2026, doce comandos quedaron como carteles que redirigen al rol nuevo: `ca`, `comm`, `dx`, `infra`, `inst`, `lea`, `mod`, `perf`, `rel`, `sc`, `vis` y `web`. La regla del catálogo dice que esa redirección dura una versión. Siguen ahí muchas versiones después, y sus nombres y descripciones se cargan en cada sesión de cada proyecto.

Cada alias existe dos veces: como comando y como skill generada para Codex. En total son 24 archivos.

## Goal

- Los doce alias viejos ya no existen como comando ni como skill.
- La guía de roles conserva la tabla que dice qué rol reemplaza a cada uno, para quien recuerde el nombre anterior.
- El generador de skills para Codex y las comprobaciones de catálogo pasan sin los alias.
- La actualización avisa el cambio en las notas de migración.

## Areas to investigate

- **Comandos y skills duplicados.** Los alias vigentes también existen dos veces. Se comprueba si Claude Code carga las dos descripciones en cada sesión. Si es así, se propone aparte cómo dejar una sola sin romper Codex.
- **El archivo global de Julio.** `~/.claude/CLAUDE.md` nombra los alias retirados y afirma que un subagente no puede lanzar otro. Ese archivo es suyo: el agente le muestra las líneas a cambiar y las edita solo con su sí.

## Expected deliverable

- 24 archivos borrados y el generador ajustado.
- Guías de roles en inglés y español, nota de migración y changelog.

## Estimation

| Milestone | Est. without AI | Est. agentic: AI | Est. agentic: person | Started | Finished | Actual hours | Actual AI hours | Notes |
|-----------|-----------------|------------------|----------------------|---------|----------|--------------|-----------------|-------|
| Alias borrados y generador ajustado | 1,5 | 0,2 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | 12 comandos, 12 skills, 1 script y los tests que los nombran. Lo cubren los tests |
| Tabla de reemplazos, migración y changelog | 1,5 | 0,15 | 0 | 2026-12-22T23:23:19-03:00 | 2026-12-22T23:31:19-03:00 | — | — | 2 guías, 2 notas de migración, `migrations.json` y changelog |
| **Total** | **3** | **0,35** | **0** | — | — | — | — | |

Sin contraste con horas reales de tareas parecidas: este repositorio no está conectado a factory.

## Verification

| Scenario | Level | Harness | Artifact | Status |
|----------|-------|---------|----------|--------|
| Ningún comando ni skill lleva un alias retirado | unit | node:test | tests/catalog.test.js | passing |
| Las skills de Codex coinciden con los comandos | integration | `sync-codex.js --check` | scripts/sync-codex.js | passing |
| La guía de roles dice qué rol reemplaza a cada alias retirado | unit | node:test | tests/catalog.test.js | passing |

## Changes

- 2026-12-22: plan aprobado por Julio.
- 2026-12-22: entregado en local. Se quitó además la descripción de los 23 comandos del texto que carga cada sesión: la persona los sigue escribiendo igual. Sin nota en `migrations.json`, que se escribe al publicar la versión.
