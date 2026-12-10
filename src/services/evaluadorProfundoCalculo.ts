import { CriterioRubrica, Estudiante, ConfiguracionSistema } from '../types';

export type ModoEvaluacionProfunda = 'aciertos' | 'preguntas' | 'rubrica';

export interface ParametrosCalculoProfundo {
  modo: ModoEvaluacionProfunda;
  totalPreguntasOriginal: number;
  preguntasExcluidas: number[];
  normalizacionActiva: boolean;
  estudianteReferenciaId: string;
  bonificacionPuntos: number;
  criteriosRubrica: CriterioRubrica[];
  aciertosPorEstudiante: Record<string, number>;
  respuestasPorPregunta: Record<string, Record<number, boolean>>;
  notasRubrica: Record<string, Record<string, number>>;
  config: ConfiguracionSistema;
}

export function calcularTotalPreguntasEvaluadas(
  totalPreguntasOriginal: number,
  preguntasExcluidas: number[]
): number {
  return Math.max(
    1,
    totalPreguntasOriginal - preguntasExcluidas.filter(p => p <= totalPreguntasOriginal).length
  );
}

export function obtenerAciertosEstudiante(
  estId: string,
  params: Pick<
    ParametrosCalculoProfundo,
    'modo' | 'totalPreguntasOriginal' | 'preguntasExcluidas' | 'aciertosPorEstudiante' | 'respuestasPorPregunta'
  >
): number {
  const totalEvaluadas = calcularTotalPreguntasEvaluadas(
    params.totalPreguntasOriginal,
    params.preguntasExcluidas
  );

  if (params.modo === 'aciertos') {
    const raw = params.aciertosPorEstudiante[estId] ?? 0;
    return Math.min(raw, totalEvaluadas);
  }

  const respuestas = params.respuestasPorPregunta[estId] || {};
  let correctas = 0;
  for (let i = 1; i <= params.totalPreguntasOriginal; i++) {
    if (!params.preguntasExcluidas.includes(i) && respuestas[i] === true) {
      correctas++;
    }
  }
  return correctas;
}

export function calcularMejorAciertoGrupo(
  estudiantes: Estudiante[],
  params: Pick<
    ParametrosCalculoProfundo,
    'modo' | 'totalPreguntasOriginal' | 'preguntasExcluidas' | 'aciertosPorEstudiante' | 'respuestasPorPregunta'
  >
): number {
  const totalEvaluadas = calcularTotalPreguntasEvaluadas(
    params.totalPreguntasOriginal,
    params.preguntasExcluidas
  );
  if (estudiantes.length === 0) return 1;
  let max = 0;
  for (const est of estudiantes) {
    const aciertos = obtenerAciertosEstudiante(est.id, params);
    if (aciertos > max) max = aciertos;
  }
  return max > 0 ? max : totalEvaluadas;
}

export function calcularAciertosReferencia(
  estudiantes: Estudiante[],
  params: Pick<
    ParametrosCalculoProfundo,
    | 'modo'
    | 'totalPreguntasOriginal'
    | 'preguntasExcluidas'
    | 'normalizacionActiva'
    | 'estudianteReferenciaId'
    | 'aciertosPorEstudiante'
    | 'respuestasPorPregunta'
  >
): number {
  const totalEvaluadas = calcularTotalPreguntasEvaluadas(
    params.totalPreguntasOriginal,
    params.preguntasExcluidas
  );
  if (!params.normalizacionActiva) return totalEvaluadas;

  const mejorGrupo = calcularMejorAciertoGrupo(estudiantes, params);
  if (params.estudianteReferenciaId === 'auto' || !params.estudianteReferenciaId) {
    return mejorGrupo;
  }
  const aciertosRef = obtenerAciertosEstudiante(params.estudianteReferenciaId, params);
  return aciertosRef > 0 ? aciertosRef : mejorGrupo;
}

export function calcularNotaEstudianteProfunda(
  estId: string,
  aciertosReferencia: number,
  params: ParametrosCalculoProfundo
): number {
  const { config, bonificacionPuntos, modo } = params;

  if (modo === 'rubrica') {
    const sumaPesos = params.criteriosRubrica.reduce(
      (acc, c) => acc + (Number(c.pesoPorcentaje) || 0),
      0
    );
    if (params.criteriosRubrica.length === 0 || sumaPesos <= 0) return config.minNota;

    let sumaPonderada = 0;
    for (const crit of params.criteriosRubrica) {
      const notaCrit = params.notasRubrica[estId]?.[crit.id] ?? config.minNota;
      sumaPonderada += notaCrit * (Number(crit.pesoPorcentaje) || 0);
    }
    const notaBase = sumaPonderada / sumaPesos;
    const notaFinal = Math.min(config.maxNota, Math.max(config.minNota, notaBase + bonificacionPuntos));
    return Number(notaFinal.toFixed(2));
  }

  const aciertos = obtenerAciertosEstudiante(estId, params);
  const totalEvaluadas = calcularTotalPreguntasEvaluadas(
    params.totalPreguntasOriginal,
    params.preguntasExcluidas
  );
  const divisor = params.normalizacionActiva
    ? Math.max(1, aciertosReferencia)
    : Math.max(1, totalEvaluadas);

  const notaBase = ((config.maxNota - config.minNota) / divisor) * aciertos + config.minNota;
  const notaFinal = Math.min(config.maxNota, Math.max(config.minNota, notaBase + bonificacionPuntos));
  return Number(notaFinal.toFixed(2));
}

export interface AnalisisPreguntaItem {
  numero: number;
  aciertos: number;
  total: number;
  porcentaje: number;
  excluida: boolean;
}

export function analizarPreguntasGrupo(
  estudiantes: Estudiante[],
  totalPreguntasOriginal: number,
  respuestasPorPregunta: Record<string, Record<number, boolean>>,
  preguntasExcluidas: number[]
): AnalisisPreguntaItem[] {
  if (estudiantes.length === 0) return [];
  const items: AnalisisPreguntaItem[] = [];
  for (let p = 1; p <= totalPreguntasOriginal; p++) {
    const aciertos = estudiantes.filter(e => respuestasPorPregunta[e.id]?.[p] === true).length;
    const porcentaje = Math.round((aciertos / estudiantes.length) * 100);
    items.push({
      numero: p,
      aciertos,
      total: estudiantes.length,
      porcentaje,
      excluida: preguntasExcluidas.includes(p),
    });
  }
  return items;
}
