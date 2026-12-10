# 03. Cómo viajan los datos en la aplicación

Entender este recorrido te ayuda a saber qué pasa cada vez que haces un cambio:

## 1. De la pantalla a la base de datos local
1. Cuando escribes una nota en `Planilla.tsx` o guardas en `IngresarNotasModal.tsx`, el componente llama a `DatabaseService.guardarCalificacion(...)` en `src/services/db.ts`.
2. `db.ts` delega el guardado en `src/services/collections/scoresStore.ts`, que escribe el cambio en el almacenamiento local del equipo (`storage.ts`).
3. El componente padre (`CursoView.tsx`) incrementa su contador `refresh` para avisar a la pantalla que debe volver a leer los datos actualizados.

## 2. Cálculo de definitivas y reportes
1. Cuando se dibuja la `Planilla`, la `FichaEstudiante` o las gráficas de `CursoTabAnalitica`, los componentes piden los datos crudos a `DatabaseService` y se los pasan a los servicios matemáticos (`analyticsPeriodo.ts`, `analyticsGraficos.ts`, `scores.ts`).
2. Si un estudiante tiene un **Plan de Mejora aprobado** en el periodo `P2`, `analyticsPeriodo.ts` reemplaza automáticamente el promedio calculado de `P2` por la nota del Plan de Mejora antes de calcular el acumulado del año.
3. Si tiene una **Habilitación Anual aprobada**, esa nota prevalece como definitiva final del año.

## 3. Copias de seguridad y exportación
* **Excel (`.xlsx`):** `excelExport.ts` toma la misma estructura de columnas y filtros activos en la planilla y construye un libro Excel estilizado usando `estilosExcel.ts`.
* **Respaldos (`.json`):** `backupExportacion.ts` empaqueta todas las colecciones (años, cursos, estudiantes, notas, recuperaciones y configuración) en un único archivo JSON. Al restaurar, `backupFusion.ts` permite combinar datos nuevos sin sobrescribir a ciegas lo que ya tenías.
