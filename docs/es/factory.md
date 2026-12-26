# Trabajar con factory: actividades y tiempo

Algunos proyectos llevan su trabajo y su tiempo en factory, el sistema de gestión de Baleares. En esos proyectos crew reparte el trabajo en dos lugares. El repositorio guarda la **especificación**: la historia o el requerimiento, con sus criterios de aceptación. Factory guarda la **actividad**: su estimación, su estado y las horas que se le dedicaron. Una línea en la cabecera de la historia une las dos. Esta página explica el circuito para las personas que trabajan en un proyecto así.

## Cambios para vos

- Dejás de completar timestamps a mano. Mientras usás Claude Code o Codex, el plugin registra en segundo plano cuándo trabajaron vos y el agente.
- Las estimaciones se cargan y se revisan en factory. Una historia se cierra cuando enlaza su actividad de factory; en este modo la tabla `## Estimation` es opcional.
- Una vez por semana revisás el tiempo que capturó el plugin y lo confirmás en factory. Solo el tiempo confirmado cuenta como trabajado.

## Configuración

Son dos pasos, los dos se escriben en el chat. El primero se hace una vez por máquina; el segundo, una vez por repositorio, y quien lo hace primero commitea el resultado para el equipo.

**1. Conectá tu máquina.**

```
/crew:factory login
```

Se abre factory en el navegador. Leés qué registra la captura, aprobás y volvés al chat. Crew recibe tu token personal y lo guarda en `~/.crew/factory-token`, que solo tu usuario puede leer, junto con la fecha en que vence y la fecha en que te conectaste. El token nunca aparece en el chat. Nunca lo pegues ahí: todo lo que se escribe en la conversación queda guardado con ella.

Conectarte es decisión tuya, y es lo que prende la captura para vos. Sin token, el plugin no registra nada sobre vos, ni siquiera localmente. Antes de prender la captura en un equipo hay que avisar formalmente a sus personas (ver la guía de seguimiento del trabajo de factory). Mientras factory no tenga registrado ese aviso, la página de aprobación muestra la captura como bloqueada y el login termina sin conectar; pedile a Gestión el aviso formal.

**2. Vinculá el repositorio con su proyecto de factory.**

```
/crew:factory link
```

Crew lee el remoto de git del repositorio y le pregunta a factory a qué proyecto pertenece. De tu máquina sale solo el proveedor y el nombre del repositorio (`owner/name` en GitHub); un usuario o token dentro del remoto se descarta antes. Lo que sigue depende de la respuesta:

- **El repositorio está en uno de tus proyectos.** Crew agrega el id del proyecto al bloque `factory` de `crew.json` y te dice qué proyecto eligió. No tenés que elegir nada.
- **Está en un proyecto del que no formás parte.** Crew lo dice sin nombrar el proyecto y te ofrece pedir acceso (`/crew:factory link --request-access`). La solicitud le llega al líder o coordinador del proyecto; cuando la aprueba, corré `link` de nuevo.
- **Ningún proyecto lo tiene todavía.** El agente muestra los proyectos en los que participás y le decís para cuál trabaja este repositorio. Factory registra entonces el repositorio en ese proyecto, si podés gestionar sus recursos técnicos, para que el `link` de la próxima persona lo encuentre solo. Si tenés permiso para crear proyectos, el agente también te ofrece crear uno nuevo (`--create`): te pide el cliente y confirma el nombre antes de crearlo.
- **El repositorio no tiene remoto.** Elegís a mano entre tus proyectos.

El agente pregunta antes de escribir, porque `crew.json` es compartido por todo el equipo. Commiteá `crew.json` para que el resto se saltee este paso. El repositorio necesita un `crew.json` antes; si no lo tiene, corré `/crew:setup`.

```json
{ "factory": { "projectId": "3f0c9a52-…" } }
```

**El entorno por defecto es el de producción de factory,** así que un repositorio que trabaja ahí no necesita `environment` en `crew.json`. Para trabajar contra el de desarrollo, poné `CREW_FACTORY_ENV=dev` en tu máquina antes del login; agregá `--set-environment` solo cuando todo el equipo deba usarlo, para que `crew.json` reciba `"environment": "dev"` junto con el id del proyecto.

