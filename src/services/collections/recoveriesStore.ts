import type { RecuperacionAcademica, PlanMejoraPeriodo, HabilitacionAnual } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';

function makeKey(estudianteId: string, objetivoId: string): string {
  return `${estudianteId}__${objetivoId}`;
}

export function obtenerRecuperaciones(): RecuperacionAcademica[] {
  return leerColeccion<RecuperacionAcademica[]>(STORAGE_KEYS.RECUPERACIONES, []);
}

export function obtenerRecuperacion(estudianteId: string, objetivoId: string): RecuperacionAcademica | null {
  if (!estudianteId || !objetivoId) return null;
  const list = obtenerRecuperaciones();
  return list.find((r) => r.estudianteId === estudianteId && r.objetivoId === objetivoId) || null;
}

export function guardarPlanMejora(
  estudianteId: string,
  objetivoId: string,
  period: number,
  plan: PlanMejoraPeriodo
): void {
  const list = obtenerRecuperaciones();
  const key = makeKey(estudianteId, objetivoId);
  const index = list.findIndex((r) => r.estudianteId === estudianteId && r.objetivoId === objetivoId);
  if (index >= 0) {
    list[index] = {
      ...list[index],
      planesMejora: { ...(list[index].planesMejora || {}), [period]: plan },
    };
  } else {
    list.push({ id: key, estudianteId: estudianteId, objetivoId, planesMejora: { [period]: plan } });
  }
  escribirColeccion(STORAGE_KEYS.RECUPERACIONES, list);
}

export function guardarHabilitacion(
  estudianteId: string,
  objetivoId: string,
  habilitacion: HabilitacionAnual
): void {
  const list = obtenerRecuperaciones();
  const key = makeKey(estudianteId, objetivoId);
  const index = list.findIndex((r) => r.estudianteId === estudianteId && r.objetivoId === objetivoId);
  if (index >= 0) {
    list[index] = { ...list[index], habilitacion };
  } else {
    list.push({ id: key, estudianteId: estudianteId, objetivoId, planesMejora: {}, habilitacion });
  }
  escribirColeccion(STORAGE_KEYS.RECUPERACIONES, list);
}
