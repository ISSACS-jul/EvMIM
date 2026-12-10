import {
  Actividad,
  Calificacion,
  CategoriaEvaluacion,
  ConfiguracionSistema,
  Estudiante,
} from '../types';

export interface ResumenEstudiantePeriodo {
  estudiante: Estudiante;
  notaFinal: number;
  notasPorCat: Record<string, number>;
}

export interface MetricasGeneralesPeriodo {
  todasLasNotas: number[];
  estudiantesConNota: ResumenEstudiantePeriodo[];
  promedioGeneral: number;
  aprobadosCount: number;
  tasaAprobacion: string;
  notaMaxima: string;
  notaMinima: string;
  actividadesCalificadasCount: number;
  rangos: { name: string; value: number; itemStyle: { color: string } }[];
  radarIndicadores: { name: string; max: number }[];
  radarDatos: { name: string; value: number[] }[];
  nombresCategoriasBoxPlot: string[];
  datosBoxPlotCategorias: number[][];
}

export function calcularMetricasGeneralesPeriodo(
  estudiantes: Estudiante[],
  actividades: Actividad[],
  categorias: CategoriaEvaluacion[],
  calificaciones: Calificacion[],
  config: ConfiguracionSistema
): MetricasGeneralesPeriodo {
  const getNota = (estId: string, actId: string): number | undefined =>
    calificaciones.find(c => c.actividadId === actId && c.estudianteId === estId)?.nota;

  const estudiantesConNota: ResumenEstudiantePeriodo[] = [];

  for (const estudiante of estudiantes) {
    let sumaPonderada = 0;
    let pesoTotal = 0;
    const notasPorCat: Record<string, number> = {};

    for (const cat of categorias) {
      const actsCat = actividades.filter(a => a.categoriaId === cat.id);
      const notas = actsCat
        .map(a => getNota(estudiante.id, a.id))
        .filter((n): n is number => n !== undefined);

      if (notas.length > 0) {
        const promCat = notas.reduce((acc, curr) => acc + curr, 0) / notas.length;
        notasPorCat[cat.id] = promCat;
        sumaPonderada += promCat * (cat.pesoPorcentaje / 100);
        pesoTotal += cat.pesoPorcentaje;
      }
    }

    if (pesoTotal > 0) {
      estudiantesConNota.push({
        estudiante,
        notaFinal: sumaPonderada / (pesoTotal / 100),
        notasPorCat,
      });
    }
  }

  const promedioGeneral =
    estudiantesConNota.length > 0
      ? estudiantesConNota.reduce((acc, r) => acc + r.notaFinal, 0) / estudiantesConNota.length
      : 0;

  const aprobadosCount = estudiantesConNota.filter(r => r.notaFinal >= config.notaAprobatoria).length;
  const tasaAprobacion =
    estudiantesConNota.length > 0
      ? ((aprobadosCount / estudiantesConNota.length) * 100).toFixed(1)
      : '0';

  const todasLasNotas = actividades.flatMap(act =>
    calificaciones.filter(c => c.actividadId === act.id).map(c => c.nota)
  );

  const notaMaxima = todasLasNotas.length > 0 ? Math.max(...todasLasNotas).toFixed(1) : '—';
  const notaMinima = todasLasNotas.length > 0 ? Math.min(...todasLasNotas).toFixed(1) : '—';

  const actividadesCalificadasCount = actividades.filter(act =>
    calificaciones.some(c => c.actividadId === act.id)
  ).length;

  const rBajoMax = config.rangoBajoMax !== undefined ? config.rangoBajoMax : config.notaAprobatoria - 0.1;
  const rBasicoMax = config.rangoBasicoMax !== undefined ? config.rangoBasicoMax : 3.9;
  const rAltoMax = config.rangoAltoMax !== undefined ? config.rangoAltoMax : 4.5;

  const rangos = [
    {
      name: `Bajo (≤ ${rBajoMax})`,
      value: estudiantesConNota.filter(r => r.notaFinal <= rBajoMax).length,
      itemStyle: { color: '#f87171' },
    },
    {
      name: `Básico (>${rBajoMax} - ${rBasicoMax})`,
      value: estudiantesConNota.filter(r => r.notaFinal > rBajoMax && r.notaFinal <= rBasicoMax).length,
      itemStyle: { color: '#fbbf24' },
    },
    {
      name: `Alto (>${rBasicoMax} - ${rAltoMax})`,
      value: estudiantesConNota.filter(r => r.notaFinal > rBasicoMax && r.notaFinal <= rAltoMax).length,
      itemStyle: { color: '#60a5fa' },
    },
    {
      name: `Superior (>${rAltoMax})`,
      value: estudiantesConNota.filter(r => r.notaFinal > rAltoMax).length,
      itemStyle: { color: '#34d399' },
    },
  ].filter(r => r.value > 0);

  const radarIndicadores = categorias.map(c => ({
    name: `${c.nombre} (${c.pesoPorcentaje}%)`,
    max: config.maxNota,
  }));

  const radarValores = categorias.map(cat => {
    const notasCat = estudiantesConNota
      .map(e => e.notasPorCat[cat.id])
      .filter((n): n is number => n !== undefined);
    if (notasCat.length === 0) return 0;
    return Number((notasCat.reduce((acc, curr) => acc + curr, 0) / notasCat.length).toFixed(2));
  });

  const nombresCategoriasBoxPlot: string[] = [];
  const datosBoxPlotCategorias: number[][] = [];
  for (const cat of categorias) {
    if (!actividades.some(a => a.categoriaId === cat.id)) continue;
    const notasCat = estudiantesConNota
      .map(e => e.notasPorCat[cat.id])
      .filter((n): n is number => n !== undefined);
    if (notasCat.length > 0) {
      nombresCategoriasBoxPlot.push(`${cat.nombre} (${cat.pesoPorcentaje}%)`);
      datosBoxPlotCategorias.push(notasCat);
    }
  }

  return {
    todasLasNotas,
    estudiantesConNota,
    promedioGeneral,
    aprobadosCount,
    tasaAprobacion,
    notaMaxima,
    notaMinima,
    actividadesCalificadasCount,
    rangos,
    radarIndicadores,
    radarDatos: [{ name: 'Promedio del Grupo', value: radarValores }],
    nombresCategoriasBoxPlot,
    datosBoxPlotCategorias,
  };
}

