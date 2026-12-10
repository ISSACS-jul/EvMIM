/**
 * Fachada principal para la capa de datos de la aplicación.
 * Todas las funciones y exports están en español canónico.
 * Los adaptadores de legado (*Legacy) han sido eliminados; la lógica
 * correspondiente vive ahora en cada store correspondiente.
 */

import { inicializarAlmacenamiento } from './storage';
import { obtenerConfiguracion, guardarConfiguracion, obtenerCategorias, guardarCategorias } from './collections/configStore';
import { obtenerAnios, agregarAnio, actualizarAnio, eliminarAnio } from './collections/schoolYearsStore';
import { obtenerCursos, agregarCurso, actualizarCurso, eliminarCurso } from './collections/coursesStore';
import { obtenerAsignaturas, agregarAsignatura, actualizarAsignatura, eliminarAsignatura } from './collections/subjectsStore';
import { obtenerEstudiantes, escribirEstudiantes, agregarEstudiante, actualizarEstudiante, eliminarEstudiante } from './collections/studentsStore';
import {
  matricularEstudiante,
  desmatricularEstudiante,
  vincularAsignaturaAEstudiante,
  desvincularAsignaturaDeEstudiante,
  agregarCursoAEstudiante,
  removerCursoDeEstudiante,
  vincularAsignatura,
  desvincularAsignatura,
} from './collections/enrollmentsStore';
import { obtenerActividades, agregarActividad, actualizarActividad, eliminarActividad } from './collections/activitiesStore';
import { obtenerCalificaciones, guardarLoteCalificaciones } from './collections/scoresStore';
import { obtenerTodasEvaluacionesProfundas, obtenerEvaluacionProfunda, guardarEvaluacionProfunda, eliminarEvaluacionProfunda } from './collections/deepEvaluationsStore';
import { obtenerRecuperaciones, obtenerRecuperacion, guardarPlanMejora, guardarHabilitacion } from './collections/recoveriesStore';
import {
  calcularNotaNecesariaParaAnio,
  calcularPromedioAnual,
  obtenerResumenEstudiante,
  obtenerExpedienteEstudiante,
} from './analytics';
import {
  exportarBackupCompleto,
  exportarBackupEspecifico,
  importarBackup,
  fusionarBackup,
} from './collections/backupStore';
import type { Curso } from '../types';

export * from './storage';
export * from './storageKeys';
export * from './logger';
export * from './scores';
export * from './statistics';

/**
 * Objeto de servicio principal que consumen los componentes.
 * Todas las funciones aquí referenciadas están nombradas en español
 * en sus respectivos módulos (stores, services, analytics).
 */
export const DatabaseService = {
  // Almacenamiento
  inicializarAlmacenamiento,

  // Configuración
  obtenerConfiguracion,
  guardarConfiguracion,
  obtenerCategorias,
  guardarCategorias,

  // Años lectivos
  obtenerAnios,
  agregarAnio,
  actualizarAnio,
  eliminarAnio,

  // Cursos
  obtenerCursos,
  agregarCurso,
  actualizarCurso,
  eliminarCurso,

  // Asignaturas
  obtenerAsignaturas,
  agregarAsignatura,
  actualizarAsignatura,
  eliminarAsignatura,

  // Estudiantes
  obtenerEstudiantes,
  escribirEstudiantes,
  agregarEstudiante,
  actualizarEstudiante,
  eliminarEstudiante,

  // Matrículas / inscripciones
  matricularEstudiante,
  desmatricularEstudiante,
  vincularAsignaturaAEstudiante,
  desvincularAsignaturaDeEstudiante,
  agregarCursoAEstudiante,
  removerCursoDeEstudiante,
  vincularAsignatura,
  desvincularAsignatura,

  // Actividades
  obtenerActividades,
  agregarActividad,
  actualizarActividad,
  eliminarActividad,

  // Calificaciones
  obtenerCalificaciones,
  guardarLoteCalificaciones,

  // Evaluaciones profundas
  obtenerTodasEvaluacionesProfundas,
  obtenerEvaluacionProfunda,
  guardarEvaluacionProfunda,
  eliminarEvaluacionProfunda,

  // Recuperaciones
  obtenerRecuperaciones,
  obtenerRecuperacion,
  guardarPlanMejora,
  guardarHabilitacion,

  // Analytics
  calcularNotaNecesariaParaAnio,
  calcularPromedioAnual,
  obtenerResumenEstudiante,
  obtenerExpedienteEstudiante,

  // Backup
  exportarBackupCompleto,
  exportarBackupEspecifico,
  importarBackup,
  fusionarBackup,

  //helpers derivados (solo re-exports; la lógica real está en stores)
  obtenerPeriodoActual: (curso: Curso) => curso.periodoActual ?? 1,
};

export type {
  ConfiguracionSistema,
  CategoriaEvaluacion,
  AnioLectivo,
  Curso,
  Asignatura,
  Estudiante,
  Actividad,
  Calificacion,
  ResumenEstudiante,
  ExpedienteEstudiante,
  HistorialAnioEstudiante,
  ResumenMateriaHistorial,
  RecuperacionAcademica,
  PlanMejoraPeriodo,
  HabilitacionAnual,
  EvaluacionProfundaDetalle,
  BackupData,
} from '../types';