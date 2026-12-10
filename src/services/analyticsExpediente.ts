import type {
  Asignatura,
  Calificacion,
  CategoriaEvaluacion,
  ConfiguracionSistema,
  Curso,
  ExpedienteEstudiante,
  HistorialAnioEstudiante,
  RecuperacionAcademica,
  ResumenMateriaHistorial,
} from '../types';
import { obtenerConfiguracion, obtenerCategorias } from './collections/configStore';
import { obtenerCursos } from './collections/coursesStore';
import { obtenerAsignaturas } from './collections/subjectsStore';
import { obtenerEstudiantes } from './collections/studentsStore';
import { obtenerActividades } from './collections/activitiesStore';
import { obtenerCalificaciones } from './collections/scoresStore';
import { obtenerRecuperacion } from './collections/recoveriesStore';
import { redondearNota } from './scores';
import { STORAGE_KEYS } from './storageKeys';
import { leerColeccion } from './storage';
import { notaAprobada } from './analyticsPeriodo';

function estadoDesdePromedio(
  promedio: number,
  notaAprobatoria: number
): 'aprobado' | 'reprobado' | 'en_riesgo' {
  if (promedio >= notaAprobatoria) return 'aprobado';
  return promedio > 0 ? 'reprobado' : 'en_riesgo';
}

function calcularPromedioPeriodoMateria(
  periodo: number,
  actividades: ReturnType<typeof obtenerActividades>,
  calificacionesMateria: Calificacion[],
  categorias: CategoriaEvaluacion[]
): number | null {
  const actividadesPeriodo = actividades.filter((actividad) => actividad.periodo === periodo);
  let sumaPonderada = 0;
  let pesoTotal = 0;
  for (const categoria of categorias) {
    const notasCategoria = calificacionesMateria.filter((calificacion) =>
      actividadesPeriodo.some(
        (actividad) =>
          actividad.id === calificacion.actividadId && actividad.categoriaId === categoria.id
      )
    );
    if (notasCategoria.length === 0) continue;
    const promedio =
      notasCategoria.reduce((suma, calificacion) => suma + calificacion.nota, 0) /
      notasCategoria.length;
    sumaPonderada += promedio * (categoria.pesoPorcentaje / 100);
    pesoTotal += categoria.pesoPorcentaje;
  }
  return pesoTotal > 0 ? redondearNota(sumaPonderada / (pesoTotal / 100)) : null;
}

function calcularPromediosMateria(
  actividades: ReturnType<typeof obtenerActividades>,
  calificacionesMateria: Calificacion[],
  categorias: CategoriaEvaluacion[],
  cantidadPeriodos: number,
  recuperacion: RecuperacionAcademica | null
): { promedios: Record<number, number>; notasConValor: number[] } {
  const promedios: Record<number, number> = {};
  const notasConValor: number[] = [];
  for (let periodo = 1; periodo <= cantidadPeriodos; periodo++) {
    const notaPlan = notaAprobada(recuperacion?.planesMejora?.[periodo]);
    const notaPeriodo =
      notaPlan ?? calcularPromedioPeriodoMateria(periodo, actividades, calificacionesMateria, categorias);
    if (notaPeriodo !== null) {
      promedios[periodo] = notaPeriodo;
      notasConValor.push(notaPeriodo);
    } else {
      promedios[periodo] = 0;
    }
  }
  return { promedios, notasConValor };
}

function calcularPromedioFinalMateria(
  notasConValor: number[],
  recuperacion: RecuperacionAcademica | null
): number {
  const promedioBase =
    notasConValor.length > 0
      ? redondearNota(notasConValor.reduce((suma, nota) => suma + nota, 0) / notasConValor.length)
      : 0;
  return notaAprobada(recuperacion?.habilitacion) ?? promedioBase;
}

function filtrarCalificacionesMateria(
  calificacionesEstudiante: Calificacion[],
  actividadesMateria: ReturnType<typeof obtenerActividades>
): Calificacion[] {
  return calificacionesEstudiante.filter((calificacion) =>
    actividadesMateria.some((actividad) => actividad.id === calificacion.actividadId)
  );
}

function construirResumenMateria(
  asignatura: Asignatura,
  calificacionesEstudiante: Calificacion[],
  config: ConfiguracionSistema,
  categorias: CategoriaEvaluacion[],
  estudianteId: string
): ResumenMateriaHistorial {
  const actividadesMateria = obtenerActividades(asignatura.id);
  const calificacionesMateria = filtrarCalificacionesMateria(calificacionesEstudiante, actividadesMateria);
  const recuperacion = obtenerRecuperacion(estudianteId, asignatura.id);
  const { promedios, notasConValor } = calcularPromediosMateria(
    actividadesMateria,
    calificacionesMateria,
    categorias,
    config.cantidadPeriodos,
    recuperacion
  );
  const promedioFinal = calcularPromedioFinalMateria(notasConValor, recuperacion);
  return {
    asignaturaId: asignatura.id,
    asignaturaNombre: asignatura.nombre,
    promedioFinal,
    promediosPorPeriodo: promedios,
    cantidadCalificaciones: calificacionesMateria.length,
    estado: estadoDesdePromedio(promedioFinal, config.notaAprobatoria),
    planesMejora: recuperacion?.planesMejora,
    habilitacion: recuperacion?.habilitacion,
  };
}

