import type { Asignatura, Curso, Estudiante, MatriculaEstudiante } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';
import { leerCalificaciones, escribirCalificaciones } from './utilidadesStore';

function obtenerCursoIds(estudiante: Estudiante): string[] {
  if (Array.isArray(estudiante.cursoIds)) return estudiante.cursoIds;
  return [];
}

function construirMatriculasHistoricas(
  estudiante: Estudiante,
  cursoIds: string[],
  cursos: Curso[],
  asignaturas: Asignatura[]
): MatriculaEstudiante[] {
  const matriculas: MatriculaEstudiante[] = [];
  for (const cursoId of cursoIds) {
    const curso = cursos.find((candidato) => candidato.id === cursoId);
    const asignaturaIdsDelCurso = asignaturas
      .filter((asignatura) => asignatura.cursoId === cursoId)
      .map((asignatura) => asignatura.id);
    const asignaturasActuales = estudiante.asignaturaIds || [];
    const inscritas = asignaturaIdsDelCurso.filter((asignaturaId) =>
      asignaturasActuales.includes(asignaturaId)
    );
    matriculas.push({
      anioId: curso?.anioId || 'anio_2026',
      cursoId,
      asignaturaIds: inscritas.length > 0 ? inscritas : asignaturaIdsDelCurso,
    });
  }
  return matriculas;
}

export function normalizarEstudiante(
  estudiante: Estudiante,
  cursos: Curso[],
  asignaturas: Asignatura[]
): Estudiante {
  const cursoIds = obtenerCursoIds(estudiante);
  let matriculas = Array.isArray(estudiante.matriculas) ? [...estudiante.matriculas] : [];
  if (matriculas.length === 0 && cursoIds.length > 0) {
    matriculas = construirMatriculasHistoricas(estudiante, cursoIds, cursos, asignaturas);
  }

  const cursosMatriculados = matriculas
    .map((matricula) => matricula.cursoId)
    .filter((id): id is string => Boolean(id));
  const asignaturasMatriculadas = matriculas
    .flatMap((matricula) => matricula.asignaturaIds || [])
    .filter((id): id is string => Boolean(id));

  const cursoIdsUnidos = Array.from(new Set([...cursoIds, ...cursosMatriculados]));
  const asignaturaIdsUnidos = Array.from(
    new Set([...(estudiante.asignaturaIds || []), ...asignaturasMatriculadas])
  );

  return {
    ...estudiante,
    cursoIds: cursoIdsUnidos,
    asignaturaIds: asignaturaIdsUnidos,
    matriculas,
  };
}

function compararPorNombre(a: Estudiante, b: Estudiante): number {
  const porApellido = (a.apellido || '').localeCompare(b.apellido || '', 'es', { sensitivity: 'base' });
  if (porApellido !== 0) return porApellido;
  return (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' });
}

export function obtenerEstudiantes(cursoId?: string, anioId?: string): Estudiante[] {
  const raw = leerColeccion<Estudiante[]>(STORAGE_KEYS.ESTUDIANTES, []);
  const cursos = leerColeccion<Curso[]>(STORAGE_KEYS.CURSOS, []);
  const asignaturas = leerColeccion<Asignatura[]>(STORAGE_KEYS.ASIGNATURAS, []);
  const estudiantes = raw
    .map((estudiante) => normalizarEstudiante(estudiante, cursos, asignaturas))
    .sort(compararPorNombre);

  if (cursoId && anioId) return filtrarPorCursoYAnio(estudiantes, cursoId, anioId);
  if (cursoId) return filtrarPorObjetivo(estudiantes, cursoId, asignaturas);
  if (anioId) {
    return estudiantes.filter((estudiante) =>
      estudiante.matriculas?.some((matricula) => matricula.anioId === anioId)
    );
  }
  return estudiantes;
}

function filtrarPorCursoYAnio(
  estudiantes: Estudiante[],
  cursoId: string,
  anioId: string
): Estudiante[] {
  return estudiantes.filter(
    (estudiante) =>
      estudiante.matriculas?.some(
        (matricula) => matricula.cursoId === cursoId && matricula.anioId === anioId
      ) ||
      ((estudiante.cursoIds || []).includes(cursoId) &&
        (!estudiante.matriculas || estudiante.matriculas.length === 0))
  );
}

function filtrarPorObjetivo(
  estudiantes: Estudiante[],
  objetivoId: string,
  asignaturas: Asignatura[]
): Estudiante[] {
  const asignatura = asignaturas.find((candidata) => candidata.id === objetivoId);
  if (!asignatura) {
    return estudiantes.filter((estudiante) => (estudiante.cursoIds || []).includes(objetivoId));
  }
  const cursoPadreId = asignatura.cursoId;
  const estudiantesDelCurso = estudiantes.filter((estudiante) =>
    (estudiante.cursoIds || []).includes(cursoPadreId)
  );
  return estudiantesDelCurso.filter(
    (estudiante) =>
      !estudiante.asignaturaIds ||
      estudiante.asignaturaIds.length === 0 ||
      estudiante.asignaturaIds.includes(asignatura.id)
  );
}

export function escribirEstudiantes(estudiantes: Estudiante[]): void {
  escribirColeccion(STORAGE_KEYS.ESTUDIANTES, estudiantes);
}

export function agregarEstudiante(data: Omit<Estudiante, 'id'>): Estudiante {
  const estudiantes = obtenerEstudiantes();
  const cursoIds = Array.isArray(data.cursoIds) ? data.cursoIds : [];
  const asignaturaIds = Array.isArray(data.asignaturaIds) ? data.asignaturaIds : [];
  const nuevoEstudiante: Estudiante = {
    ...data,
    id: 'est_' + Date.now(),
    cursoIds,
    asignaturaIds,
    matriculas: Array.isArray(data.matriculas) ? data.matriculas : [],
  };
  estudiantes.push(nuevoEstudiante);
  escribirEstudiantes(estudiantes);
  return nuevoEstudiante;
}

export function actualizarEstudiante(id: string, changes: Partial<Omit<Estudiante, 'id'>>): void {
  const estudiantes = obtenerEstudiantes().map((estudiante) => {
    if (estudiante.id !== id) return estudiante;
    const actualizado = { ...estudiante, ...changes };
    const cursoIds = Array.isArray(actualizado.cursoIds) ? actualizado.cursoIds : [];
    const asignaturaIds = Array.isArray(actualizado.asignaturaIds) ? actualizado.asignaturaIds : [];
    return {
      ...actualizado,
      cursoIds,
      asignaturaIds,
      matriculas: Array.isArray(actualizado.matriculas) ? actualizado.matriculas : [],
    };
  });
  escribirEstudiantes(estudiantes);
}

export function eliminarEstudiante(id: string): void {
  const estudiantes = obtenerEstudiantes().filter((estudiante) => estudiante.id !== id);
  escribirEstudiantes(estudiantes);
  const calificaciones = leerCalificaciones().filter((calificacion) => calificacion.estudianteId !== id);
  escribirCalificaciones(calificaciones);
}
