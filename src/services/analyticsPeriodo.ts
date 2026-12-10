import type {
  CategoriaEvaluacion,
  HabilitacionAnual,
  PlanMejoraPeriodo,
  RecuperacionAcademica,
} from '../types';
import { obtenerConfiguracion, obtenerCategorias } from './collections/configStore';
import { obtenerActividades } from './collections/activitiesStore';
import { obtenerCalificaciones } from './collections/scoresStore';
import { obtenerRecuperacion } from './collections/recoveriesStore';
import { redondearNota } from './scores';

function notaAprobada(registro: PlanMejoraPeriodo | HabilitacionAnual | undefined): number | null {
  if (!registro?.presenta || !registro.aprobo) return null;
  if (registro.nota === undefined || isNaN(registro.nota)) return null;
  return redondearNota(registro.nota);
}

function obtenerCalificacionesDelEstudiante(
  estudianteId: string,
  actividadesPeriodo: ReturnType<typeof obtenerActividades>
): Map<string, number> {
  const notas = new Map<string, number>();
  for (const actividad of actividadesPeriodo) {
    const calificacion = obtenerCalificaciones(actividad.id).find(
      (cal) => cal.estudianteId === estudianteId
    );
    if (calificacion) notas.set(actividad.id, calificacion.nota);
  }
  return notas;
}

function promedioPonderadoPorCategoria(
  actividadesPeriodo: ReturnType<typeof obtenerActividades>,
  notas: Map<string, number>,
  categorias: CategoriaEvaluacion[]
): number | null {
  let sumaPonderada = 0;
  let pesoTotal = 0;
  for (const categoria of categorias) {
    const notasCategoria = actividadesPeriodo
      .filter((actividad) => actividad.categoriaId === categoria.id)
      .map((actividad) => notas.get(actividad.id))
      .filter((nota): nota is number => nota !== undefined);
    if (notasCategoria.length === 0) continue;
    const promedio = notasCategoria.reduce((suma, nota) => suma + nota, 0) / notasCategoria.length;
    sumaPonderada += promedio * (categoria.pesoPorcentaje / 100);
    pesoTotal += categoria.pesoPorcentaje;
  }
  if (pesoTotal === 0) return null;
  return redondearNota(sumaPonderada / (pesoTotal / 100));
}

function calcularNotaPeriodo(
  estudianteId: string,
  periodo: number,
  categorias: CategoriaEvaluacion[],
  actividades: ReturnType<typeof obtenerActividades>,
  recuperacion: RecuperacionAcademica | null
): number | null {
  const notaPlan = notaAprobada(recuperacion?.planesMejora?.[periodo]);
  if (notaPlan !== null) return notaPlan;

  const actividadesPeriodo = actividades.filter((actividad) => actividad.periodo === periodo);
  if (actividadesPeriodo.length === 0) return null;

  const notas = obtenerCalificacionesDelEstudiante(estudianteId, actividadesPeriodo);
  if (notas.size === 0) return null;

  return promedioPonderadoPorCategoria(actividadesPeriodo, notas, categorias);
}

function calcularPromediosAnuales(
  estudianteId: string,
  cursoObjetivoId: string,
  cantidadPeriodos: number,
  pesos: number[],
  recuperacion: RecuperacionAcademica | null
): number {
  const config = obtenerConfiguracion();
  const categorias = obtenerCategorias();
  const actividades = obtenerActividades(cursoObjetivoId);

  let sumaPonderada = 0;
  let pesoTotal = 0;
  for (let periodo = 1; periodo <= cantidadPeriodos; periodo++) {
    const pesoPeriodo = pesos[periodo - 1] ?? 100 / cantidadPeriodos;
    const notaPeriodo = calcularNotaPeriodo(
      estudianteId,
      periodo,
      categorias,
      actividades,
      recuperacion
    );
    const notaEfectiva = notaPeriodo !== null ? notaPeriodo : config.minNota;
    sumaPonderada += notaEfectiva * (pesoPeriodo / 100);
    pesoTotal += pesoPeriodo;
  }
  if (pesoTotal <= 0) return config.minNota;
  return redondearNota(sumaPonderada / (pesoTotal / 100));
}

/**
 * Promedio anual acumulado considerando planes de mejora y habilitaciones.
 */
export function calcularPromedioAnual(estudianteId: string, cursoObjetivoId: string): number {
  const config = obtenerConfiguracion();
  const recuperacion = obtenerRecuperacion(estudianteId, cursoObjetivoId);

  const notaHabilitacion = notaAprobada(recuperacion?.habilitacion);
  if (notaHabilitacion !== null) return notaHabilitacion;

  const cantidadPeriodos = Math.max(1, config.cantidadPeriodos || 4);
  const pesos = config.pesosPeriodos || [];
  return calcularPromediosAnuales(
    estudianteId,
    cursoObjetivoId,
    cantidadPeriodos,
    pesos,
    recuperacion
  );
}

function calcularSumaPeriodosPrevios(
  estudianteId: string,
  cursoObjetivoId: string,
  periodoActual: number,
  totalPeriodos: number,
  pesos: number[],
  recuperacion: RecuperacionAcademica | null
): number {
  const config = obtenerConfiguracion();
  const categorias = obtenerCategorias();
  const actividades = obtenerActividades(cursoObjetivoId);

  let sumaPonderada = 0;
  for (let periodo = 1; periodo < periodoActual; periodo++) {
    const pesoPeriodo = pesos[periodo - 1] ?? 100 / totalPeriodos;
    const notaPeriodo = calcularNotaPeriodo(
      estudianteId,
      periodo,
      categorias,
      actividades,
      recuperacion
    );
    const notaEfectiva = notaPeriodo !== null ? notaPeriodo : config.minNota;
    sumaPonderada += notaEfectiva * (pesoPeriodo / 100);
  }
  return sumaPonderada;
}

/**
 * Nota necesaria en el período final para aprobar el año.
 */
export function calcularNotaNecesariaParaAnio(
  estudianteId: string,
  cursoObjetivoId: string,
  periodoActual: number
): { notaNecesariaAnio: number; yaAproboAnio: boolean } | null {
  const config = obtenerConfiguracion();
  const totalPeriodos = Math.max(1, config.cantidadPeriodos || 4);
  if (periodoActual < totalPeriodos) return null;

  const pesos = config.pesosPeriodos || [];
  const recuperacion = obtenerRecuperacion(estudianteId, cursoObjetivoId);
  const sumaPrevia = calcularSumaPeriodosPrevios(
    estudianteId,
    cursoObjetivoId,
    periodoActual,
    totalPeriodos,
    pesos,
    recuperacion
  );

  const pesoUltimo = pesos[totalPeriodos - 1] ?? 100 / totalPeriodos;
  if (pesoUltimo <= 0) return null;

  const requerido = (config.notaAprobatoria - sumaPrevia) / (pesoUltimo / 100);
  const yaAproboAnio = requerido <= config.minNota;
  const notaNecesariaAnio = redondearNota(Math.max(config.minNota, requerido));
  return { notaNecesariaAnio, yaAproboAnio };
}

export { notaAprobada };
