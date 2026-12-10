import type { Actividad, Calificacion } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';

/**
 * Acceso crudo a colecciones usado por eliminaciones en cascada. Separado de las
 * stores de dominio para que la lógica en cascada nunca dependa de módulos de nivel superior.
 */
export function leerActividades(): Actividad[] {
  return leerColeccion<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
}

export function escribirActividades(actividades: Actividad[]): void {
  escribirColeccion(STORAGE_KEYS.ACTIVIDADES, actividades);
}

export function leerCalificaciones(): Calificacion[] {
  return leerColeccion<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
}

export function escribirCalificaciones(calificaciones: Calificacion[]): void {
  escribirColeccion(STORAGE_KEYS.CALIFICACIONES, calificaciones);
}