Los ids de proyecto cambian entre entornos de factory. Cuando tu máquina apunta a un entorno distinto del de `crew.json` (ver [Instancia de factory](#instancia-de-factory)), `link` se detiene y lo dice; escribe el entorno en `crew.json` solo si se lo pedís. Un repositorio ya vinculado a otro proyecto también cambia solo a pedido.

**Revisar y desconectar.**

- `/crew:factory status` te dice a qué factory estás conectado, con qué persona, cuándo vence el token (a los 90 días), cuánto tiempo capturado espera en tu máquina y con qué proyecto está vinculado el repositorio actual.
- `/crew:factory logout` revoca el token en factory y lo borra de tu máquina, junto con el tiempo que todavía esperaba para enviarse.

Un repositorio que nunca debe capturarse lo dice en su `crew.json` con `"factory": { "capture": false }`. Eso también calla el recordatorio de vincularlo.

**Alternativa manual.** También podés crear el token en factory (**Mis horas → Conectar con la IA**, se muestra una sola vez) y ponerlo en la variable de entorno `FACTORY_TOKEN` o en `~/.crew/factory-token`, escribiéndolo en tu propia terminal.

**Lo que necesitás en factory.** Una ficha de persona vinculada a tu usuario, el permiso `my-hours.register` (lo tienen todos los perfiles) y participar del proyecto, como líder o desde una burbuja asignada. Las horas se proponen solo sobre actividades que cuelgan de un centro de costo aprobado.

**3. Opcional: las herramientas de factory para el agente.** Factory también ofrece herramientas MCP para que el agente lea el backlog, cree actividades o cargue tiempo en tu nombre. Las que ves dependen de tu perfil: `whoami`, `list_projects`, `agenda`, `get_activity`, `project_backlog`, `create_activity`, `update_activity`, `assign`, `add_task_reference`, `upsert_requirement`, `log_time`, `update_time`, `reclassify_time`, `my_week`, `unclassified_time`, `classify_time`, `find_people`, `import_repo_hours`, y las de centros de costo (`list_cost_centers`, `upsert_cost_center`, `approve_cost_center`). Si liderás un proyecto o un equipo asignado a él, `log_time` también acepta otra persona del equipo: esas horas esperan a que la persona las confirme en factory.

`/crew:factory login` guarda el token en `~/.crew/factory-token`. **No** crea la variable `FACTORY_TOKEN` ni registra el servidor MCP: eso es este paso. Al terminar, el login imprime el comando exacto para tu factory y tu terminal, que lee el token del archivo para que nunca aparezca en pantalla ni en el chat. Para prod, en PowerShell:

```powershell
claude mcp remove factory --scope user
$t = (Get-Content -Raw "$HOME\.crew\factory-token").Trim(); if ($t) { claude mcp add --scope user --transport http factory https://api.factory.balearesgroup.com/api/v1/mcp --header "Authorization: Bearer $t" }; Remove-Variable t
```

En bash, zsh o Git Bash:

```bash
claude mcp remove factory --scope user
[ -s ~/.crew/factory-token ] && claude mcp add --scope user --transport http factory https://api.factory.balearesgroup.com/api/v1/mcp --header "Authorization: Bearer $(tr -d '\r\n ' < ~/.crew/factory-token)"
```

Para el entorno de desarrollo, usá `api.dev.factory.balearesgroup.com`. Después `claude mcp list` tiene que mostrar `factory: … ✔ Connected`; las herramientas aparecen en las sesiones que abras desde ahí.

- **Las sesiones abiertas no lo ven.** Claude Code carga los servidores MCP al abrir una sesión: si registraste factory con una sesión abierta, cerrala y abrí otra.
- **El entorno sale de `crew.json`.** Por defecto el plugin habla con prod; un repositorio con `"environment": "dev"` en su bloque `factory` hace que el login y este comando usen dev (ver [Instancia de factory](#instancia-de-factory)).
- **Volvé a registrarlo después de cada login.** El registro guarda una copia del token en la configuración de Claude Code, así que un login nuevo (o un token vencido) lo deja desactualizado.
- **No lo registres con `${FACTORY_TOKEN}`** salvo que esa variable tenga de verdad el token en la terminal donde corrés el comando; el login nunca la crea. En PowerShell, `${FACTORY_TOKEN}` es una variable de PowerShell y no la de entorno (`$env:FACTORY_TOKEN`). En cualquiera de los dos casos el servidor queda con un `Bearer` vacío y cada llamada responde 401 "No personal access token provided".
- Un servidor registrado antes sin `--scope user` queda en ese proyecto y gana sobre el de usuario: borralo ahí con `claude mcp remove factory`.
- **Al hacer logout, borrá también el registro** (`claude mcp remove factory --scope user`; `/crew:factory logout` te lo recuerda). Guarda su propia copia del token en `~/.claude.json`, así que nunca pegues ese archivo ni la salida de `claude mcp get factory` en ningún lado.
- Si la dirección de factory no es una URL `https` simple, el login no imprime comando y te manda acá: registralo a mano con la dirección de tu `crew.json`.

En Codex, agregá el servidor en `~/.codex/config.toml` con `url = "https://api.factory.balearesgroup.com/api/v1/mcp"` y `bearer_token_env_var = "FACTORY_TOKEN"`, y definí `FACTORY_TOKEN` en el entorno desde el que arranca Codex: Codex lee solo la variable, no el archivo.

## Instancia de factory

| Entorno | API | Web |
|---|---|---|
| `prod` (por defecto) | `https://api.factory.balearesgroup.com/api/v1` | `https://factory.balearesgroup.com` |
| `dev` | `https://api.dev.factory.balearesgroup.com/api/v1` | `https://dev.factory.balearesgroup.com` |

El proyecto elige el entorno en `crew.json` (`"environment": "dev"`, o un `url` para cualquier otro host). Tu máquina puede cambiarlo sin tocar el archivo compartido: `CREW_FACTORY_ENV=dev`, o `CREW_FACTORY_URL` con una base de API completa. Lo de la máquina gana sobre `crew.json`.

El token es uno solo por máquina (`~/.crew/factory-token`). Si cambiás de entorno, `/crew:factory login` contra el nuevo reemplaza el token anterior, y para volver hay que loguearse otra vez. `/crew:factory status` dice a qué entorno estás conectado.

**Worktrees.** Un worktree de git del repositorio (en `.claude/worktrees/` o en cualquier otra carpeta) es el mismo repositorio: su tiempo va al factory y al proyecto que nombra el `crew.json` del checkout principal, aunque la copia del worktree, cortada de una rama más vieja, apunte a otro lado. La copia del worktree cuenta solo cuando el checkout principal no declara vínculo con factory.

## Datos capturados

Solo **momentos**. El plugin anota la hora cuando empieza una sesión, cuando recibe un prompt tuyo, cuando el agente termina de responder y cuando la sesión termina. Con esos momentos arma dos clases de intervalo:

- **Tu tiempo**: mientras tenés el turno, desde que empieza la sesión o el agente termina de responder hasta tu próximo prompt. Cuando tu turno dura más de 15 minutos y después escribís un prompt, sus primeros 15 minutos cuentan como tuyos (leer la respuesta, revisar el cambio) y el resto como pausa. Un turno que termina sin un prompt tuyo (la sesión se cierra) no suma más allá de 15 minutos.
- **El trabajo del agente**: desde que mandás un prompt hasta que el agente termina de responder, contando solo los tramos con actividad. Un silencio de más de 15 minutos dentro de la respuesta (una herramienta esperando tu respuesta, una máquina suspendida) la corta: sale un intervalo por cada tramo activo, y el silencio no suma. Los dos nunca se superponen.
- **Las esperas del agente sobre su propio trabajo**: cuando el agente deja corriendo en segundo plano un comando, un subagente, una sesión aparte o la vigilancia de un CI y termina su turno, el entorno lo despierta con un aviso cuando ese trabajo informa (un aviso de tarea, un evento de sesiones, un evento del monitor de CI). Ese turno es del agente, y también el tramo desde el final de su respuesta anterior hasta el aviso, dure lo que dure, hasta 2 horas: el agente le pasó el turno a su propio trabajo y vos quedaste libre. Un aviso que llega después de más de 2 horas (un servidor de desarrollo que se detuvo a la noche) cuenta como pausa. Un prompt que escribís mientras el trabajo corre es tuyo, como siempre: el tramo anterior es tu tiempo. Un prompt se clasifica según esté hecho solo de esos bloques de aviso; su texto se prueba en tu máquina y nunca se guarda.

Para saber dónde están esos silencios, al terminar cada turno el plugin mira las marcas de tiempo de los registros del turno en la transcripción local, incluidas las de los subagentes, que trabajan en archivos aparte mientras la conversación principal queda quieta. De cada registro usa solo su hora.

Cada intervalo lleva el id de sesión, el proyecto de factory, su [bloque de trabajo](#bloques-de-trabajo-y-la-tarea-que-declara-el-agente) y la actividad en la que estabas. La actividad sale de las historias y requerimientos que el agente edita durante la sesión. La ruta del archivo es su referencia en factory (`<carpeta de crew.json>:<ruta>`, enlazada con `add_task_reference` o `upsert_requirement`), y la línea de cabecera `**Factory activity:**`, cuando está, nombra la actividad directamente.

Del contenido de la conversación, el plugin usa una sola cosa además de esas horas: la cantidad de palabras de la última respuesta del agente en cada turno (ver [Tiempo de lectura](#tiempo-de-lectura)). Tus prompts, los resultados de las herramientas y el texto de las respuestas quedan en tu máquina. De los archivos que editás mira solo la ruta, y en historias y requerimientos, la línea `**Factory activity:**` de la cabecera.

### Tiempo de lectura

Leer lo que respondió el agente también es tu tiempo. Por eso, cuando el agente termina un turno, el plugin cuenta las palabras de su última respuesta y manda ese número junto con el intervalo del agente. Factory le suma a tu tiempo lo que lleva leerlas, a 200 palabras por minuto.

- **Qué lee.** La transcripción local que Claude Code guarda de la sesión, y de ella solo la última respuesta del agente en el turno que acaba de terminar. Tu prompt, los resultados de las herramientas y los turnos anteriores se saltean sin leerse. Cuenta las palabras en memoria y descarta el texto.
- **Qué sale de tu máquina.** Un número entero, entre 0 y 200.000. El texto nunca se envía, ni se guarda, ni se escribe en un log o en un error. Si la transcripción no se puede leer o el conteo falla, el intervalo sale sin número y factory no suma tiempo de lectura para ese turno.
- **Cómo apagarlo.** `CREW_READING_TIME=off` en tu entorno lo apaga para vos, en esta máquina. La captura de tiempo sigue igual; solo deja de mandarse el número. Viene prendido.
- **En Codex** todavía no se cuenta: los intervalos de Codex salen sin número.

En Codex los mismos hooks corren sobre los eventos que emite Codex. El work item sale de los nombres de archivo de cada `apply_patch` (`*** Add File:`, `*** Update File:`, `*** Move to:`).

### Bloques de trabajo y la tarea que declara el agente

Los turnos seguidos de una sesión forman un **bloque de trabajo**, que en factory se revisa de una vez: se acepta la tarea propuesta o se cambia. Cada intervalo lleva el identificador de su bloque.

- **Cuándo se abre un bloque nuevo:** con el inicio de la sesión, después de una pausa de más de 15 minutos, cuando el agente declara otra tarea y cuando el agente completa una actividad en factory. La pausa conserva la tarea declarada, porque no es un cambio de tema. Si el corte cae en medio de una respuesta del agente, esa respuesta se parte en ese momento.
- **La declaración:** al empezar algo, el agente busca la actividad en factory (el encabezado del ítem de trabajo, o las candidatas que factory devuelve para el título de la tarea), crea una solo cuando dices que ninguna de las existentes corresponde, y llama a la herramienta `declare_work` del MCP de factory con su identificador. El plugin lee ese identificador del pedido a la herramienta y lo pone en el bloque abierto; los turnos del bloque anteriores a la declaración también reciben la tarea en factory. Las reglas para el agente están en las instrucciones del propio servidor MCP de factory, así valen igual para Claude Code y para Codex.
- **Qué lee el plugin de esas llamadas:** de `declare_work`, solo el identificador de la actividad; de `update_activity`, solo si la acción es completar. El gancho de captura nunca lee la respuesta de una herramienta ni los comandos de la terminal. Un commit no corta el bloque: el corte llega cuando el agente declara la tarea siguiente.
- **Es una propuesta.** La persona la acepta o la corrige en factory. Lo que asignó la persona gana siempre sobre una declaración posterior.
- **Al empezar la sesión**, si el repositorio está vinculado y la captura activa, el plugin agrega una línea que recuerda declarar la tarea.
- **Al editar una historia o un requerimiento vinculado**, el plugin le pide al agente que declare esa tarea. Qué lo dispara: el agente edita un archivo bajo `docs/requirements/` o `docs/stories/` cuyo encabezado tiene la línea `Factory activity` con el identificador de una actividad, y esa actividad es distinta de la que la sesión tiene declarada. Qué pasa: el agente recibe la instrucción de llamar a `declare_work` con ese identificador antes de seguir, así el tiempo capturado desde ahí cae en esa tarea. El aviso llega una vez por actividad y tarea declarada. Calla si la sesión ya completó esa actividad: editar el estado de un ítem cerrado deja su tiempo como estaba. Para decidir, el plugin lee el encabezado del archivo y lo que la captura anotó de la sesión, sin consultar a factory. Corre en modo `team` con la captura activa y calla en modo `solo`.

El tiempo recuperado de las transcripciones no lleva bloque: factory lo suma al bloque de la misma sesión que ya llegó en vivo, o arma uno por sesión y pausa.

## Fallas de factory

Un problema de factory nunca rompe ni demora tu sesión. Los hooks de captura solo hablan con factory cuando empieza una sesión, cuando el agente termina una respuesta y cuando la sesión termina, con un límite de 2,5 segundos.

| Situación | Qué pasa |
|---|---|
| Factory no responde, o responde con un error de servidor | Los intervalos quedan en una cola local (`~/.crew/activity/queue.jsonl`) y salen en el próximo intento. Lo que tiene más de 45 días se descarta, igual que la retención de factory. |
| Factory no tiene ficha de persona para tu usuario | Los intervalos quedan en la cola hasta que Gestión vincule una. |
| Tu token venció | La captura sigue registrando en tu máquina, porque la fecha de vencimiento la fijó factory sin que la eligieras. No se envía nada hasta que volvés a correr `/crew:factory login`; ese login envía la cola enseguida, siempre que factory confirme que sos la misma persona en el mismo factory. El tiempo encolado para otra cuenta u otro factory se descarta. Si en ese login factory no puede decir quién sos, el tiempo queda aparte hasta un login que sí pueda. |
| Factory deja de aceptar tu token antes de su vencimiento (revocado en el panel, invalidado por un cambio de credenciales o un dueño desactivado) | La captura sigue registrando en tu máquina y se conserva todo. Crew vuelve a probar el token una vez por hora, así que un rechazo que fue un error de factory se resuelve solo. Si persiste, `/crew:factory login` envía el tiempo guardado, con las mismas reglas que un token vencido. |
| El repositorio apunta a un factory distinto del que emitió tu token (por ejemplo `dev` cuando te conectaste a `prod`) | El token nunca se envía ahí, y ese repositorio no captura hasta que los dos coincidan. Factory respondería que el token es desconocido, y una versión anterior tomaba esa respuesta como revocación. |
| Factory rechaza un intervalo por inválido | Ese lote se descarta. |

Crew distingue un token vencido de uno rechazado por la fecha de vencimiento que guardó el login. Un token creado a mano en factory no tiene esa fecha guardada, así que cuando factory lo rechaza, crew lo trata como rechazado.

Cada caso deja una línea en `~/.crew/activity/errors.log`, con la hora, el código HTTP y la cantidad de intervalos; un token rechazado también registra el motivo que dio factory, por ejemplo "invalidated by a credential change". El log nunca guarda contenido de intervalos ni tokens. Toda la carpeta `~/.crew/activity/` la puede leer solo tu usuario, porque describe cuándo trabajás.

**Lo que ves.** Cuando la captura te necesita, aparece en tu sesión un mensaje de una línea de crew: al empezar la sesión, y al terminar una respuesta si el envío encuentra un problema nuevo. Cuando tu tiempo se acumula en la máquina y solo un login lo envía (token rechazado o vencido), el mensaje se repite en cada prompt hasta que se resuelve, dice cuánto tiempo espera, y aparece una notificación de escritorio una vez. Aparece en estas situaciones, cada una con el comando que la resuelve:

- **Token rechazado**: factory dejó de aceptar el token antes de su fecha de vencimiento. Tu tiempo se sigue registrando; corré `/crew:factory login` para enviarlo.
- **Otro factory**: el repositorio envía a un factory y tu token es de otro. Alineá el `factory.environment` del repositorio con el factory al que te conectaste, o logueate en este.
- **Token vencido**: el token pasó su fecha de vencimiento. Tu tiempo se sigue registrando; corré `/crew:factory login` para enviarlo.
- **Token por vencer**: le quedan menos de siete días. Volver a loguearte antes mantiene la captura sin cortes.
- **Sin ficha de persona**: factory no tiene una persona vinculada a tu usuario. Pedile a Gestión que la vincule; mientras tanto el tiempo espera en la cola.
- **Repositorio sin vincular**: estás conectado y el repositorio tiene un `crew.json` sin proyecto de factory. Corré `/crew:factory link`, o apagá la captura para ese repositorio.

Un factory que no responde, o que responde con error, se resuelve solo y mantiene el tiempo en la cola, así que no tiene mensaje propio. El agente recibe las mismas frases al empezar la sesión, y en cada prompt mientras haga falta un login, así puede ofrecerte correr `/crew:factory login` por vos: el login abre factory en el navegador y espera tu aprobación ahí. `CREW_NOTIFY=off` apaga la notificación de escritorio.

## Recuperación previa al vínculo

Cuando instalás el plugin en un repositorio en el que ya venías trabajando, el tiempo de antes de vincularlo no llegó a factory. Se puede reconstruir desde las transcripciones que Claude Code guarda en tu máquina, una vez, después de `/crew:factory link`. Se corre a pedido desde el repositorio vinculado:

```
/crew:factory backfill
```

El agente primero muestra un resumen: para cada día, tu tiempo, el del agente y la cantidad de intervalos. No se envía nada hasta que lo mirás y decís que sí. Aplica las mismas reglas que la captura en vivo, así que el resultado es lo que la captura habría registrado, incluido el corte de una respuesta en los silencios de más de 15 minutos. Un turno que escribiste suma tu tiempo antes de él y el del agente durante él. Un turno que continúa tu trabajo sin que escribas suma solo el tiempo del agente: el encargo que abre una sesión iniciada por otra de tus sesiones, un mensaje de una de tus sesiones, o una tarea que lanzó el agente y avisa que terminó. Cuando ese turno informa trabajo que el agente esperaba, la espera anterior también es tiempo del agente, como en la captura en vivo. Un turno que abre una programación, el SDK o el sistema no suma nada.

Qué lee y qué envía:

- Lee solo tus propias transcripciones (`~/.claude/projects/`, o `$CLAUDE_CONFIG_DIR/projects/`), y de ellas solo las sesiones cuya carpeta de trabajo es este repositorio o uno de sus worktrees (también los ya borrados de `.claude/worktrees/`), con la hora de cada registro y las rutas de los archivos que editó el agente.
- Envía los mismos campos que la captura en vivo, incluida la cantidad de palabras de la última respuesta de cada turno, con las mismas reglas del [tiempo de lectura](#tiempo-de-lectura) y el mismo interruptor (`CREW_READING_TIME=off`). El contenido de tus prompts, las respuestas del agente y los resultados de las herramientas quedan en tu máquina: la reconstrucción nunca los copia a otro archivo ni los muestra en el chat.
- Cubre el tiempo desde que te conectaste a factory, dentro de los 45 días de factory. Si esta máquina no conoce tu fecha de conexión, el agente te pide el primer día en que aceptaste la captura (`--since AAAA-MM-DD`).
- Correrlo dos veces da el mismo resultado: cada intervalo reconstruido recibe siempre el mismo id.

**Qué pasa al enviar.** Los intervalos reconstruidos llegan a factory como tiempo propuesto y aparecen en tu revisión semanal como cualquier otro. Si un tramo coincide con tiempo que la captura en vivo ya envió de la misma sesión, factory lo cuenta una sola vez. Los días que la captura ya envió quedan como están: su corrección es de factory. Las transcripciones de Codex todavía no se leen.

### Reconstrucción de un día mal capturado

Cuando la captura en vivo ya envió un día y su reparto está mal (crew 1.8.0 y anteriores contaban como tiempo tuyo las esperas sobre trabajo en segundo plano), la corrida de prueba da las cifras correctas de ese día sin enviar nada:

```
node scripts/factory-backfill.js --since 2026-12-04
```

Correla desde el repositorio vinculado, con la ruta del plugin delante de `scripts/`. La fila del día trae tu tiempo y el del agente según las reglas actuales, sobre todas las sesiones del repositorio. No agregues `--send` para un día que la captura en vivo ya envió: los tramos reconstruidos difieren de los capturados, así que factory contaría los dos. El día se corrige en factory: tus horas desde la revisión semanal, y las del agente quien administra factory, porque un registro capturado del agente no se edita desde la revisión.

## Horas del repositorio

Los equipos anotan en sus repositorios cuándo empezó y terminó cada hito (la tabla `## Estimation` de cada historia y requerimiento) y llevan registros de trabajo con su duración. Factory puede convertir esa historia en horas de cada persona:

```
/crew:factory repo-hours
```

El agente lee el repositorio con un script, guarda en factory cada historia y requerimiento con sus hitos, y primero corre una prueba: horas por persona y por mes, y las filas que quedan afuera con su motivo. No se carga nada hasta que lo mirás y decís que sí.

- **De quién es cada fila** sale del correo del autor del commit que escribió la fila (`git blame`), o del commit que agregó el registro de trabajo. Factory lo compara con el correo corporativo de cada persona y con los correos de git que cada una registró en Mis horas. El plugin nunca dice de quién es una fila.
- **Qué sale del repositorio:** el inicio, el fin, las horas reales y las horas IA reales de cada fila, el código del hito, la ruta del archivo, el correo del autor y el commit. Nunca el texto de los archivos, la columna Notes, el texto de los registros de trabajo, los mensajes de commit ni la hora de los commits.
- **Las filas sin commitear** no tienen autor y quedan afuera; commitealas antes.
- **Tus propias filas cuentan enseguida. Las de otra persona esperan** a que esa persona las confirme en factory. Cargar para otros pide liderar el proyecto (o un equipo asignado) en factory.
- **Cada minuto cuenta una vez:** lo que la captura en vivo ya mandó queda como estaba; el repositorio solo completa los huecos. Correrlo de nuevo no suma nada dos veces, y una fila que sacás de un archivo se retira.

Las reglas que aplica factory están en su guía «Horas desde los repositorios».

## Enlace historia–actividad

Agregá una línea en la cabecera de la historia o el requerimiento:

```
- **Factory activity:** 3f0c9a52-8d1e-4c7a-9b6f-2a1d0e5c7b44
```

También se acepta `**Factory task:**`, para work items escritos antes de que factory las llamara actividades. El agente puede buscar el id con `project_backlog`, `agenda` o `get_activity`, o crear la actividad con `create_activity` (o `upsert_requirement` si es un requerimiento) y agregar la línea él mismo. Desde ese momento, el tiempo capturado mientras se edita ese archivo se propone para esa actividad, y la historia se puede cerrar.

**Con la sincronización de historias de factory** (el skill `sync-stories` del repositorio de factory, que llama a `sync_stories_push` y `sync_stories_pull`), la historia se enlaza por su ruta y no hace falta la línea. Al traer lo de factory, el skill escribe un bloque bajo la cabecera, entre `<!-- factory:start -->` y `<!-- factory:end -->`, con el número de la actividad. Ese bloque cuenta como enlace para cerrar la historia, igual que `**Factory activity:**`.

### De la historia a factory

- **Cuándo sube.** Una historia sube a factory cuando pasa a `Ready`, no al terminarla: así factory la ve en el backlog desde que se puede tomar. La sube quien la declara lista (`FA`), con la sincronización o con `sync_stories_push` para esa historia.
- **Módulo.** Factory arma un módulo por carpeta de `docs/stories/`. Cuando el proyecto agrupa distinto (por ejemplo, varias carpetas en un área del tablero), la cabecera lo dice con `- **Module:** <nombre del módulo en factory>` (también se acepta `**Módulo:**`). La sincronización de factory manda la historia a ese módulo.
- **Tareas.** Las filas de la tabla de hitos se quedan en el archivo. A factory va la historia, con el total de la tabla como primera estimación; nunca una actividad por fila. Si hace falta una tarea en factory, se agrega a mano ahí.
- **Superficies y requerimientos.** Son líneas opcionales. `- **Surfaces:** servidor · web · app` dice dónde se construye la historia y `- **Done on:** servidor · web`, dónde ya está hecha (también se aceptan `**Superficie:**` y `**Hecho en:**`). `- **Covers:** RQ-02, RQ-18` dice qué requerimientos cubre (también `**Cubre:**`). Con ellas factory muestra el avance por superficie y por requerimiento. Si una línea no está, la sincronización no toca lo que factory ya tiene.
- **Etiquetas.** `- **Requires:**` lleva las etiquetas estándar de la historia (`go-live`, `legal`, `client`; en español, `producción`, `legal`, `cliente`), definidas en la plantilla de historias. Quedan en el archivo: factory todavía no las lee.
- **Estado.** El archivo conserva el `Status` del circuito de crew, porque las compuertas lo leen. Quien cambia el `Status` en modo factory actualiza también el estado de la actividad (`update_activity`), con esta equivalencia:

| `Status` en crew | Estado en factory |
|---|---|
| `Draft` | Backlog |
| `Ready` | Por hacer |
| `In progress` | En curso |
| `In progress` con `**Blocked:**` en la cabecera | En pausa, con esa línea como motivo |
| `Delivered` | En revisión |
| `Validated`, `Closed` | Hecha |

Las grafías viejas y en español se leen como su estado: `Delivered — …`, `Delivered (…)`, `Entregado`, `Entregada` y `Entregado en …` como `Delivered`, `Cerrado el …` como `Closed`. Un archivo nuevo escribe la palabra sola y lleva la rama, las fechas y las notas a `## Changes`.

Factory sigue siendo dueño de la gestión: responsable, sprint, prioridad y horas. Lo que trae la sincronización va en su bloque y en su propia línea `**Estado:**`; nunca reemplaza el `Status`.

Quien desarrolla también puede mover el estado desde el MCP de factory. Para ver dónde el `Status` y factory dicen cosas distintas, el skill `sync-stories` trae `drift.mjs`: lista las diferencias, no cambia nada, y decide una persona.

## Carga de requerimientos al commitear

En un repositorio vinculado a factory, un requerimiento llega a factory cuando su archivo entra en un commit. Nadie tiene que acordarse de cargarlo y ninguna instrucción para agentes participa: lo hace un paso del gancho de commit.

- **Qué lo dispara:** `git commit` (a mano, por un agente o con el skill commit-cut) con un archivo `docs/requirements/<plan>/NNN-*.md` entre los archivos del commit. Las historias siguen por su propio camino, la sincronización de historias.
- **Qué se envía:** el título, el texto del archivo, el estado del plan que dice la cabecera, cada fila de la tabla `## Estimation` como un hito con las dos estimaciones que factory recibe (la cifra sin IA como `estimatedHours` y las horas de los agentes como `estimatedAiHours`; las horas de persona del modelo agéntico quedan en el archivo hasta que factory tenga un campo para ellas) y su estado (sin empezar, empezado o terminado, según las celdas `Started` y `Finished`), el subcentro y dónde vive el archivo. Va al factory que indica `crew.json`, a nombre de la persona cuyo token está en la máquina.
- **Qué vuelve:** el identificador de la actividad. El paso escribe `- **Factory activity:** <id>` en la cabecera, dentro del mismo commit y en el archivo en disco. Commitear otra vez el mismo archivo actualiza la actividad y nunca crea una segunda.
- **Propuesto y después aprobado:** un requerimiento nace `Draft`, y factory lo guarda como plan propuesto (Backlog). La persona a cargo revisa primero las horas sin IA ([quién revisa la estimación](metrics.md#quién-revisa-la-estimación)), y su aprobación es el paso de `Status` a `Ready` (también se aceptan `Approved`, `Propuesto` y `Aprobado`); el commit que lo lleva pasa la actividad a Por hacer. Un commit solo hace avanzar la actividad: una que alguien puso en pausa o canceló en factory queda como está.
- **El subcentro** sale de una línea de cabecera del archivo (`- **Subcentro:** MVP`; también `**Subcenter:**`) y, si no la tiene, de `factory.subcenter` en `crew.json`. Sin ninguno de los dos, factory usa el principal del proyecto.

| Qué pasa | El commit | Qué se ve |
|---|---|---|
| Factory toma el archivo | sigue, con el vínculo adentro | una línea que nombra la actividad |
| Factory no responde (sin conexión, demora, un error de su lado, o un factory todavía sin actualizar para recibir requerimientos) | sigue | un aviso; el archivo queda en una cola local y se reintenta en el próximo commit y al iniciar sesión. Cuando pasa, el vínculo queda escrito en el archivo para commitearlo |
| Factory rechaza el archivo (un subcentro que no tiene, un repositorio sin registrar en el proyecto, falta de permiso) | se frena | el motivo que da factory; se corrige y se commitea otra vez |
| La máquina no tiene token, o factory ya no lo acepta | se frena si el archivo todavía no tiene vínculo; sigue, en cola, si ya lo tiene | `Run /crew:factory login` |
| El archivo trae un secreto reconocible (una clave de API, una clave privada) | se frena y no se envía nada | la línea y el tipo de secreto, enmascarado |

**Un requerimiento sin vínculo no entra en un commit** mientras factory responda. La puerta de cierre sigue pidiendo el vínculo, y para ese momento el commit ya lo escribió.

**Dejar un archivo afuera.** Un requerimiento de tema sensible (una persona, sueldos, salud, contratación, un incidente de seguridad) queda fuera de factory con una línea de cabecera: `- **Factory:** skip`. De ese archivo no se envía nada, y la línea vale como vínculo. Lo que sí llega a factory lo ve toda la gente del proyecto, así que conviene decidirlo antes del primer commit.

**Apagarlo.** Quitar `factory` de `crew.json` lo apaga para el repositorio. `CREW_REQUIREMENT_SYNC=off` en el entorno lo apaga para una persona, en su máquina.

**Dónde corre.** El paso es una línea propia en `.git/hooks/pre-commit`, aparte de la verificación de calidad de código. El inicio de sesión la coloca en un repositorio vinculado a factory y la actualiza cuando una actualización del plugin lo cambia de carpeta. Con un gestor de ganchos (Lefthook, husky, una ruta de ganchos propia) crew muestra la línea para agregar y deja el archivo del gestor como está. La cola es `~/.crew/requirements/queue.json`: la carpeta del repositorio, la ruta del archivo y una huella de su contenido; el texto y el token quedan fuera. La carpeta solo la puede leer su dueño; en Windows esa protección es la lista de acceso del perfil de usuario.

El lado de factory (quién puede cargar, qué verifica factory, qué ve cada actor) está en la guía de factory «Carga automática de requerimientos».

## Pausa de la captura

Cualquiera de estas alcanza:

- `CREW_CAPTURE=off` en tu entorno la pausa para vos, en esta máquina.
- `"capture": false` en el `crew.json` del proyecto la pausa para todas las personas del repositorio.
- `/crew:factory logout` la pausa para vos en esta máquina y borra el tiempo que esperaba envío. Revocar el token en factory corta el envío; la máquina guarda su tiempo hasta que te vuelvas a loguear o hagas logout.

Mientras está pausada, el plugin no escribe nada, ni siquiera localmente. Para dejar de mandar solo la cantidad de palabras de las respuestas y seguir capturando el tiempo, usá `CREW_READING_TIME=off` (ver [Tiempo de lectura](#tiempo-de-lectura)).

## Cierre de tarea

Tus horas se preguntan una sola vez, en el commit que cierra la tarea.

- **Qué lo dispara:** un commit que salió bien, hecho con `git commit` o con el script `git-cut` de la skill commit-cut, en un repositorio vinculado a factory. El plugin reconoce el commit por el comando y confirma que el último commit del repositorio tiene menos de dos minutos. Un commit que falló o una prueba en seco dejan ese último commit igual, y entonces no pasa nada.
- **La pregunta:** un gancho le pasa una instrucción al agente, y el agente te pregunta en el chat si ese commit cierra la tarea. Si dices que no, no pregunta nada más: los commits intermedios no preguntan por horas. Si el agente ya cerró la tarea y te propuso sus horas en la sesión, tampoco pregunta.
- **Si dices que sí:** el agente cierra la actividad en factory, lee el registro del día de esa tarea y te propone en un solo mensaje el título de la tarea, su centro de costo y tus horas del día, redondeadas hacia arriba a los 5 minutos, con un mínimo de 10. Carga solo el número que confirmas u ofreces.
- **Si la sesión no declaró tarea:** el agente primero busca en factory una actividad del mismo módulo o pantalla. Le pide a factory las candidatas del proyecto del repositorio, con el título del trabajo como pista, y mira las historias y los requerimientos del proyecto. En ese mismo mensaje te muestra lo que encontró, cada actividad con su título y su estado, y te pregunta a cuál pertenece el trabajo. Si eliges una abierta, el tiempo va ahí. Si eliges una cerrada, el agente la reabre, carga el tiempo y la vuelve a cerrar.
- **Cuándo se crea una tarea nueva:** solo cuando la búsqueda no encuentra nada, o cuando dices que el trabajo es otra cosa, y solo si dices que sí. El agente te propone su título, su actividad madre y su centro de costo. La tarea va al proyecto de factory del repositorio, debajo de la historia o el requerimiento en curso, y queda asignada a ti, la persona que ejecuta el trabajo. Un plan o una auditoría cuelga del requerimiento o la historia que produjo. Queda fuera de tu Inicio salvo que pidas verla ahí. El centro de costo es el de la historia o el requerimiento; si ese no tiene, el agente te propone el subcentro de su módulo y tú eliges, y "No planificado" es el de respaldo.
- **Las horas de la IA** salen de la captura: el agente las muestra como dato y nunca las pregunta ni las cambia.

Si no respondes, nada se frena: la tarea queda cerrada y las horas esperan como propuesta en **Mis horas**. Si después pides cambios, el agente reabre la tarea y pregunta solo por el tiempo nuevo. La revisión humana es opcional y ya no deja una tarea abierta. El agente sigue este circuito con la skill `task-closure`. Del comando, el plugin solo mira si es un commit; el mensaje, los archivos y el diff quedan sin leer. Corre en modo `team` y calla en modo `solo`, fuera de factory y sin token.

## Revisión semanal

El tiempo capturado es una propuesta. Una vez por semana abrí **Mis horas** en factory. Vas a ver los días que el plugin armó con tus intervalos, agrupados por actividad. Ajustá lo que haga falta (una actividad con horas equivocadas, una reunión lejos del teclado) y confirmá la semana. Las horas confirmadas son las que cuentan en las horas consumidas de cada actividad, en el pronóstico del proyecto y en `/crew:metrics`.

## Números

`/crew:metrics` en un proyecto factory muestra el backlog como un árbol de actividades, con la estimación original y la vigente de cada una, sus horas consumidas propias y su desviación, más las horas cotizadas, consumidas, pendientes y el pronóstico del proyecto. Si factory no puede responder, muestra el reporte local después de una línea de aviso. Detalle en [metrics.md](metrics.md#modo-factory).