function obtenerAsignaturasEvaluadas(
  cursoId: string,
  asignaturas: Asignatura[],
  asignaturasDelEstudiante: string[]
): Asignatura[] {
  const asignaturasCurso = asignaturas.filter((asignatura) => asignatura.cursoId === cursoId);
  const inscritas = asignaturasCurso.filter(
    (asignatura) =>
      asignaturasDelEstudiante.length === 0 || asignaturasDelEstudiante.includes(asignatura.id)
  );
  return inscritas.length > 0 ? inscritas : asignaturasCurso;
}

function calcularPromedioMaterias(materias: ResumenMateriaHistorial[]): number {
  const conNota = materias.filter((materia) => materia.promedioFinal > 0);
  if (conNota.length === 0) return 0;
  return redondearNota(
    conNota.reduce((suma, materia) => suma + materia.promedioFinal, 0) / conNota.length
  );
}

function resolverAnioCurso(
  curso: Curso,
  anios: { id: string; nombre: string }[]
): { id: string; nombre: string } {
  return (
    anios.find((actual) => actual.id === curso.anioId) || {
      id: curso.anioId || 'anio',
      nombre: '',
    }
  );
}

function construirHistorialAnio(
  curso: Curso,
  anios: { id: string; nombre: string }[],
  asignaturas: Asignatura[],
  asignaturasDelEstudiante: string[],
  calificacionesEstudiante: Calificacion[],
  config: ConfiguracionSistema,
  categorias: CategoriaEvaluacion[],
  estudianteId: string
): HistorialAnioEstudiante {
  const anio = resolverAnioCurso(curso, anios);
  const materias = obtenerAsignaturasEvaluadas(
    curso.id,
    asignaturas,
    asignaturasDelEstudiante
  ).map((asignatura) =>
    construirResumenMateria(asignatura, calificacionesEstudiante, config, categorias, estudianteId)
  );
  const promedioAnio = calcularPromedioMaterias(materias);
  return {
    anioId: anio.id,
    anioNombre: anio.nombre,
    cursoId: curso.id,
    cursoNombre: curso.nombre,
    promedioAnio,
    materias,
    estado: estadoDesdePromedio(promedioAnio, config.notaAprobatoria),
  };
}

function construirHistoriales(
  estudianteId: string,
  cursoIds: string[],
  cursos: Curso[],
  anios: { id: string; nombre: string }[],
  asignaturas: Asignatura[],
  config: ConfiguracionSistema,
  categorias: CategoriaEvaluacion[],
  calificacionesEstudiante: Calificacion[],
  asignaturasEstudiante: string[]
): HistorialAnioEstudiante[] {
  const historiales: HistorialAnioEstudiante[] = [];
  for (const cursoId of cursoIds) {
    const curso = cursos.find((actual) => actual.id === cursoId);
    if (!curso) continue;
    historiales.push(
      construirHistorialAnio(
        curso,
        anios,
        asignaturas,
        asignaturasEstudiante,
        calificacionesEstudiante,
        config,
        categorias,
        estudianteId
      )
    );
  }
  return historiales;
}

function calcularPromedioHistorico(aniosCursados: HistorialAnioEstudiante[]): number {
  const conNota = aniosCursados.filter((anio) => anio.promedioAnio > 0);
  if (conNota.length === 0) return 0;
  return redondearNota(
    conNota.reduce((suma, anio) => suma + anio.promedioAnio, 0) / conNota.length
  );
}

/**
 * Expediente académico completo abarcando todos los años.
 */
export function obtenerExpedienteEstudiante(
  estudianteId: string
): ExpedienteEstudiante | null {
  const estudiante = obtenerEstudiantes().find((actual) => actual.id === estudianteId);
  if (!estudiante) return null;

  const anios = leerColeccion<{ id: string; nombre: string }[]>(STORAGE_KEYS.ANIOS, []);
  const calificacionesEstudiante = obtenerCalificaciones().filter(
    (calificacion) => calificacion.estudianteId === estudianteId
  );
  const aniosCursados = construirHistoriales(
    estudianteId,
    estudiante.cursoIds || [],
    obtenerCursos(),
    anios,
    obtenerAsignaturas(),
    obtenerConfiguracion(),
    obtenerCategorias(),
    calificacionesEstudiante,
    estudiante.asignaturaIds || []
  );
  return {
    estudiante,
    promedioHistoricoGlobal: calcularPromedioHistorico(aniosCursados),
    totalMateriasCursadas: aniosCursados.reduce((suma, anio) => suma + anio.materias.length, 0),
    aniosCursados,
  };
}
