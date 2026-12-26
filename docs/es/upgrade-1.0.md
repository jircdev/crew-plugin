# Configuración de crew 1.0

Esta guía es para un proyecto que ya usaba crew y se pasa a la 1.0. La 1.0 junta todo lo que se construyó entre la 0.26 y la 0.31; ninguna de esas versiones se publicó, así que si venías de la 0.25 o de antes, empezá por acá. Lleva unos 15 minutos por proyecto.

Para un proyecto nuevo, empezá por [installation.md](installation.md). El detalle de cada cambio está en el [CHANGELOG](../../CHANGELOG.md).

## Requisitos previos

- Node.js 22 o más, Git, y Bash para la puerta pre-commit (Git Bash en Windows).
- Claude Code o Codex. Las versiones verificadas están en [compatibility.md § Requisitos](compatibility.md#requisitos).

## 1. Actualizar el plugin

- **Claude Code:** `/plugin update crew@factory-crew` y abrí una sesión nueva.
- **Codex:** seguí [compatibility.md § Instalar en Codex](compatibility.md#instalar-en-codex).

## 2. Solo en Codex: activar los hooks

Sin este paso, Codex carga las skills de crew pero no corre **ningún** guard ni la captura de tiempo.

Abrí `/hooks` y confiá en los hooks de crew. Cada cambio en un hook pide confiar de nuevo. Codex 0.130 pedía además activar una feature: ver [compatibility.md § Instalar en Codex](compatibility.md#instalar-en-codex).

## 3. Diagnosticar el proyecto

Desde la raíz del proyecto, en el chat:

```
/crew:doctor
```

El doctor revisa `crew.json`, la puerta pre-commit, las migraciones pendientes, las excepciones vencidas y los work items que se apartan de su estándar. No cambia nada. Resolvé primero lo que marque como `blocking`.

## 4. Configurar lo nuevo

```
/crew:setup
```

La entrevista pregunta solo lo que falta y escribe solo lo que confirmás. Lo nuevo de la 1.0 que te va a ofrecer:

| Pregunta | Qué activa |
|---|---|
| ¿Un `passing` necesita un recibo de la corrida? | `testing.receipts`: el cierre exige el recibo que deja `/crew:check` |
| ¿El proyecto lleva sus tareas y su tiempo en factory? | El bloque `factory` (ver el paso 8) |
| ¿Querés un registro de lo que deciden los guards? (equipo) | `audit`: una línea por decisión en `.crew/audit.log` |
| ¿Se prohíbe medir el uso del catálogo? (equipo) | `"telemetry": false` |
| ¿Querés contar tu propio uso de roles y skills? (persona) | `.crew/local.json`, que git ignora |

Si alguna respuesta baja un control (por ejemplo, `quality` de `enforce` a `advise`), setup primero la registra en `docs/DEVIATIONS.md` con tu motivo.

## 5. Revisar tus plantillas

Las plantillas de tu proyecto (`docs/stories/README.md`, `docs/requirements/README.md`) no cambian solas. Desde la 1.0 son tu estándar: crew valida cada story y cada requirement contra ellas al escribir. Para ver qué items no las siguen, y qué les falta a cada uno:

```
/crew:doctor standard
```

Con una ruta (`/crew:doctor standard docs/requirements/<plan>/001-x.md`) muestra el estándar que se aplica a ese archivo.

Las plantillas de crew suman tres cosas que podés copiar a las tuyas si te sirven: la sección `## Must not` en las stories, y los campos opcionales `**Size:**` y `**Factory activity:**`.

**Ítems abiertos con una tabla de estimación anterior.** La 1.10.0 retiró las columnas anteriores, así que un ítem todavía abierto pasa su tabla a las nueve actuales antes de cerrar ([metrics.md § Tabla](metrics.md#tabla)). Los ítems cerrados conservan la suya.

## 6. Registrar las excepciones

`docs/DEVIATIONS.md` tiene ahora cuatro bloques. Cada línea lleva su motivo y puede llevar `owner:` y `expires:`.

| Bloque | Para qué |
|---|---|
| `crew:exempt` | Rutas exentas del límite de tamaño de archivo |
| `crew:standard` | Desvíos deliberados de la plantilla de work items |
| `crew:policy` | Controles relajados a propósito en `crew.json` o en los settings |
| `crew:security` | Riesgos aceptados del escaneo de seguridad |

El detalle está en [enforcement.md](enforcement.md).

## 7. Escanear la configuración del agente

```
/crew:doctor security
```

Revisa instrucciones, settings, servidores MCP, hooks y agentes del proyecto. No usa red, enmascara los secretos y deja un informe fechado en `docs/security/`. Hasta que exista ese informe, cada sesión lo recuerda con una línea.

## 8. Proyectos con factory

1. **Vinculá el repositorio con su proyecto:**
   ```
   /crew:factory link
   ```
   Escribe el id del proyecto en `crew.json`; commitealo para que el resto del equipo se saltee este paso.
2. **Cada persona conecta su máquina una vez:**
   ```
   /crew:factory login
   ```
   Se abre factory en el navegador para aprobar la máquina. Sin este paso no se registra nada sobre esa persona.
3. **Comprobá a qué entorno quedaste conectado:**
   ```
   /crew:factory status
   ```

El entorno por defecto es el de producción de factory. El token es uno solo por máquina, así que cambiar de entorno pide volver a correr `/crew:factory login`. El detalle está en [factory.md](factory.md).

## Cambios en el día a día

| Situación | Desde la 1.0 |
|---|---|
| Un agente corre `git commit --no-verify` | Se niega en todo proyecto con `crew.json` |
| Un agente baja `quality` o apaga hooks | Se niega en `team` con `enforce`, salvo que esté en `crew:policy` |
| Un work item no sigue su plantilla | Se avisa al escribir; se niega en `team` con `enforce` |
| Pedís un plan o una estimación | El plan se escribe primero como work items en el repo |
| Abrís una sesión | Ves los hitos abiertos y los items que esperan validación |
| Una revisión de QA o de diseño | Los hallazgos traen severidad, rol dueño y evidencia |

## Solución de problemas

- Un guard te bloqueó: el mensaje nombra la causa; [enforcement.md](enforcement.md) explica cada uno y cómo resolverlo.
- Algo no está como esperabas: `/crew:doctor`.
- Querés deshacer la instalación en un proyecto: `/crew:doctor uninstall`, primero con `--dry-run`.
