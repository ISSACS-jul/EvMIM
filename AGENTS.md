# Reglas del proyecto

> Estas reglas son obligatorias. Si una tarea exige romper alguna, detente y pregúntame antes.

## Proyecto
- App: [Una planilla de notas con eje central el estudiante que permite registrar, consultar, evaluar y estudiar el rendimiento academido de un estudiante o grupo]
- Stack: [Se usa tauri, react y si no estoy mal esta escrito en rust, cuenta con una opcion para abrir el acceso web tambien]
- Cómo correrlo: `[npm run dev]`

## Arquitectura
- La lógica de negocio no depende de la interfaz ni del framework.
- Respeta la estructura de carpetas existente antes de crear una nueva.

## Entorno y límites (CRÍTICO)
- Todo lo que puedes hacer es leer, escribir o editar, nada de instalar, compilar o ejecutar npm run dev.
- En caso de necesitar instalar algo asegurate primero de estar en el devcontainer.
- si no estas en el dev container preguntame para poder actuar.
- Solo puedes leer, crear, editar o borrar archivos dentro de la carpeta de este proyecto.
- Prohibido escribir fuera del proyecto: carpetas de usuario (`~`), carpetas de configuración (por ejemplo `~/.config`), carpetas propias del agente, `/tmp` o cualquier ruta absoluta externa.
- No crees notas, planes, logs ni archivos temporales fuera del proyecto. Si necesitas un archivo temporal, usa `.tmp/` dentro del proyecto (ya está en `.gitignore`).
- No instales nada de forma global (`npm install -g`, `pip install` sin entorno virtual, `apt`, etc.). Las dependencias van en el proyecto o en el Dockerfile del devcontainer, y me avisas.
- No modifiques `.devcontainer/` sin pedirme permiso.
- No toques credenciales, claves SSH ni archivos `.env` que no sean de este proyecto.

## Estilo y legibilidad
- Funciones cortas (máx. ~30 líneas) con una sola responsabilidad.
- Nombres descriptivos en español; nada de abreviaturas crípticas.
- Evita anidar más de 3 niveles; usa retornos tempranos.
- Complejidad ciclomática máxima de 10 por función. Si una función se acerca a ese límite, divídela en funciones más pequeñas.
- Reemplaza cadenas largas de `if/else` o `switch` por tablas de búsqueda (mapas/objetos) o polimorfismo cuando sea posible.
- Si vas a modificar una función que ya supera el límite de complejidad, avísame antes: primero se divide y luego se le agrega lo nuevo.
- Nunca desactives ni relajes reglas del linter (`eslint-disable`, `// noqa`, subir el umbral de complejidad, etc.) para que pase. Corrige el código.
- Sin código duplicado: extrae a funciones o módulos.
- Comentarios solo para explicar el "por qué", no el "qué".
- Convenciones del stack: [P. EJ. TypeScript estricto y sin `any`, componentes funcionales, formato de nombres de archivos].
- Manejo de errores: [PATRÓN FIJO DEL PROYECTO]. Nunca captures un error para ignorarlo en silencio.

## Estructura
- Un archivo = una responsabilidad. Archivos de más de ~300 líneas se dividen.

## Lo que NO debes hacer
- No dejes código muerto, comentado ni "por si acaso".
- No inventes funciones, módulos ni librerías: verifica que existan en el proyecto antes de usarlos.
- No reescribas un archivo entero para hacer un cambio pequeño.
- No agregues dependencias nuevas sin avisarme y justificarlo.
- No cambies archivos que no tengan relación con la tarea.
- No hagas refactors que no te pedí.

## Proceso
- Antes de escribir código, explica en 3-5 líneas qué vas a hacer.
- Haz cambios pequeños y enfocados; una tarea, un conjunto coherente de cambios.
- Si algo es ambiguo, pregúntame en vez de suponer.
- Al terminar, resume qué archivos cambiaste y por qué.

## Definición de "terminado"
Una tarea está terminada solo cuando:
1. El lint pasa sin errores (incluidas las reglas de complejidad, profundidad y tamaño).
2. Los tests pasan.
3. El código nuevo con lógica tiene tests.
4. Ninguna función que tocaste supera complejidad 10.
5. No quedó código muerto ni archivos fuera de lugar.
Si algo falla y no puedes resolverlo, dímelo; no lo des por terminado.

## Registro de trabajo
- Al terminar cada tarea, agrega una entrada AL FINAL de `docs/AGENT_LOG.md`. Nunca edites ni borres entradas anteriores.
- Formato (máx. 5 líneas por entrada):
  ### AAAA-MM-DD HH:MM
  - Modelo: [el que yo te indique al iniciar la sesión; si no te lo indiqué, escribe "no indicado"]
  - Tarea: [qué se pidió]
  - Cambios: [archivos principales tocados]
  - Verificación: [lint y tests: resultado]
  - Pendiente: [si queda algo]
- No adivines tu propio nombre de modelo.

## Comandos (ejecutar dentro del devcontainer)
- Lint: `npm run lint`
- Tests: `npm test`
