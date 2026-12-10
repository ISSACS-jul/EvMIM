import type { Curso } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';
import { obtenerAnios } from './schoolYearsStore';
import { obtenerAsignaturas, eliminarAsignatura } from './subjectsStore';
import { obtenerEstudiantes, escribirEstudiantes } from './studentsStore';
import {
  leerActividades,
  escribirActividades,
  leerCalificaciones,
  escribirCalificaciones,
} from './storeHelpers';

const ANIO_RESPALDO_ID = 'anio_2026';

function resolverAnioId(curso: Curso): string {
  return curso.anioId || ANIO_RESPALDO_ID;
}

export function obtenerCursos(anioId?: string): Curso[] {
  const cursos = leerColeccion<Curso[]>(STORAGE_KEYS.CURSOS, []).map((curso) => {
    const anio = resolverAnioId(curso);
    return { ...curso, anioId: anio };
  });
  if (anioId) return cursos.filter((curso) => curso.anioId === anioId);
  return cursos;
}

export function agregarCurso(nombre: string, anioIdONumero: string | number): Curso {
  const cursos = obtenerCursos();
  const anios = obtenerAnios();
  let anioId = typeof anioIdONumero === 'string' ? anioIdONumero : 'anio_' + anioIdONumero;
  if (!anios.some((anio) => anio.id === anioId) && anios.length > 0) {
    anioId = anios[0].id;
  }

  const nuevoCurso: Curso = {
    id: 'c_' + Date.now(),
    nombre,
    anioId,
    periodoActual: 1,
  };
  cursos.push(nuevoCurso);
  escribirColeccion(STORAGE_KEYS.CURSOS, cursos);
  return nuevoCurso;
}

export function actualizarCurso(curso: Curso): void {
  const cursos = obtenerCursos().map((actual) =>
    actual.id === curso.id ? curso : actual
  );
  escribirColeccion(STORAGE_KEYS.CURSOS, cursos);
}

export function eliminarCurso(id: string): void {
  escribirColeccion(STORAGE_KEYS.CURSOS, obtenerCursos().filter((curso) => curso.id !== id));

  for (const asignatura of obtenerAsignaturas(id)) {
    eliminarAsignatura(asignatura.id);
  }

  escribirEstudiantes(
    obtenerEstudiantes().map((estudiante) => {
      const cursoIds = estudiante.cursoIds || [];
      return cursoIds.includes(id)
        ? { ...estudiante, cursoIds: cursoIds.filter((cursoId) => cursoId !== id) }
        : estudiante;
    })
  );

  const actividades = leerActividades();
  const actividadesEliminadas = new Set(
    actividades.filter((actividad) => actividad.cursoId === id).map((actividad) => actividad.id)
  );
  escribirActividades(actividades.filter((actividad) => actividad.cursoId !== id));

  escribirCalificaciones(
    leerCalificaciones().filter((calificacion) => !actividadesEliminadas.has(calificacion.actividadId))
  );
}

export { resolverAnioId };
