import type {
  Actividad,
  BackupData,
  Calificacion,
  Estudiante,
  EvaluacionProfundaDetalle,
} from '../../types';
import { firmaNombre, firmaPalabras, normalizarTexto } from './backupFusionHelpers';

function mapearIdsEstudiante(
  estudiante: Estudiante,
  mapaCursos: Map<string, string>,
  mapaAsignaturas: Map<string, string>
): { cursoIds: string[]; asignaturaIds: string[] } {
  const cursoIds = (estudiante.cursoIds || []).map((id) => mapaCursos.get(id) || id);
  const asignaturaIds = (estudiante.asignaturaIds || []).map(
    (id) => mapaAsignaturas.get(id) || id
  );
  return { cursoIds, asignaturaIds };
}

function encontrarEstudianteExistente(
  estudiantes: Estudiante[],
  estudiante: Estudiante,
  cursoIds: string[],
  firma: string,
  palabras: string
): Estudiante | undefined {
  const porId = estudiantes.find((actual) => actual.id === estudiante.id);
  if (porId) return porId;
  const porCodigo = estudiantes.find(
    (actual) =>
      Boolean(estudiante.codigo && actual.codigo) &&
      normalizarTexto(actual.codigo || '') === normalizarTexto(estudiante.codigo || '')
  );
  if (porCodigo) return porCodigo;
  const porCursoYNombre = estudiantes.find((actual) => {
    const mismoCurso = (actual.cursoIds || []).some((id) => cursoIds.includes(id));
    return mismoCurso && (firmaNombre(actual) === firma || firmaPalabras(actual) === palabras);
  });
  return porCursoYNombre || estudiantes.find((actual) => firmaNombre(actual) === firma);
}

function fusionarMatriculasEstudiante(
  existente: Estudiante,
  cursoIds: string[],
  asignaturaIds: string[]
): void {
  existente.cursoIds = Array.from(new Set([...(existente.cursoIds || []), ...cursoIds]));
  const unidas = Array.from(new Set([...(existente.asignaturaIds || []), ...asignaturaIds]));
  if (unidas.length > 0) existente.asignaturaIds = unidas;
}

function crearEstudiante(
  estudiante: Estudiante,
  cursoIds: string[],
  asignaturaIds: string[]
): Estudiante {
  return {
    ...estudiante,
    cursoIds,
    asignaturaIds: asignaturaIds.length > 0 ? asignaturaIds : undefined,
  };
}

export function fusionarEstudiantes(
  datos: BackupData,
  estudiantesActuales: Estudiante[],
  mapaCursos: Map<string, string>,
  mapaAsignaturas: Map<string, string>
): { mapa: Map<string, string>; nuevos: number } {
  const mapa = new Map<string, string>();
  let nuevos = 0;
  for (const estudiante of datos.estudiantes) {
    const { cursoIds, asignaturaIds } = mapearIdsEstudiante(
      estudiante,
      mapaCursos,
      mapaAsignaturas
    );
    const firma = firmaNombre(estudiante);
    const palabras = firmaPalabras(estudiante);
    const existente = encontrarEstudianteExistente(estudiantesActuales, estudiante, cursoIds, firma, palabras);
    mapa.set(estudiante.id, existente ? existente.id : estudiante.id);
    if (existente) {
      fusionarMatriculasEstudiante(existente, cursoIds, asignaturaIds);
      continue;
    }
    estudiantesActuales.push(crearEstudiante(estudiante, cursoIds, asignaturaIds));
    nuevos++;
  }
  return { mapa, nuevos };
}

function normalizarActividad(
  actividad: Actividad,
  mapaCursos: Map<string, string>,
  mapaAsignaturas: Map<string, string>,
  mapaCategorias: Map<string, string>
): Actividad {
  const cursoId = actividad.cursoId || '';
  const cursoMapeado = mapaCursos.get(cursoId) || mapaAsignaturas.get(cursoId) || cursoId;
  const asignaturaMapeada = actividad.asignaturaId
    ? mapaAsignaturas.get(actividad.asignaturaId) || actividad.asignaturaId
    : undefined;
  const categoriaMapeada = mapaCategorias.get(actividad.categoriaId || '') || actividad.categoriaId;
  return {
    ...actividad,
    cursoId: cursoMapeado,
    asignaturaId: asignaturaMapeada,
    categoriaId: categoriaMapeada,
  };
}

export function fusionarActividades(
  datos: BackupData,
  actividadesActuales: Actividad[],
  mapaCursos: Map<string, string>,
  mapaAsignaturas: Map<string, string>,
  mapaCategorias: Map<string, string>
): { mapa: Map<string, string>; nuevas: number } {
  const mapa = new Map<string, string>();
  let nuevas = 0;
  for (const actividad of datos.actividades || []) {
    const indice = actividadesActuales.findIndex((actual) => actual.id === actividad.id);
    const normalizada = normalizarActividad(
      actividad,
      mapaCursos,
      mapaAsignaturas,
      mapaCategorias
    );
    if (indice >= 0) actividadesActuales[indice] = normalizada;
    else {
      actividadesActuales.push(normalizada);
      nuevas++;
    }
    mapa.set(actividad.id, actividad.id);
  }
  return { mapa, nuevas };
}

export function fusionarCalificaciones(
  datos: BackupData,
  calificacionesActuales: Calificacion[],
  mapaActividades: Map<string, string>,
  mapaEstudiantes: Map<string, string>
): number {
  let nuevas = 0;
  for (const calificacion of datos.calificaciones || []) {
    const actividadId = mapaActividades.get(calificacion.actividadId) || calificacion.actividadId;
    const estudianteId = mapaEstudiantes.get(calificacion.estudianteId) || calificacion.estudianteId;
    const indice = calificacionesActuales.findIndex(
      (actual) => actual.actividadId === actividadId && actual.estudianteId === estudianteId
    );
    if (indice >= 0) {
      calificacionesActuales[indice] = {
        ...calificacionesActuales[indice],
        nota: calificacion.nota,
        observaciones: calificacion.observaciones,
      };
    } else {
      calificacionesActuales.push({ ...calificacion, actividadId, estudianteId });
      nuevas++;
    }
  }
  return nuevas;
}

export function fusionarEvaluacionesProfundas(
  datos: BackupData,
  evaluacionesActuales: EvaluacionProfundaDetalle[],
  mapaActividades: Map<string, string>,
  mapaEstudiantes: Map<string, string>
): void {
  for (const evaluacion of datos.evaluacionesProfundas || []) {
    const actividadId = mapaActividades.get(evaluacion.actividadId) || evaluacion.actividadId;
    const estudiantesDatos: EvaluacionProfundaDetalle['estudiantesDatos'] = {};
    for (const [estudianteId, datosEstudiante] of Object.entries(evaluacion.estudiantesDatos || {})) {
      estudiantesDatos[mapaEstudiantes.get(estudianteId) || estudianteId] = datosEstudiante;
    }
    const normalizada = { ...evaluacion, actividadId, estudiantesDatos };
    const indice = evaluacionesActuales.findIndex((actual) => actual.actividadId === actividadId);
    if (indice >= 0) evaluacionesActuales[indice] = normalizada;
    else evaluacionesActuales.push(normalizada);
  }
}
