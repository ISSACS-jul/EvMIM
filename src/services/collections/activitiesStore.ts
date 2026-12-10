import type { Actividad, Asignatura } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';
import { leerCalificaciones, escribirCalificaciones } from './utilidadesStore';

export function obtenerActividades(objetivoId?: string, periodo?: number): Actividad[] {
  let actividades = leerColeccion<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
  if (objetivoId) {
    const asignaturas = leerColeccion<Asignatura[]>(STORAGE_KEYS.ASIGNATURAS, []);
    const asignaturaIdsDelCurso = asignaturas
      .filter((asignatura) => asignatura.cursoId === objetivoId)
      .map((asignatura) => asignatura.id);

    actividades = actividades.filter((actividad) => {
      const cursoId = actividad.cursoId || '';
      const asignaturaId = actividad.asignaturaId || '';
      return (
        cursoId === objetivoId ||
        asignaturaId === objetivoId ||
        asignaturaIdsDelCurso.includes(cursoId) ||
        (asignaturaId ? asignaturaIdsDelCurso.includes(asignaturaId) : false)
      );
    });
  }
  if (periodo) actividades = actividades.filter((actividad) => actividad.periodo === periodo);
  return actividades;
}

export function agregarActividad(actividad: Omit<Actividad, 'id'>): Actividad {
  const actividades = obtenerActividades();
  const normalizada: Actividad = {
    ...actividad,
    id: 'act_' + Date.now(),
    cursoId: actividad.cursoId || '',
    asignaturaId: actividad.asignaturaId,
    categoriaId: actividad.categoriaId || '',
  };
  actividades.push(normalizada);
  escribirColeccion(STORAGE_KEYS.ACTIVIDADES, actividades);
  return normalizada;
}

export function actualizarActividad(actividad: Actividad): void {
  const normalizada: Actividad = {
    ...actividad,
    cursoId: actividad.cursoId || '',
    asignaturaId: actividad.asignaturaId,
    categoriaId: actividad.categoriaId || '',
  };
  const actividades = obtenerActividades().map((actual) =>
    actual.id === normalizada.id ? normalizada : actual
  );
  escribirColeccion(STORAGE_KEYS.ACTIVIDADES, actividades);
}

export function eliminarActividad(id: string): void {
  escribirColeccion(
    STORAGE_KEYS.ACTIVIDADES,
    obtenerActividades().filter((actividad) => actividad.id !== id)
  );
  escribirCalificaciones(
    leerCalificaciones().filter((calificacion) => calificacion.actividadId !== id)
  );
}
