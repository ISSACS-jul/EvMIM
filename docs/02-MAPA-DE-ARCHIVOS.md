# 02. Mapa de carpetas y archivos del proyecto

Si necesitas pedir un cambio o entender qué pieza controla cada pantalla, usa este inventario:

## Raíz y entrada principal
* `src/main.tsx`: El punto de arranque de la interfaz visual.
* `src/App.tsx`: El marco principal de la aplicación (barra lateral con años/cursos, botones de ajustes, evaluador profundo, calculadora rápida y banner de actualizaciones).
* `src/types/index.ts`: El "diccionario de datos" del proyecto. Define qué campos tiene un `Estudiante`, `Curso`, `Actividad`, `Calificacion`, `ConfiguracionSistema`, etc.
* `src-tauri/src/lib.rs`: Código en Rust que maneja las ventanas, comandos nativos, servidor local y descarga de actualizaciones desde GitHub.

---

## Pantallas y ventanas (`src/components/`)

### Vista de Curso (`CursoView.tsx` + `src/components/curso/`)
* `CursoView.tsx`: Orquestador de un curso seleccionado. Coordina las pestañas y los modales.
* `curso/CursoCabecera.tsx`: Barra superior con el nombre del curso, selector de periodo (P1, P2, P3, P4), barra para crear/editar/borrar asignaturas y las 4 pestañas principales.
* `curso/CursoTabActividades.tsx`: Lista de talleres, exámenes y tareas agrupadas por categoría, con promedio por actividad y botones para calificar, editar o abrir en el Evaluador Profundo.
* `curso/CursoTabEstudiantes.tsx`: Tarjetas de estudiantes del curso con su promedio actual, estado (aprobado/riesgo/reprobado) y botones para inscribirlos o quitarlos de cada asignatura.
* `curso/CursoTabAnalitica.tsx`: Vista de métricas y gráficas (telaraña, torta y caja con bigotes) en 3 modos: general, por categoría o por actividad específica.

### Planilla y Modales de Edición
* `Planilla.tsx`: La tabla principal de calificaciones estilo hoja de cálculo, con edición directa en celda, filtros de riesgo (`Todos`, `Pierden`, `En Básico`) y definitivas automáticas.
* `IngresarNotasModal.tsx`: Ventana rápida para calificar una sola actividad estudiante por estudiante.
* `NuevaActividadModal.tsx` (`NuevaActividadCampos.tsx`, `NuevaActividadFormulario.tsx`): Formulario para crear o modificar una actividad y adjuntar archivos de referencia.
* `EditarCursoModal.tsx`: Ventana para cambiar nombre o año de un curso.
* `EstudiantesManager.tsx`: Gestor masivo para matricular estudiantes nuevos, importarlos o moverlos entre cursos.
* `EditarEstudianteModal.tsx` (`EditarEstudianteCampos.tsx`, `EditarEstudianteFormulario.tsx`): Formulario para editar datos personales de un estudiante.
* `ExpedienteEstudianteModal.tsx`: Historial multianual completo de un estudiante a través de todos los años lectivos.

### Ficha Individual del Estudiante (`FichaEstudiante.tsx` + `src/components/ficha/`)
* `FichaEstudiante.tsx`: Ventana de detalle académico de un estudiante.
* `ficha/FichaCabecera.tsx`: Encabezado con foto/iniciales, estado de aprobación y selectores de año/curso y asignatura.
* `ficha/FichaKPIs.tsx`: Tarjetas numéricas (promedio del periodo, nota necesaria para pasar el periodo, acumulado anual y meta definitiva del año).
* `ficha/FichaRecuperaciones.tsx`: Formularios para registrar **Planes de Mejora** por periodo y **Habilitación Anual**.
* `ficha/FichaGraficosHistorial.tsx`: Gráfica de evolución entre periodos, telaraña por categoría y lista cronológica de notas.