export function calcularMetricasPorCategoria(
  categoriaId: string,
  estudiantes: Estudiante[],
  actividades: Actividad[],
  calificaciones: Calificacion[]
) {
  const actsDeCat = actividades.filter(a => a.categoriaId === categoriaId);
  const actsDeCatConNotas = actsDeCat
    .map(act => ({
      titulo: act.titulo,
      notas: calificaciones.filter(c => c.actividadId === act.id).map(c => c.nota),
    }))
    .filter(x => x.notas.length > 0);

  const estudiantesConNotaCat = estudiantes
    .map(est => {
      const notas = actsDeCat
        .map(a => calificaciones.find(c => c.actividadId === a.id && c.estudianteId === est.id)?.nota)
        .filter((n): n is number => n !== undefined);
      if (notas.length === 0) return null;
      return {
        estudiante: est,
        nota: notas.reduce((a, b) => a + b, 0) / notas.length,
      };
    })
    .filter((x): x is { estudiante: Estudiante; nota: number } => x !== null);

  const promedio =
    estudiantesConNotaCat.length > 0
      ? estudiantesConNotaCat.reduce((acc, curr) => acc + curr.nota, 0) / estudiantesConNotaCat.length
      : 0;

  return {
    totalActividades: actsDeCat.length,
    actsDeCatConNotas,
    estudiantesConNotaCat,
    promedio,
  };
}

export function calcularMetricasPorActividad(
  actividadId: string,
  estudiantes: Estudiante[],
  calificaciones: Calificacion[]
) {
  const notas = calificaciones.filter(c => c.actividadId === actividadId).map(c => c.nota);
  const calificados = estudiantes
    .map(est => {
      const cal = calificaciones.find(c => c.actividadId === actividadId && c.estudianteId === est.id);
      return cal ? { estudiante: est, nota: cal.nota } : null;
    })
    .filter((x): x is { estudiante: Estudiante; nota: number } => x !== null);

  const promedio = notas.length > 0 ? notas.reduce((a, b) => a + b, 0) / notas.length : 0;

  let mediana = 0;
  if (notas.length > 0) {
    const sorted = [...notas].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    mediana = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  return {
    notas,
    calificados,
    promedio,
    mediana,
    maxima: notas.length > 0 ? Math.max(...notas) : 0,
    minima: notas.length > 0 ? Math.min(...notas) : 0,
  };
}
