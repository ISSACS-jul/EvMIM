import type {
  Actividad,
  Calificacion,
  CategoriaEvaluacion,
  ConfiguracionSistema,
  RecuperacionAcademica,
} from '../types';
import { obtenerCalificaciones } from './collections/scoresStore';
import { redondearNota } from './scores';
import { notaAprobada } from './analyticsPeriodo';

function obtenerNotasPeriodo(
  estudianteId: string,
  actividadesPeriodo: Actividad[]
): Calificacion[] {
  return actividadesPeriodo
    .map((actividad) =>
      obtenerCalificaciones(actividad.id).find((cal) => cal.estudianteId === estudianteId)
    )
    .filter((calificacion): calificacion is Calificacion => calificacion !== undefined);
}

function promedioPonderadoCategorias(
  notas: Calificacion[],
  actividadesPeriodo: Actividad[],
  categorias: CategoriaEvaluacion[]
): number | null {
  let sumaPonderada = 0;
  let pesoTotal = 0;
  for (const categoria of categorias) {
    const notasCategoria = notas
      .filter((calificacion) => {
        const actividad = actividadesPeriodo.find((a) => a.id === calificacion.actividadId);
        return actividad?.categoriaId === categoria.id;
      })
      .map((calificacion) => calificacion.nota);
    if (notasCategoria.length === 0) continue;
    const promedio = notasCategoria.reduce((suma, nota) => suma + nota, 0) / notasCategoria.length;
    sumaPonderada += promedio * (categoria.pesoPorcentaje / 100);
    pesoTotal += categoria.pesoPorcentaje;
  }
  return pesoTotal === 0 ? null : redondearNota(sumaPonderada / (pesoTotal / 100));
}

export function calcularNotaPeriodo(
  estudianteId: string,
  periodo: number,
  categorias: CategoriaEvaluacion[],
  actividades: Actividad[],
  recuperacion: RecuperacionAcademica | null
): number | null {
  const notaPlan = notaAprobada(recuperacion?.planesMejora?.[periodo]);
  if (notaPlan !== null) return notaPlan;
  const actividadesPeriodo = actividades.filter((actividad) => actividad.periodo === periodo);
  if (actividadesPeriodo.length === 0) return null;
  const notas = obtenerNotasPeriodo(estudianteId, actividadesPeriodo);
  if (notas.length === 0) return null;
  return promedioPonderadoCategorias(notas, actividadesPeriodo, categorias);
}

export function calcularPromediosPorPeriodo(
  estudianteId: string,
  periodoActual: number,
  promedioActual: number,
  config: ConfiguracionSistema,
  categorias: CategoriaEvaluacion[],
  actividades: Actividad[],
  recuperacion: RecuperacionAcademica | null
): Record<number, number> {
  const promedios: Record<number, number> = {};
  for (let periodo = 1; periodo <= config.cantidadPeriodos; periodo++) {
    if (periodo === periodoActual) {
      promedios[periodo] = promedioActual;
      continue;
    }
    const notaPeriodo = calcularNotaPeriodo(
      estudianteId,
      periodo,
      categorias,
      actividades,
      recuperacion
    );
    promedios[periodo] = notaPeriodo ?? 0;
  }
  return promedios;
}
