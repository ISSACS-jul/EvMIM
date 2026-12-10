import React from 'react';
import { TrendingUp } from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import {
  Actividad,
  Calificacion,
  CategoriaEvaluacion,
  ConfiguracionSistema,
  ResumenEstudiante,
} from '../../types';

export interface ItemHistorialCalificacion extends Calificacion {
  actividad: Actividad;
  categoria?: CategoriaEvaluacion;
}

interface FichaGraficosHistorialProps {
  datosResumen: ResumenEstudiante;
  categorias: CategoriaEvaluacion[];
  historial: ItemHistorialCalificacion[];
  config: ConfiguracionSistema;
}

export const FichaGraficosHistorial: React.FC<FichaGraficosHistorialProps> = ({
  datosResumen,
  categorias,
  historial,
  config,
}) => {
  const { promedioPeriodoActual, promediosPorPeriodo, promediosPorCategoria } = datosResumen;
  const textStyle = { color: '#94a3b8', fontSize: 11 };

  const lineChartOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#1e293b',
      borderColor: '#334155',
      textStyle: { color: '#e2e8f0' },
    },
    grid: { left: '12%', right: '5%', top: '15%', bottom: '15%' },
    xAxis: {
      type: 'category',
      data: Array.from({ length: config.cantidadPeriodos || 3 }, (_, i) => `P${i + 1}`),
      axisLabel: textStyle,
      axisLine: { lineStyle: { color: '#334155' } },
    },
    yAxis: {
      type: 'value',
      min: config.minNota,
      max: config.maxNota,
      axisLabel: textStyle,
      splitLine: { lineStyle: { color: '#1e293b', type: 'dashed' } },
    },
    series: [
      {
        name: 'Promedio',
        type: 'line',
        smooth: true,
        data: Array.from(
          { length: config.cantidadPeriodos || 3 },
          (_, i) => promediosPorPeriodo?.[i + 1] || 0
        ),
        lineStyle: { color: '#38bdf8', width: 2.5 },
        itemStyle: { color: '#38bdf8' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#38bdf833' },
              { offset: 1, color: '#38bdf800' },
            ],
          },
        },
        markLine: {
          silent: true,
          data: [
            {
              yAxis: config.notaAprobatoria,
              lineStyle: { color: '#fbbf24', type: 'dashed' },
              label: { formatter: 'Aprobatoria', color: '#fbbf24' },
            },
          ],
        },
      },
    ],
  };

  const radarIndicadores =
    categorias.length > 0
      ? categorias.map(c => ({ name: c.nombre, max: config.maxNota }))
      : [{ name: 'General', max: config.maxNota }];

  const radarOption = {
    backgroundColor: 'transparent',
    tooltip: { backgroundColor: '#1e293b', borderColor: '#334155', textStyle: { color: '#e2e8f0' } },
    radar: {
      indicator: radarIndicadores,
      axisName: { color: '#64748b', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1e293b' } },
      splitArea: { areaStyle: { color: ['#1e293b44', '#0f172a44'] } },
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value:
              categorias.length > 0
                ? categorias.map(c => promediosPorCategoria?.[c.id] || 0)
                : [promedioPeriodoActual],
            name: 'Desempeño',
            areaStyle: { color: '#38bdf833' },
            lineStyle: { color: '#38bdf8', width: 2 },
            itemStyle: { color: '#38bdf8' },
          },
        ],
      },
    ],
  };

  const getNotaBg = (nota: number) => {
    if (nota >= config.notaAprobatoria) return 'bg-emerald-500/20 text-emerald-400';
    if (nota >= config.notaAprobatoria * 0.85) return 'bg-amber-500/20 text-amber-400';
    return 'bg-rose-500/20 text-rose-400';
  };

  return (
    <>
      {/* Gráficos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700">
          <h3 className="text-sm font-semibold text-slate-400 mb-2">Evolución por Periodo</h3>
          <ReactECharts option={lineChartOption} style={{ height: '220px' }} />
        </div>
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700">
          <h3 className="text-sm font-semibold text-slate-400 mb-2">Desempeño por Categoría</h3>
          <ReactECharts option={radarOption} style={{ height: '220px' }} />
        </div>
      </div>

      {/* Historial */}
      <div>
        <h3 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-sky-500" /> Historial Cronológico
        </h3>
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {historial.length === 0 && (
            <p className="text-sm text-slate-600 text-center py-4">Sin calificaciones registradas.</p>
          )}
          {historial.map((h, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 hover:border-slate-600 transition"
            >
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: h.categoria?.color || '#64748b' }}
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-200 truncate">
                  {h.actividad.titulo}
                </div>
                <div className="text-xs text-slate-500">
                  {h.categoria?.nombre} · P{h.actividad.periodo} · {h.actividad.fechaCalificacion}
                </div>
                {h.observaciones && (
                  <div className="text-xs text-slate-600 italic mt-0.5">"{h.observaciones}"</div>
                )}
              </div>
              <div className={`text-sm font-bold px-3 py-1 rounded-lg ${getNotaBg(h.nota)}`}>
                {h.nota.toFixed(1)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
