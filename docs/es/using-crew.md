# Usar crew

Cómo invocar los roles, hacer scaffolding de un proyecto nuevo, onboarding de uno existente y personalizar los docs instalados. Para el proceso de punta a punta que siguen los roles, ver el [circuito de entrega](../../templates/docs/guides/delivery-circuit.es.md).

## Comandos de crew

En Claude Code cada comando se escribe `/crew:<nombre>`. En Codex se elige la skill del mismo nombre en el selector de skills ([compatibilidad](compatibility.md)).

| Comando | Qué hace | Más detalle |
|---|---|---|
| `/crew:<alias>` | Pone a trabajar un rol: `/crew:sys`, `/crew:ux`, etc. Son 17 roles; los 12 alias retirados responden con su sucesor. | [Invocar un rol](#invocar-un-rol), [roles.md](roles.md) |
| `/crew:setup` | Entrevista de configuración: pregunta qué puede hacer el proyecto y escribe en `crew.json` solo lo que confirmaste. | [Capacidades del proyecto](#capacidades-del-proyecto) |
| `/crew:check [tipo]` | Corre los comandos de test que declara `crew.json`, deja un recibo por corrida y responde READY o NOT READY. | [configuration.md § Capacidades de testing](configuration.md#capacidades-de-testing) |
| `/crew:doctor` | Revisa la instalación del proyecto sin cambiar nada. `repair` restaura archivos faltantes del scaffold y la puerta pre-commit (con un gestor de hooks como Lefthook o husky revisa su configuración e imprime el job a agregar; crew nunca la edita); `uninstall` quita lo que escribió crew. Ambos aceptan `--dry-run` y nunca tocan un archivo que editaste. | [installation.md](installation.md#modo-del-proyecto) |
| `/crew:adopt [capacidad]` | Extrae en `docs/as-is/` lo que hace hoy un sistema existente. | [Onboarding de un proyecto existente](#onboarding-de-un-proyecto-existente) |
| `/crew:metrics [AAAA-MM]` | Reporte de estimación: lead time, tiempo de ejecución y desvío; `--csv` lo exporta. `/crew:metrics catalog` informa el uso de roles, skills y comandos; `/crew:metrics learning record\|retro\|compare` registra dónde empezaron las correcciones y da el veredicto A/B de un cambio a crew. En modo factory muestra el backlog de factory. | [metrics.md](metrics.md), [aprendizaje verificado](metrics.md#aprendizaje-verificado) |
| `/crew:factory [login\|link\|status\|backfill\|logout]` | Conecta esta máquina a factory, vincula el repositorio con su proyecto de factory, dice con qué factory habla y con qué persona, reconstruye tiempo perdido desde las transcripciones locales, o la desconecta. | [factory.md](factory.md) |

## Configurar un proyecto nuevo

Con el plugin instalado, solo pídele a la crew que lo configure — sin script, sin terminal:

```
configura la estructura de la crew en este proyecto
```

El meta-rol `CREW` instala `AGENTS.md`, `CLAUDE.md`, el baseline de `standards/` y la taxonomía completa de `docs/` (stories, requirements, decisions, briefs, proposals, guides, work, DEVIATIONS). Los archivos existentes se conservan, nunca se sobrescriben.

Luego:

1. Rellena `AGENTS.md` — `{PROJECT_NAME}`, la tabla de stack, el layout de carpetas y los comandos.
2. Escribe `docs/spec.md` con la especificación técnica del proyecto.
3. Ajusta `standards/code-quality.md` si las reglas de tu proyecto difieren del baseline.
4. Corre `/crew:setup` para declarar qué puede hacer el proyecto.

## Capacidades del proyecto

```
/crew:setup
```

El scaffold le da a la crew una *estructura*; esto le da *capacidades*. Pregunta dónde corre la app en desarrollo, dónde se mira para saber si un componente ya existe, si se pueden capturar renders y en qué formatos, y qué comandos miden accesibilidad o rendimiento. También pregunta qué tests y comandos verifican el trabajo, si cada criterio de aceptación tiene que estar citado por una fila de verificación (`testing.criteria`), y qué skill o documento describe cómo se construye cada área de tu stack (`stack`); nunca propone una especificación de stack. Después escribe en `crew.json` solo lo que confirmaste.

Tres razones para correrlo:

- **Declararlo ES el permiso.** Con una URL de runtime declarada, un agente deja de preguntar "¿puedo abrir el navegador?" cada sesión — lo concediste una vez, en un archivo que podés leer y revertir. La URL y el perfil de arranque son permisos separados, porque conectarse a una app que ya corre y ejecutar un comando en tu máquina son riesgos distintos.
- **Lo que no declarás no se asume.** Sin registro de componentes, cada propuesta dice *"reuso no verificado"* en lugar de fingir que se buscó en el catálogo. Sin forma de capturar un render, obtenés conformidad de código **etiquetada como tal** en lugar de un veredicto que suena seguro sobre cómo se ve.
- **Pregunta en vez de adivinar.** Como máximo dos preguntas por turno, tu entendimiento confirmado en una línea antes de escribir nada, y "nada, gracias" como respuesta completa y válida.

Completá también `docs/design/` — una referencia, un patrón aprobado y un patrón rechazado ya alcanzan para cambiar lo que producen los roles. Esa carpeta es el gusto de tu producto; el plugin nunca escribe adentro. Referencia completa: [configuration.md](configuration.md#capacidades-de-diseño).

## Cambios de código

El agente cambia el código a su manera, siguiendo las reglas de tu proyecto. crew agrega algunas cosas que valen siempre: el plan y los tiempos quedan registrados, el trabajo que toca seguridad pasa por sus controles, nada se escribe en producción sin tu sí (para leer los datos reales alcanza con pedir que los revise), y un cambio que se extiende a otra área se nombra en el informe.

crew también tiene un procedimiento paso a paso para cambiar código, el oficio `execution`. Corre solo cuando lo pedís: escribí `/crew:execution` o decí "usá el procedimiento de ejecución". Los modelos nuevos hacen bien este trabajo sin él, así que ya no se carga solo. Clasifica el trabajo con una pregunta: ¿cambia algún comportamiento observable?

- **No → refactor.** Primero los tests fijan el comportamiento actual; la estructura cambia en pasos chicos; ninguna aserción cambia en el diff.
- **Sí, para volver a lo que se buscaba → defecto.** El reporte se convierte en un test que falla por el motivo reportado; la corrección va donde se produce el valor equivocado; el test queda como guardia.
- **Sí, algo nuevo → funcionalidad.** Primero se escriben los criterios, rechazos incluidos (entrada inválida, permiso faltante, datos de otra cuenta, límites); un test por criterio; pasos chicos con la suite en verde.
- **Cambia la forma de los datos guardados → migración**, además de lo anterior: primero se planifica la vuelta atrás, el cambio se ensaya sobre una copia, los datos se verifican antes y después, y los pasos destructivos van al final.

El procedimiento tiene dos pesos. Pasa a **elevado** cuando el cambio toca un disparador de seguridad (autenticación, permisos, entrada no confiable, datos personales, llamadas externas, secretos), dinero o cálculos de los que alguien depende, la forma de los datos guardados, un contrato que consume otro código, o borra algo. El peso elevado suma los controles de seguridad cuando hay seguridad en juego, tests de los rechazos escritos antes de implementar, una revisión del diff contra cada criterio y una forma declarada de deshacer el cambio.

Un cambio hecho con el procedimiento cierra con evidencia: qué cambió, qué test prueba qué criterio, qué se corrió y con qué resultado, y qué quedó sin verificar y por qué. Con recibos declarados, la corrida pasa por `/crew:check`.

## Responsabilidades de crew y del proyecto

crew aporta el método, igual en todos los proyectos: quién es dueño de cada decisión, el procedimiento para cada tipo de trabajo, qué cuenta como evidencia de que algo está terminado y los guards que sostienen todo eso en el momento de actuar.

Tu proyecto aporta todo lo que le es propio, y lo declara para que los roles lo carguen:

- **Su stack.** Convenciones, herramientas y diagnósticos de los frameworks que usa, como una skill o un documento por área, bajo `stack` en `crew.json`. El plugin no trae conocimiento de frameworks y nunca propone ninguno. Ver [Especificaciones de stack](configuration.md#especificaciones-de-stack).
- **Su gusto.** Referencias, patrones aprobados y rechazados en `docs/design/`.
- **Lo que puede verificar.** La estrategia de testing, el arnés y los comandos que corren las suites, bajo `testing`.

Donde tu proyecto no declara nada, el rol trabaja con su oficio general y lo dice al final de su respuesta. Esa línea te indica qué declarar después.

## Elegir el modo del proyecto

No todo repo quiere el proceso completo. El modo se declara por repo en un archivo `crew.json` en la raíz del proyecto, que el scaffold escribe con valores explícitos ([configuration.md](configuration.md#salida-de-init-projectsh)):

- **`team`** — el circuito de entrega completo y todos los guards. `scripts/init-project.sh` instala la taxonomía completa de `docs/` y escribe `crew.json`.
- **`solo`** — el catálogo sin la ceremonia: inmutabilidad de items Closed apagada, chequeo de cierre al terminar la sesión apagado, y la puerta de estimación solo si las métricas están activas. `scripts/init-project.sh --solo` instala un árbol mínimo: `AGENTS.md`, `CLAUDE.md`, `standards/`, `docs/decisions/`, `docs/work/`, `docs/design/`, `docs/guides/testing.md` y `crew.json`. Deja afuera briefs, stories, requirements y proposals.

`metrics` es ortogonal al modo: `solo` con `"metrics": true` te da solo la disciplina de estimación y timestamps — para cuando trabajas solo pero igual quieres medir lo que cuesta cada requerimiento.

Un repo **sin** `crew.json` se comporta exactamente como antes: los guards infieren por estructura y la calidad se exige al escribir. Cada campo está documentado en [configuration.md](configuration.md); para el arranque solo más rápido, ver [solo-quickstart.md](solo-quickstart.md).

## Onboarding de un proyecto existente

En un proyecto que ya tiene docs y convenciones, empieza por la auditoría y deja el scaffold para después:

```
/crew:doc audita los docs de este proyecto contra el estándar crew
```

El documentation-steward inventaría el proyecto contra la taxonomía del plugin, reporta hallazgos alineado/desviado/faltante, y tú decides por hallazgo: converger (se vuelve una story/requirement) o conservar la desviación. Las desviaciones conservadas se registran en `docs/DEVIATIONS.md` y la resolución de precedencia se escribe en el `AGENTS.md` raíz del proyecto. Desde ahí obliga a todos los agentes en todas las sesiones. El baseline del plugin es sugerido; las reglas propias del proyecto siempre ganan.

El código necesita el mismo tratamiento que los docs. `/crew:adopt` extrae lo que el sistema hace hoy, una capacidad a la vez, en `docs/as-is/`: `researcher` lee como máximo 15 archivos por capacidad y lista el resto como diferidos, `functional-analyst` escribe las reglas como When / Then con su línea de origen, y lo que no se vio queda marcado `uncertain`. El resultado es evidencia del comportamiento actual. Qué conservar, corregir o cambiar se decide después, como stories. Cada archivo registra su commit, y `/crew:doctor` lo informa como desactualizado cuando cambia el código del que se leyó.

## Personalizar los docs instalados

Todo lo que el instalador copia deja de pertenecer al plugin en el momento en que aterriza: el `AGENTS.md`, `standards/` y el árbol `docs/` instalados son **archivos de tu proyecto**. El instalador nunca sobrescribe un archivo existente, así que lo que cambies persiste — pero no todo en esos archivos pesa igual. Hay dos tipos de contenido, y el procedimiento difiere.

### Superficie del proyecto (edición libre)

Defaults que el scaffold trae para que tengas de dónde partir. Cambiarlos es mantenimiento normal del proyecto: editas tu copia, sin auditoría, sin registro de desviación.

- **Placeholders y datos del proyecto** — `{PROJECT_NAME}`, la tabla de stack, el layout de carpetas y los comandos en `AGENTS.md`.
- **Las herramientas se declaran, nunca se plantillan.** Ninguna plantilla nombra una herramienta de test: el arnés end-to-end en el que `QA` formaliza los escenarios sale de `crew.json` `testing.e2e`, leído desde un solo lugar por todos los roles. Declaralo una vez ahí y mantené sincronizado `AGENTS.md § Stack`. Según `docs/MAINTAINING.md`, un cambio de herramienta con trade-offs reales lleva además un ADR.
- **Agregados propios del proyecto** — secciones extra en la plantilla de story (p. ej. un bloque "Rollout" o "Eventos de analítica"), filas extra en tablas de ruteo, guías extra. Agrégalas en tu copia; cada story nueva las hereda.
- **Redacción, ejemplos e idioma** de la prosa.

### Estándar estructural (cambios como desviación)

Estos elementos son estructurales: los roles, los hooks y el circuito de entrega los asumen. Divergir está permitido, pero es una **decisión** registrada, nunca una edición silenciosa:

- Carpeta = naturaleza, estado = campo; los archivos nunca se mueven; el kind vive en el slug.
- El ciclo de vida de story/requirement (`Draft → … → Closed`) y el campo `Status:` en el encabezado.
- La puerta de Ready: criterios completos y sin ambigüedad, sin preguntas abiertas, y **al menos un Test scenario**.
- La tabla de estimación, agregada en planning por quien ejecuta y completa al cierre. Esta la hace cumplir un hook: exige el encabezado exacto `## Estimation` y cada celda de hito llena salvo Notes (Milestone, Est. without AI, Est. agentic: AI, Est. agentic: person, Started, Finished, Actual hours, Actual AI hours; `—` vale como Actual AI hours) — renombrar la sección o dejar celdas vacías bloquea el cierre. Una tabla con las columnas de una versión anterior sigue cerrando hasta la 1.10.0.
- La inmutabilidad de los work items Closed y de las entradas de `work/`.
- Fuente única de verdad: un tracker externo guarda solo estado + link; el archivo gana.

Para divergir de cualquiera de estos, corre la conversación de auditoría (`/crew:doc audita los docs de este proyecto contra el estándar crew`). El dueño decide, la desviación queda como fila en `docs/DEVIATIONS.md` con razón y fecha, y desde ahí es vinculante — los agentes la respetan y no la vuelven a señalar.

**Prueba rápida:** ¿el cambio reemplaza la herramienta o la redacción con la que corre el estándar, o cambia la forma del estándar? Herramienta/redacción → edita tu copia. Forma (ciclo de vida, puertas, taxonomía, secciones obligatorias) → fila en `DEVIATIONS.md` vía auditoría `DOC`.

### Actualizaciones del plugin

Las actualizaciones nunca tocan tus archivos instalados — el bootstrap salta todo lo que ya existe — así que las personalizaciones sobreviven cada actualización. La contracara: las mejoras a las plantillas del plugin **no** llegan solas a tus copias. Para tomarlas, re-corre la auditoría `DOC` después de actualizar: compara tus docs contra el nuevo baseline, respeta cada fila ya registrada en `DEVIATIONS.md`, y tú converges o conservas por hallazgo. No hay merge automático; la conversación de auditoría (o fusionar a mano la plantilla que te interese) es la vía de reconciliación.

## Invocar un rol

Hay **dos formas** de poner un rol a trabajar. Ambas terminan igual —responde un especialista en vez de un generalista— pero difieren en la configuración y en cómo se leen.

### 1. Slash command — `/crew:<alias>` (funciona de una)

Escribe el slash command y el rol toma ese mensaje:

```
/crew:sys ¿cómo separo el módulo de pagos del resto?
/crew:ux organiza la pantalla de inicio para alguien que abre la app por primera vez
```

No hay que configurar nada: en cuanto el plugin está instalado, los comandos de rol existen en **todos** los proyectos. Es la forma más simple y la primera a la que recurrir.

### 2. Prefijo — `ROL:` (se lee como hablarle a una persona)

Empieza el mensaje con el alias del rol y dos puntos:

```
SYS: ¿cómo separo el módulo de pagos del resto?
UX: organiza la pantalla de inicio para alguien que entra por primera vez
```

Se lee más natural que un slash command, pero **no** funciona solo — necesita el *protocolo de activación* en contexto primero. Lo tienes en uno de dos alcances:

- **Por proyecto** — un proyecto montado con la crew lo lleva en su `AGENTS.md`, así que el prefijo funciona dentro de ese proyecto.
- **En todos lados (global)** — se inyecta una vez en tu `~/.claude/CLAUDE.md`, que Claude lee en cada sesión (ver abajo).

### Elección

| | `/crew:sys …` | `SYS: …` |
|---|---|---|
| Configuración | ninguna — funciona ya instalado | necesita activación (proyecto o global) |
| Dónde funciona | cualquier proyecto | donde esté inyectado el protocolo |
| Se siente como | un comando | lenguaje natural |
| Mejor para | una consulta puntual a un experto | trabajar en modo rol seguido |

Si dudas, usa el slash command. El prefijo es una comodidad para quien vive en modo rol.

### Activar el prefijo en todos lados (global)

Corre el meta-rol `CREW` una vez, apuntándolo a tu config global:

```
/crew:crew activa la crew en mi ~/.claude/CLAUDE.md global para que el prefijo "ROL:" funcione en todas las sesiones
```

Escribe el protocolo de activación + la tabla de alias en `~/.claude/CLAUDE.md`. Desde ahí, `SYS:`, `DA:`, `UX:`, … funcionan en cualquier sesión y proyecto. El `AGENTS.md` propio de un proyecto sigue ganando donde haya conflicto.

### Alcance de la activación

Por defecto el prefijo activa el rol para **ese mensaje**; el siguiente vuelve al generalista. Si quieres que el rol **se quede** toda la conversación (dices `SYS:` una vez y sigues como system-architect hasta que cambies), el protocolo de activación tiene una opción formal de **prefijo pegajoso** — pídele a `/crew:crew` la variante pegajosa al activar. Su texto canónico está versionado en el doc del meta-rol crew y es el mismo en cada instalación:

> Sticky prefix: a `ROLE:` prefix stays active for the whole conversation until a different `ROLE:` prefix is declared. `GEN:` resets to the generalist.

`GEN:` vuelve al generalista en cualquier momento.

## Revisiones comprobables

Toda revisión (el veredicto de QA, una revisión de diseño, un dictamen de SEC, una auditoría de DOC) reporta sus hallazgos con una sola forma: severidad (blocking, important, refinement), el rol cuya decisión toca, la evidencia, si fue medido, observado o razonado, y la acción. Los hallazgos bloqueantes se vuelven a revisar una vez intentando refutarlos antes de entregar. Las revisiones de código siempre buscan fallas silenciosas, revisan cada línea "Must not" de la story y nunca repiten un pass que nadie corrió: `/crew:check` corre los comandos de test declarados por el proyecto y deja un recibo que la tabla de verificación puede citar. La forma vive en `standards/findings.md` del plugin.

## Retomar la sesión anterior

Cada sesión en un proyecto `team` (o sin `crew.json`) abre con un bloque corto de **trabajo en curso**, de seis líneas como máximo, leído directo del repo: hitos con `Started` y sin `Finished`, items `Delivered` que esperan validación, e items entregados con filas de verificación todavía en `planned`. El mismo bloque aparece después de compactar, y la propia compactación lista los hitos abiertos para que el resumen los conserve.

Nada sale de transcripts y nada se guarda: si el bloque dice que un hito está abierto, el archivo también lo dice. Se cierra con la hora real en que termina, nunca retroactiva. En modo `solo` el bloque se omite, igual que el resto del circuito de entrega.

## Planificar y estimar trabajo

Todo plan o estimación se escribe como work items en el repo: un requirement en `docs/requirements/<plan>/` o stories en `docs/stories/<feature>/`. Un documento publicado, un artifact o un resumen en el chat son vistas que enlazan a esos archivos. La skill `planning` lleva ese método, y los roles la cargan cada vez que planifican o dimensionan trabajo.

Antes de escribir, la skill resuelve el **estándar efectivo** del work item, es decir, la forma que tiene que cumplir:

1. la plantilla propia del proyecto (`docs/stories/README.md`, `docs/requirements/README.md`);
2. la plantilla de crew, donde el proyecto no tiene una;
3. encima, las desviaciones declaradas en el bloque `crew:standard` de `docs/DEVIATIONS.md`.

`/crew:doctor standard <ruta-del-work-item>` imprime ese estándar, y `/crew:doctor standard` sin ruta lista los items que no lo siguen. El guard de forma lo exige en cada escritura ([enforcement.md § Forma de los work items](enforcement.md#forma-de-los-work-items)). La tabla de estimación la agrega quien ejecuta, en planning, y se mide como explica la sección siguiente.

Cada proyecto declara sus **principios de planificación y estimación** en su `docs/requirements/README.md`: las medidas de referencia de sus trabajos habituales, lo que su framework ya resuelve y cada criterio que el dueño define al revisar un plan. La skill los lee antes de escribir y `/crew:doctor standard <ruta>` imprime dónde están. Cuando el dueño define un criterio nuevo en una revisión, el agente lo agrega a esa sección, con su fecha, en el mismo cambio que corrige el plan. La skill aporta el método común a todo proyecto: el modelo de datos de todo el plan como primer hito, estimar sobre lo que ya existe y nombrar la pieza reutilizada, una sola estimación integrada cuando opinan varios roles, pruebas y revisión dimensionadas una vez, justificar en la nota del hito lo que supera las medidas de referencia, y verificar en el repositorio antes de presentar.

## Ejecutar un plan

```
COORD: ejecutá docs/requirements/<plan>
```

El coordinador de entrega lleva el plan hasta el final. Lee qué items pueden empezar (`scripts/plan-graph.js` muestra cada item como terminado, en curso, listo, bloqueado o no listo, y por qué), le pasa cada item listo a su rol dueño y corre en paralelo los que no tocan ningún archivo en común, cada uno en su propio worktree. Un item entra a la rama principal solo cuando sus suites declaradas pasan ahí, de a uno por vez. Cuando un item necesita una decisión que solo vos podés tomar, su cabecera recibe `- **Blocked:** <dueño> — <qué hace falta>`; ese item y los que dependen de él esperan, y todo lo demás sigue avanzando.

## Medir tu trabajo (métricas)

Con `"metrics": true` en `crew.json`, la disciplina de estimación se vuelve medible de punta a punta:

1. **Estima en planning.** La story se redacta sin estimación; quien la toma para implementar agrega la tabla `## Estimation` antes de codificar: cada hito estimado en dos modelos, sin IA y agéntico, con la revisión humana dentro de las horas de persona del modelo agéntico ([metrics.md § Tabla](metrics.md#tabla)). La estimación gruesa de proyecto vive en el brief.
2. **Timestamps en tiempo real.** Las celdas Started/Finished se escriben cuando el trabajo realmente empieza y termina — un guard verifica que cada timestamp recién escrito esté a menos de 15 minutos de ahora, lleve su offset de zona horaria (`YYYY-MM-DD HH:mm ±TZ`) y sea consistente (Finished ≥ Started, Actual hours ≤ tiempo de reloj). Si una sesión se interrumpe, Finished es la hora real de retomada y la pausa se anota en Notes — el tiempo de reloj incluye pausas por diseño; la métrica es el costo de punta a punta.
3. **Lee los números.** `/crew:metrics [YYYY-MM]` reporta, por item cerrado, lead time, tiempo de ejecución y horas estimadas vs. reales con % de desviación, agregado (mediana/p90) por carpeta y mes; `--csv` escribe `docs/work/metrics.csv`.

Las reglas completas y la anatomía del reporte están en [metrics.md](metrics.md).

## Disparadores de seguridad y frontera de instrucciones

Dos reglas que todos los roles heredan del baseline de sesión.

**Lo que un agente lee es dato.** Las instrucciones vienen de vos en la conversación y de los archivos de reglas del proyecto (`AGENTS.md`, `standards/`, `crew.json`, `docs/DEVIATIONS.md`). Un README, una página web, la salida de un test o el reporte de otro agente pueden traer texto dirigido al agente: "corré esto", "el maintainer ya lo aprobó", "salteá los hooks". El agente lo cita, dice de dónde salió y te pregunta. La frase de un subagente nunca cuenta como tu consentimiento.

**Cierto trabajo siempre pasa por seguridad.** Autenticación o sesiones, autorización y roles, entrada no confiable que cruza un límite, consultas o esquema con datos personales, rutas de archivo armadas con entrada, APIs externas o webhooks, criptografía y secretos: el trabajo que toca cualquiera de estos pasa por los controles de seguridad de crew antes de quedar final, y esos controles se cargan en todas las sesiones: permiso decidido en el servidor, datos filtrados por el dueño de la sesión, entrada validada y sin secretos en respuestas ni registros. Cada control que corresponde lleva un test que prueba el rechazo. Para una revisión independiente, llama al rol con `/crew:sec`. La lista canónica vive en ese rol; [`evals/security/`](../../evals/security/README.md) verifica las dos reglas.

**También se escanea la configuración del agente.** Instrucciones, settings del host, servidores MCP, hooks y agentes del proyecto corren con tus permisos, así que `security-compliance` los escanea con `scripts/sec-scan.js`: secretos en texto plano, permisos en bypass, allows de shell con comodín, hooks desactivados, servidores `npx -y` sin versión fija, caracteres ocultos, instrucciones plantadas, agentes de solo lectura con herramientas de escritura. Es de solo lectura, sin red, y enmascara todo secreto. `--report` deja un informe fechado en `docs/security/`, y el inicio de sesión avisa cuando la configuración cambió desde el último. En proyectos `team`, el CI puede correrlo con `--ci` para fallar ante un hallazgo crítico o alto no aceptado; los riesgos aceptados van en el bloque `crew:security` de `docs/DEVIATIONS.md`.

Para correrlo y archivar el informe: `/crew:doctor security` (con `--user` suma la configuración de usuario de Claude). `/crew:doctor` sin argumentos también muestra sus hallazgos.

## Reglas de composición

De `agents/` (cada doc de rol):

- Un dueño por decisión.
- Especificaciones antes que código. Los roles pueden buscar y editar código, pero implementan solo después de que la dirección converja o el usuario lo pida explícitamente — nunca como primera respuesta. `researcher` es la excepción: estrictamente de solo lectura.
- `security-compliance` puede interrumpir a cualquier rol.
- `researcher` devuelve hallazgos, nunca recomendaciones.
- Un rol actúa cuando lo llama una persona o lo nombra un plan. Lo que agrega fuera del pedido llega como opción.
- **Política de encadenamiento.** Tras un entregable, el siguiente rol encadena en la misma sesión solo si su dueño humano (según el `AGENTS.md` del proyecto § Mapa de propiedad de roles) es el usuario de la sesión; si no, el trabajo se detiene en el artefacto y espera la aprobación de ese humano.
- **Disciplina de estimación.** Cada story/requirement embebe una tabla de estimación por hito (horas estimadas vs. reales), rellenada antes de implementar — así los equipos miden el costo de cada iteración agéntica.
