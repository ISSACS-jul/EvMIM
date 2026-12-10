export type TemaVisual = 'default' | 'dark-gold' | 'dark-blue' | 'light' | 'light-gold' | 'orquidea';

export interface ConfiguracionSistema {
  id: number;
  minNota: number;
  maxNota: number;
  notaAprobatoria: number;
  cantidadPeriodos: number;
  pesosPeriodos: number[];
  rangoBajoMax?: number;
  rangoBasicoMax?: number;
  rangoAltoMax?: number;
  temaVisual?: TemaVisual;
  escalaUI?: number;
}

export interface CategoriaEvaluacion {
  id: string;
  nombre: string;
  pesoPorcentaje: number;
  color: string;
}

export interface AnioLectivo {
  id: string;
  nombre: string;
}

export interface Curso {
  id: string;
  nombre: string;
  anioId: string;
  periodoActual: number;
}

export interface Asignatura {
  id: string;
  cursoId: string;
  nombre: string;
}

export interface MatriculaEstudiante {
  anioId: string;
  cursoId: string;
  asignaturaIds: string[];
}

export interface Estudiante {
  id: string;
  codigo: string;
  nombre: string;
  apellido: string;
  matriculas?: MatriculaEstudiante[];
  cursoIds: string[];
  asignaturaIds?: string[];
}

export interface Actividad {
  id: string;
  cursoId: string;
  asignaturaId?: string;
  categoriaId: string;
  periodo: number;
  titulo: string;
  descripcion: string;
  fechaActividad: string;
  fechaCalificacion: string;
  archivoAdjuntoNombre?: string;
  archivoAdjuntoBase64?: string;
}

export interface Calificacion {
  id: string;
  actividadId: string;
  estudianteId: string;
  nota: number;
  observaciones?: string;
}

export interface ResumenEstudiante {
  estudiante: Estudiante;
  cursoId: string;
  cursoNombre: string;
  promedioPeriodoActual: number;
  promediosPorPeriodo: { [periodo: number]: number };
  promediosPorCategoria: { [categoriaId: string]: number };
  cantidadCalificaciones: number;
  estadoAprobacion: 'aprobado' | 'en_riesgo' | 'reprobado';
  promedioAcumuladoAnio?: number;
  notaNecesariaAnio?: number;
  yaAproboAnio?: boolean;
  notaNecesariaEstimada?: number;
  planMejoraActivo?: PlanMejoraPeriodo;
  habilitacion?: HabilitacionAnual;
}

export interface PlanMejoraPeriodo {
  presenta: boolean;
  aprobo: boolean;
  nota?: number;
}

export interface HabilitacionAnual {
  presenta: boolean;
  aprobo: boolean;
  nota?: number;
}

export interface RecuperacionAcademica {
  id: string;
  estudianteId: string;
  objetivoId: string;
  planesMejora: { [periodo: number]: PlanMejoraPeriodo };
  habilitacion?: HabilitacionAnual;
}

export interface ResumenMateriaHistorial {
  asignaturaId: string;
  asignaturaNombre: string;
  promedioFinal: number;
  promediosPorPeriodo: { [periodo: number]: number };
  cantidadCalificaciones: number;
  estado: 'aprobado' | 'en_riesgo' | 'reprobado';
  planesMejora?: { [periodo: number]: PlanMejoraPeriodo };
  habilitacion?: HabilitacionAnual;
}

export interface HistorialAnioEstudiante {
  anioId: string;
  anioNombre: string;
  cursoId: string;
  cursoNombre: string;
  promedioAnio: number;
  materias: ResumenMateriaHistorial[];
  estado: 'aprobado' | 'en_riesgo' | 'reprobado';
}

export interface ExpedienteEstudiante {
  estudiante: Estudiante;
  promedioHistoricoGlobal: number;
  totalMateriasCursadas: number;
  aniosCursados: HistorialAnioEstudiante[];
}

export interface CriterioRubrica {
  id: string;
  nombre: string;
  pesoPorcentaje: number;
}

export interface EstudianteDatosEvaluacionProfunda {
  aciertosDirectos?: number;
  respuestasPorPregunta?: { [preguntaNum: number]: boolean };
  notasRubrica?: { [criterioId: string]: number };
  notaCalculada: number;
}

export interface EvaluacionProfundaDetalle {
  id: string;
  actividadId: string;
  modo: 'aciertos' | 'preguntas' | 'rubrica';
  totalPreguntasOriginal: number;
  totalPreguntasEvaluadas: number;
  preguntasExcluidas?: number[];
  criteriosRubrica?: CriterioRubrica[];
  normalizacionActiva: boolean;
  estudianteReferenciaId?: string;
  bonificacionPuntos?: number;
  estudiantesDatos: {
    [estudianteId: string]: EstudianteDatosEvaluacionProfunda;
  };
  fechaModificacion: string;
}

export interface BackupData {
  version: string;
  fechaExportacion: string;
  sistema: string;
  config: ConfiguracionSistema;
  categorias: CategoriaEvaluacion[];
  anios: AnioLectivo[];
  cursos: Curso[];
  asignaturas: Asignatura[];
  estudiantes: Estudiante[];
  actividades: Actividad[];
  calificaciones: Calificacion[];
  evaluacionesProfundas?: EvaluacionProfundaDetalle[];
  recuperaciones?: RecuperacionAcademica[];
}