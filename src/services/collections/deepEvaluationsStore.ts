import type { EvaluacionProfundaDetalle } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';

export function obtenerTodasEvaluacionesProfundas(): EvaluacionProfundaDetalle[] {
  return leerColeccion<EvaluacionProfundaDetalle[]>(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, []);
}

export function obtenerEvaluacionProfunda(actividadId: string): EvaluacionProfundaDetalle | null {
  const list = obtenerTodasEvaluacionesProfundas();
  return list.find((evaluation) => evaluation.actividadId === actividadId) || null;
}

export function guardarEvaluacionProfunda(evaluation: EvaluacionProfundaDetalle): void {
  const list = obtenerTodasEvaluacionesProfundas();
  const index = list.findIndex((e) => e.actividadId === evaluation.actividadId);
  if (index >= 0) list[index] = evaluation;
  else list.push(evaluation);
  escribirColeccion(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, list);
}

export function eliminarEvaluacionProfunda(actividadId: string): void {
  const list = obtenerTodasEvaluacionesProfundas();
  escribirColeccion(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, list.filter((e) => e.actividadId !== actividadId));
}