### Evaluador Profundo (`EvaluadorProfundoModal.tsx` + `src/components/evaluador/`)
* `EvaluadorProfundoModal.tsx`: Herramienta para calificar exámenes por número de aciertos, reactivo por reactivo o mediante rúbrica ponderada, y publicar las notas directo a la planilla.
* `evaluador/EvaluadorProfundoConfig.tsx`: Selectores de curso/actividad, total de preguntas, puntos extra, curva de normalización y editor de apartados de rúbrica.
* `evaluador/TablaAciertos.tsx`: Tabla para ingresar cantidad total de respuestas correctas por estudiante.
* `evaluador/TablaPreguntas.tsx`: Matriz estudiante × pregunta que calcula el % de acierto por reactivo y permite **anular** preguntas defectuosas.
* `evaluador/TablaRubrica.tsx`: Matriz para calificar cada apartado de una rúbrica según su peso porcentual.

### Configuración y Utilidades (`SettingsModal.tsx` + `src/components/ajustes/`)
* `SettingsModal.tsx`: Ventana de configuración general del sistema.
* `ajustes/AjustesGenerales.tsx`: Escala de notas (mínima, máxima, aprobatoria) y rangos de desempeño (Bajo, Básico, Alto, Superior).
* `ajustes/AjustesPeriodos.tsx`: Cantidad de periodos al año y porcentaje de peso de cada uno.
* `ajustes/AjustesCategorias.tsx`: Creación y pesos porcentuales de las categorías de evaluación (ej. Talleres 40%, Exámenes 60%).
* `ajustes/AjustesRespaldos.tsx`: Exportar, importar y fusionar copias de seguridad en JSON.
* `ajustes/AjustesServidorWeb.tsx`: Control del servidor web local para consultar notas desde otro dispositivo en la misma red Wi-Fi.
* `ajustes/AjustesActualizaciones.tsx` y `UpdateBanner.tsx`: Comprobación e instalación de nuevas versiones desde GitHub.
* `CalculadoraNotasWidget.tsx`: Calculadora flotante rápida.
* `Charts.tsx`, `ConfirmModal.tsx`, `ModalBase.tsx`, `ErrorBoundary.tsx`: Piezas visuales reutilizables (gráficas, diálogos de confirmación y captura de errores).

---

## Lógica, Cálculos y Base de Datos (`src/services/` y `src/utils/`)

### Almacenamiento (`src/services/collections/`)
* `src/services/db.ts`: Fachada única que reúne todas las operaciones de base de datos.
* `schoolYearsStore.ts`, `coursesStore.ts`, `subjectsStore.ts`: Guardan años lectivos, cursos y asignaturas.
* `studentsStore.ts`, `enrollmentsStore.ts`: Guardan estudiantes y su matrícula en cursos/asignaturas.
* `activitiesStore.ts`, `scoresStore.ts`: Guardan actividades y calificaciones.
* `recoveriesStore.ts`: Guarda planes de mejora y habilitaciones.
* `deepEvaluationsStore.ts`: Guarda los borradores del Evaluador Profundo.
* `configStore.ts`: Guarda la configuración institucional y categorías.
* `backup*.ts`: Lógica para exportar, validar, importar y fusionar respaldos JSON sin perder datos.

### Cálculos Matemáticos y Exportación
* `scores.ts`: Redondeo y validación de notas.
* `statistics.ts`: Cálculos estadísticos base (promedio, mediana, cuartiles para caja y bigotes).
* `analytics.ts`, `analyticsResumen.ts`, `analyticsExpediente.ts`: Resúmenes académicos por estudiante y expediente multianual.
* `analyticsPeriodo.ts`, `analyticsPeriodoCalculo.ts`: Cálculo de promedio anual acumulado, impacto de planes de mejora/habilitaciones y nota mínima requerida para aprobar el año.
* `analyticsGraficos.ts`: Prepara los datos y rangos de desempeño para las gráficas grupales.
* `evaluadorProfundoCalculo.ts`: Fórmulas lineales por aciertos, curva por estudiante de referencia, anulación de preguntas y promedio ponderado de rúbricas.
* `excelExport.ts`, `estilosExcel.ts`, `filasPlanilla.ts`, `cuadrosPlanilla.ts`, `anchosPlanilla.ts`: Genera archivos `.xlsx` con formato, colores y fórmulas.
* `src/utils/gradeColor.ts`, `src/utils/errores.ts`, `src/utils/mantenerParaEliminar.ts`: Colores según nota, formateo legible de mensajes de error y confirmación por pulsación sostenida (900 ms) para botones de eliminar.
