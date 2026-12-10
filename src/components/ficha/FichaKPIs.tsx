import React from 'react';
import { ConfiguracionSistema, ResumenEstudiante } from '../../types';

interface FichaKPIsProps {
  datosResumen: ResumenEstudiante;
  totalActividades: number;
  config: ConfiguracionSistema;
}

export const FichaKPIs: React.FC<FichaKPIsProps> = ({
  datosResumen,
  totalActividades,
  config,
}) => {
  const {
    estadoAprobacion,
    promedioPeriodoActual,
    notaNecesariaEstimada,
    promedioAcumuladoAnio,
    notaNecesariaAnio,
    yaAproboAnio,
  } = datosResumen;

  const getNotaBg = (nota: number) => {
    if (nota >= config.notaAprobatoria) return 'bg-emerald-500/20 text-emerald-400';
    if (nota >= config.notaAprobatoria * 0.85) return 'bg-amber-500/20 text-amber-400';
    return 'bg-rose-500/20 text-rose-400';
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      <div className={`p-4 rounded-xl border ${getNotaBg(promedioPeriodoActual)} border-current/20`}>
        <div className="text-xs font-medium opacity-70 mb-1">Promedio Periodo Actual</div>
        <div className="text-3xl font-black">{promedioPeriodoActual.toFixed(2)}</div>
      </div>

      {notaNecesariaEstimada !== undefined && estadoAprobacion !== 'aprobado' && (
        <div className="p-4 rounded-xl border bg-amber-500/20 text-amber-300 border-amber-500/30">
          <div className="text-xs font-medium opacity-70 mb-1">Necesita en el Periodo</div>
          <div className="text-3xl font-black">{notaNecesariaEstimada.toFixed(2)}</div>
          {notaNecesariaEstimada > config.maxNota && (
            <div className="text-xs mt-1 font-semibold text-rose-400">Supera el máximo posible</div>
          )}
        </div>
      )}

      {promedioAcumuladoAnio !== undefined && (
        <div className={`p-4 rounded-xl border ${getNotaBg(promedioAcumuladoAnio)} border-current/20`}>
          <div className="text-xs font-medium opacity-75 mb-1">Acumulado Año</div>
          <div className="text-3xl font-black">{promedioAcumuladoAnio.toFixed(2)}</div>
          <div className="text-[11px] opacity-75 mt-0.5">Vacíos asumidos en {config.minNota}</div>
        </div>
      )}

      {notaNecesariaAnio !== undefined && (
        <div
          className={`p-4 rounded-xl border ${
            yaAproboAnio
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
              : notaNecesariaAnio > config.maxNota
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
              : 'bg-sky-500/20 text-sky-300 border-sky-500/30'
          }`}
        >
          <div className="text-xs font-medium opacity-80 mb-1">Meta Definitiva Año</div>
          <div className="text-3xl font-black">
            {yaAproboAnio ? '✓ Aprobado' : notaNecesariaAnio.toFixed(2)}
          </div>
          <div className="text-[11px] opacity-80 mt-0.5">
            {yaAproboAnio
              ? 'Ya superó la nota mínima anual'
              : notaNecesariaAnio > config.maxNota
              ? `Supera el máx. (${config.maxNota})`
              : `Para aprobar el año (≥ ${config.notaAprobatoria})`}
          </div>
        </div>
      )}

      <div className="p-4 rounded-xl border bg-slate-700/50 border-slate-700 text-slate-300">
        <div className="text-xs font-medium text-slate-500 mb-1">Actividades</div>
        <div className="text-3xl font-black">{totalActividades}</div>
      </div>

      <div className="p-4 rounded-xl border bg-slate-700/50 border-slate-700 text-slate-300">
        <div className="text-xs font-medium text-slate-500 mb-1">Escala</div>
        <div className="text-xl font-black">
          {config.minNota} — {config.maxNota}
        </div>
        <div className="text-xs text-slate-500">Aprobatoria: {config.notaAprobatoria}</div>
      </div>
    </div>
  );
};
