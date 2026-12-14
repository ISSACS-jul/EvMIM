# Reglas del proyecto

> Estas reglas son obligatorias. Si una tarea exige romper alguna, detente y pregúntame antes.

## Proyecto
- **App:** EvMIM — Planilla de notas y analítica académica con eje en el estudiante para registrar, evaluar y estudiar el rendimiento individual y grupal por periodos y años lectivos.
- **Stack:** Frontend en React + TypeScript + Tailwind CSS + ECharts; contenedor de escritorio y servidor local en Tauri (Rust).
- **Cómo correrlo:** `npm run dev` (solo lo ejecuta el usuario, nunca el agente).
- **Documentación del proyecto:** Consulta `docs/02-MAPA-DE-ARCHIVOS.md` antes de ubicar o crear archivos nuevos.

## Arquitectura
- La lógica de negocio y cálculos matemáticos (`src/services/`) no dependen de la interfaz ni de React.
- Respeta la estructura modular existente (`src/components/ajustes/`, `curso/`, `evaluador/`, `ficha/` y `src/services/collections/`) antes de crear carpetas nuevas.
- Contratos entre Rust (`src-tauri/src/lib.rs`) y TypeScript deben coincidir exactamente en nombre de campos (en español y `camelCase` vía `#[serde(rename_all = "camelCase")]`).

## Entorno y límites (CRÍTICO)
- **Comandos permitidos (solo dentro del devcontainer):** `npm test`, `npm run lint` y `npx tsc --noEmit`.
- **Comandos prohibidos:** No ejecutes `npm run dev`, `npm run build`, `cargo build` ni instalaciones de paquetes.
- Antes de ejecutar cualquier comando, asegúrate de estar dentro del devcontainer; si no lo estás, detente y pregúntame.
- Solo puedes leer, crear, editar o borrar archivos dentro de la carpeta de este proyecto.
- Prohibido escribir fuera del proyecto: carpetas de usuario (`~`), carpetas de configuración (por ejemplo `~/.config`), carpetas propias del agente, `/tmp` o cualquier ruta absoluta externa.
- No crees notas, planes, logs ni archivos temporales fuera del proyecto. Si necesitas un archivo temporal, usa `.tmp/` dentro del proyecto (ya está en `.gitignore`).
- No instales nada de forma global (`npm install -g`, `pip install` sin entorno virtual, `apt`, etc.). Las dependencias van en el proyecto o en el Dockerfile del devcontainer, y me avisas antes.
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
- Sin código duplicado: extrae a funciones o módulos puros.
- Comentarios solo para explicar el "por qué", no el "qué".
- **Convenciones del stack:** TypeScript estricto prohibiendo `any`; componentes funcionales con hooks; componentes visuales en `PascalCase.tsx` y servicios/utilidades en `camelCase.ts`.
- **Manejo de errores y diálogos:** Usa `obtenerMensajeError` (`src/utils/errores.ts`) para formatear excepciones y `confirmarAccion` (`src/components/ConfirmModal.tsx`) para confirmaciones de usuario (nunca `window.confirm` ni `alert`). Nunca captures un error para ignorarlo en silencio.

## Estructura
- Un archivo = una responsabilidad. Archivos de más de ~300 líneas se dividen.
- Si agregas o mueves archivos principales, actualiza `docs/02-MAPA-DE-ARCHIVOS.md`.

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
1. El chequeo de tipos pasa sin errores (`npx tsc --noEmit`).
2. El lint pasa sin errores (`npm run lint`, incluidas las reglas de complejidad, profundidad y tamaño).
3. Los tests pasan (`npm test`).
4. El código nuevo con lógica pura tiene pruebas unitarias en `.test.ts`.
5. Ninguna función que tocaste supera complejidad 10.
6. No quedó código muerto ni archivos fuera de lugar.
Si algo falla y no puedes resolverlo, dímelo; no lo des por terminado.

## Registro de trabajo
- Al terminar cada tarea, agrega una entrada AL FINAL de `docs/AGENT_LOG.md`. Nunca edites ni borres entradas anteriores.
- Formato (máx. 5 líneas por entrada):
  ### AAAA-MM-DD HH:MM
  - Modelo: [el que yo te indique al iniciar la sesión; si no te lo indiqué, escribe "no indicado"]
  - Tarea: [qué se pidió]
  - Cambios: [archivos principales tocados]
  - Verificación: [tsc, lint y tests: resultado]
  - Pendiente: [si queda algo]
- No adivines tu propio nombre de modelo.

## Comandos (ejecutar dentro del devcontainer)
- Tipos: `npx tsc --noEmit`
- Lint: `npm run lint`
- Tests: `npm test`