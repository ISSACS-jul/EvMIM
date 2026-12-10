import type { Asignatura } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';
import { obtenerEstudiantes, escribirEstudiantes } from './studentsStore';
import {
  leerActividades,
  escribirActividades,
  leerCalificaciones,
  escribirCalificaciones,
} from './storeHelpers';

export function obtenerAsignaturas(cursoId?: string): Asignatura[] {
  const asignaturas = leerColeccion<Asignatura[]>(STORAGE_KEYS.ASIGNATURAS, []);
  if (cursoId) return asignaturas.filter((asignatura) => asignatura.cursoId === cursoId);
  return asignaturas;
}

export function agregarAsignatura(cursoId: string, nombre: string): Asignatura {
  const asignaturas = obtenerAsignaturas();
  const nuevaAsignatura: Asignatura = {
    id: 'asig_' + Date.now(),
    cursoId,
    nombre,
  };
  asignaturas.push(nuevaAsignatura);
  escribirColeccion(STORAGE_KEYS.ASIGNATURAS, asignaturas);
  return nuevaAsignatura;
}

export function actualizarAsignatura(asignatura: Asignatura): void {
  const asignaturas = obtenerAsignaturas().map((actual) =>
    actual.id === asignatura.id ? asignatura : actual
  );
  escribirColeccion(STORAGE_KEYS.ASIGNATURAS, asignaturas);
}

export function eliminarAsignatura(id: string): void {
  escribirColeccion(
    STORAGE_KEYS.ASIGNATURAS,
    obtenerAsignaturas().filter((asignatura) => asignatura.id !== id)
  );

  escribirEstudiantes(
    obtenerEstudiantes().map((estudiante) => ({
      ...estudiante,
      asignaturaIds: (estudiante.asignaturaIds || []).filter((asignaturaId) => asignaturaId !== id),
    }))
  );

  // Las actividades apuntan a la asignatura por asignaturaId o, por legado,
  // por el campo cursoId con semántica de objetivo.
  const actividades = leerActividades();
  const idsEliminados = new Set(
    actividades
      .filter((actividad) => actividad.asignaturaId === id || actividad.cursoId === id)
      .map((actividad) => actividad.id)
  );
  escribirActividades(
    actividades.filter(
      (actividad) => actividad.asignaturaId !== id && actividad.cursoId !== id
    )
  );

  escribirCalificaciones(
    leerCalificaciones().filter((calificacion) => !idsEliminados.has(calificacion.actividadId))
  );
}
