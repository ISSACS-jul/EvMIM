import type { Actividad, Calificacion } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';

/**
 * Raw collection access used by cascade deletes. Kept separate from the
 * domain stores so cascade logic never depends on higher-level modules.
 */
export function leerActividades(): Actividad[] {
  return leerColeccion<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
}

export function escribirActividades(activities: Actividad[]): void {
  escribirColeccion(STORAGE_KEYS.ACTIVIDADES, activities);
}

export function leerCalificaciones(): Calificacion[] {
  return leerColeccion<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
}

export function escribirCalificaciones(scores: Calificacion[]): void {
  escribirColeccion(STORAGE_KEYS.CALIFICACIONES, scores);
}
