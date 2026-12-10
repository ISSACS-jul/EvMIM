import type { Calificacion } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';

const INDICE_POR_ACTIVIDAD: Map<string, Calificacion[]> = new Map();

function reconstruirIndice(): void {
  INDICE_POR_ACTIVIDAD.clear();
  const calificaciones = leerColeccion<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
  for (const calificacion of calificaciones) {
    let grupo = INDICE_POR_ACTIVIDAD.get(calificacion.actividadId);
    if (!grupo) {
      grupo = [];
      INDICE_POR_ACTIVIDAD.set(calificacion.actividadId, grupo);
    }
    grupo.push(calificacion);
  }
}

export function obtenerCalificaciones(actividadId?: string): Calificacion[] {
  const todas = leerColeccion<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
  if (!actividadId) return todas;
  if (INDICE_POR_ACTIVIDAD.size === 0) reconstruirIndice();
  return INDICE_POR_ACTIVIDAD.get(actividadId) || [];
}

export function guardarLoteCalificaciones(
  lote: { estudianteId: string; actividadId: string; nota: number; observaciones?: string }[]
): void {
  const existentes = leerColeccion<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
  const porClave = new Map<string, Calificacion>();
  for (const calificacion of existentes) {
    porClave.set(`${calificacion.actividadId}_${calificacion.estudianteId}`, calificacion);
  }

  for (const item of lote) {
    const clave = `${item.actividadId}_${item.estudianteId}`;
    const existente = porClave.get(clave);
    if (existente) {
      existente.nota = item.nota;
      existente.observaciones = item.observaciones;
    } else {
      porClave.set(clave, {
        id: 'cal_' + Math.random().toString(36).substring(2, 9),
        actividadId: item.actividadId,
        estudianteId: item.estudianteId,
        nota: item.nota,
        observaciones: item.observaciones,
      });
    }
  }

  escribirColeccion(STORAGE_KEYS.CALIFICACIONES, Array.from(porClave.values()));
  INDICE_POR_ACTIVIDAD.clear();
}
