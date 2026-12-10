import type {
  Actividad,
  Asignatura,
  Calificacion,
  CategoriaEvaluacion,
  ConfiguracionSistema,
  Curso,
  Estudiante,
  PlanMejoraPeriodo,
  RecuperacionAcademica,
  ResumenEstudiante,
} from '../types';
import { obtenerConfiguracion, obtenerCategorias } from './collections/configStore';
import { obtenerCursos } from './collections/coursesStore';
import { obtenerAsignaturas } from './collections/subjectsStore';
import { obtenerEstudiantes } from './collections/studentsStore';
import { obtenerActividades } from './collections/activitiesStore';
import { obtenerCalificaciones } from './collections/scoresStore';
import { obtenerRecuperacion } from './collections/recoveriesStore';
import { redondearNota } from './scores';
import { calcularPromedioAnual, calcularNotaNecesariaParaAnio, notaAprobada } from './analyticsPeriodo';
import { calcularPromediosPorPeriodo } from './analyticsPeriodoCalculo';

interface ContextoResumen {
  estudiante: Estudiante;
  config: ConfiguracionSistema;
  categorias: CategoriaEvaluacion[];
  cursoObjetivoId: string;
  curso?: Curso;
  periodoActual: number;
  actividades: Actividad[];
  calificacionesEstudiante: Calificacion[];
  recuperacion: RecuperacionAcademica | null;
}

interface MetricasResumen {
  promediosPorCategoria: Record<string, number>;
  promedioPeriodoActual: number;
  promediosPorPeriodo: Record<number, number>;
  notaNecesariaEstimada?: number;
  promedioAcumuladoAnio: number;
  metaAnual: { notaNecesariaAnio: number; yaAproboAnio: boolean } | null;
  planActivo?: PlanMejoraPeriodo;
}

function resolverCursoObjetivo(
  cursoId: string | undefined,
  cursos: Curso[],
  asignaturas: Asignatura[],
  estudiante: Estudiante
): string {
  if (cursoId) return cursoId;
  const cursosDelEstudiante = estudiante.cursoIds || [];
  if (cursosDelEstudiante.length > 0) return cursosDelEstudiante[0];
  return cursos[0]?.id || asignaturas[0]?.cursoId || '';
}

function buscarCurso(
  cursoObjetivoId: string,
  cursos: Curso[],
  asignaturas: Asignatura[]
): Curso | undefined {
  const curso = cursos.find((actual) => actual.id === cursoObjetivoId);
  if (curso) return curso;
  const asignatura = asignaturas.find((actual) => actual.id === cursoObjetivoId);
  return asignatura ? cursos.find((actual) => actual.id === asignatura.cursoId) : undefined;
}

function filtrarCalificaciones(
  estudianteId: string,
  actividades: Actividad[]
): Calificacion[] {
  return obtenerCalificaciones().filter(
    (calificacion) =>
      calificacion.estudianteId === estudianteId &&
      actividades.some((actividad) => actividad.id === calificacion.actividadId)
  );
}

function crearContextoResumen(
  estudianteId: string,
  cursoId?: string,
  periodoOverride?: number
): ContextoResumen | null {
  const estudiante = obtenerEstudiantes().find((actual) => actual.id === estudianteId);
  if (!estudiante) return null;

  const config = obtenerConfiguracion();
  const categorias = obtenerCategorias();
  const cursos = obtenerCursos();
  const asignaturas = obtenerAsignaturas();
  const cursoObjetivoId = resolverCursoObjetivo(cursoId, cursos, asignaturas, estudiante);
  const curso = buscarCurso(cursoObjetivoId, cursos, asignaturas);
  const periodoActual = periodoOverride || curso?.periodoActual || 1;
  const actividades = cursoObjetivoId ? obtenerActividades(cursoObjetivoId) : [];
  return {
    estudiante,
    config,
    categorias,
    cursoObjetivoId,
    curso,
    periodoActual,
    actividades,
    calificacionesEstudiante: filtrarCalificaciones(estudianteId, actividades),
    recuperacion: obtenerRecuperacion(estudianteId, cursoObjetivoId),
  };
}

function calcularPromediosPorCategoria(
  actividades: Actividad[],
  periodoActual: number,
  categorias: CategoriaEvaluacion[],
  calificacionesEstudiante: Calificacion[]
): { promediosPorCategoria: Record<string, number>; sumaPonderada: number; pesoEvaluado: number } {
  const promediosPorCategoria: Record<string, number> = {};
  let sumaPonderada = 0;
  let pesoEvaluado = 0;
  for (const categoria of categorias) {
    const actividadesCategoria = actividades.filter(
      (actividad) => actividad.periodo === periodoActual && actividad.categoriaId === categoria.id
    );
    if (actividadesCategoria.length === 0) continue;
    const notasCategoria = calificacionesEstudiante.filter((calificacion) =>
      actividadesCategoria.some((actividad) => actividad.id === calificacion.actividadId)
    );
    if (notasCategoria.length === 0) continue;
    const promedio = notasCategoria.reduce((suma, cal) => suma + cal.nota, 0) / notasCategoria.length;
    promediosPorCategoria[categoria.id] = redondearNota(promedio);
    sumaPonderada += promedio * (categoria.pesoPorcentaje / 100);
    pesoEvaluado += categoria.pesoPorcentaje;
  }
  return { promediosPorCategoria, sumaPonderada, pesoEvaluado };
}

function calcularPromedioPeriodoActual(
  sumaPonderada: number,
  pesoEvaluado: number,
  planActivo: PlanMejoraPeriodo | undefined
): number {
  const promedioBase =
    pesoEvaluado > 0 ? redondearNota(sumaPonderada / (pesoEvaluado / 100)) : 0;
  return notaAprobada(planActivo) ?? promedioBase;
}

function calcularNotaNecesariaEstimada(
  sumaPonderada: number,
  pesoEvaluado: number,
  config: ConfiguracionSistema
): number | undefined {
  const pesoFaltante = 100 - pesoEvaluado;
  if (pesoFaltante <= 0) return undefined;
  const requerida = (config.notaAprobatoria - sumaPonderada) / (pesoFaltante / 100);
  return redondearNota(Math.max(0, requerida));
}

function determinarEstado(
  promedioPeriodo: number,
  notaAprobatoria: number,
  notaNecesaria: number | undefined,
  notaMaxima: number
): 'aprobado' | 'en_riesgo' | 'reprobado' {
  if (promedioPeriodo >= notaAprobatoria) return 'aprobado';
  if (notaNecesaria !== undefined && notaNecesaria > notaMaxima) return 'reprobado';
  return 'en_riesgo';
}

interface BloquePromedios {
  promediosPorCategoria: Record<string, number>;
  promedioPeriodoActual: number;
  promediosPorPeriodo: Record<number, number>;
  planActivo?: PlanMejoraPeriodo;
  sumaPonderada: number;
  pesoEvaluado: number;
}

function calcularBloquePromedios(contexto: ContextoResumen): BloquePromedios {
  const { sumaPonderada, pesoEvaluado, promediosPorCategoria } = calcularPromediosPorCategoria(
    contexto.actividades,
    contexto.periodoActual,
    contexto.categorias,
    contexto.calificacionesEstudiante
  );
  const planActivo = contexto.recuperacion?.planesMejora?.[contexto.periodoActual];
  const promedioPeriodoActual = calcularPromedioPeriodoActual(sumaPonderada, pesoEvaluado, planActivo);
  const promediosPorPeriodo = calcularPromediosPorPeriodo(
    contexto.estudiante.id,
    contexto.periodoActual,
    promedioPeriodoActual,
    contexto.config,
    contexto.categorias,
    contexto.actividades,
    contexto.recuperacion
  );
  return {
    promediosPorCategoria,
    promedioPeriodoActual,
    promediosPorPeriodo,
    planActivo,
    sumaPonderada,
    pesoEvaluado,
  };
}

function calcularBloquePeriodo(contexto: ContextoResumen): {
  promediosPorCategoria: Record<string, number>;
  promedioPeriodoActual: number;
  promediosPorPeriodo: Record<number, number>;
  notaNecesariaEstimada?: number;
  planActivo?: PlanMejoraPeriodo;
} {
  const { sumaPonderada, pesoEvaluado, ...promedios } = calcularBloquePromedios(contexto);
  return {
    ...promedios,
    notaNecesariaEstimada: calcularNotaNecesariaEstimada(
      sumaPonderada,
      pesoEvaluado,
      contexto.config
    ),
  };
}

function calcularBloqueAnual(contexto: ContextoResumen): Pick<
  MetricasResumen,
  'promedioAcumuladoAnio' | 'metaAnual'
> {
  return {
    promedioAcumuladoAnio: calcularPromedioAnual(
      contexto.estudiante.id,
      contexto.cursoObjetivoId
    ),
    metaAnual: calcularNotaNecesariaParaAnio(
      contexto.estudiante.id,
      contexto.cursoObjetivoId,
      contexto.periodoActual
    ),
  };
}

function calcularMetricasResumen(contexto: ContextoResumen): MetricasResumen {
  return { ...calcularBloquePeriodo(contexto), ...calcularBloqueAnual(contexto) };
}

function calcularYaAproboAnio(
  metaAnual: MetricasResumen['metaAnual'],
  recuperacion: ContextoResumen['recuperacion']
): boolean {
  return (
    Boolean(metaAnual?.yaAproboAnio) ||
    Boolean(recuperacion?.habilitacion?.presenta && recuperacion?.habilitacion?.aprobo)
  );
}

function construirResumenEstudiante(
  contexto: ContextoResumen,
  metricas: MetricasResumen
): ResumenEstudiante {
  const habilitacion = contexto.recuperacion?.habilitacion;
  return {
    estudiante: contexto.estudiante,
    cursoId: contexto.cursoObjetivoId,
    cursoNombre: contexto.curso?.nombre || '',
    promedioPeriodoActual: metricas.promedioPeriodoActual,
    promediosPorPeriodo: metricas.promediosPorPeriodo,
    promediosPorCategoria: metricas.promediosPorCategoria,
    cantidadCalificaciones: contexto.calificacionesEstudiante.length,
    estadoAprobacion: determinarEstado(
      metricas.promedioPeriodoActual,
      contexto.config.notaAprobatoria,
      metricas.notaNecesariaEstimada,
      contexto.config.maxNota
    ),
    notaNecesariaEstimada: metricas.notaNecesariaEstimada,
    promedioAcumuladoAnio: metricas.promedioAcumuladoAnio,
    notaNecesariaAnio: metricas.metaAnual?.notaNecesariaAnio,
    yaAproboAnio: calcularYaAproboAnio(metricas.metaAnual, contexto.recuperacion),
    planMejoraActivo: metricas.planActivo,
    habilitacion,
  };
}

/**
 * Resumen del estudiante con todas las métricas computadas para el período actual.
 */
export function obtenerResumenEstudiante(
  estudianteId: string,
  cursoId?: string,
  periodoOverride?: number
): ResumenEstudiante | null {
  const contexto = crearContextoResumen(estudianteId, cursoId, periodoOverride);
  if (!contexto) return null;
  return construirResumenEstudiante(contexto, calcularMetricasResumen(contexto));
}
