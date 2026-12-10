import React from 'react';
import { Estudiante } from '../../types';

interface TablaAciertosProps {
  estudiantes: Estudiante[];
  aciertosPorEstudiante: Record<string, number>;
  totalPreguntasOriginal: number;
  totalPreguntasEvaluadas: number;
  notaAprobatoria: number;
  calcularNota: (estId: string) => number;
  onChangeAciertos: (estId: string, aciertos: number) => void;
}

export const TablaAciertos: React.FC<TablaAciertosProps> = ({
  estudiantes,
  aciertosPorEstudiante,
  totalPreguntasOriginal,
  totalPreguntasEvaluadas,
  notaAprobatoria,
  calcularNota,
  onChangeAciertos,
}) => {
  return (
    <div className="rounded-xl border border-slate-700/80 overflow-hidden shadow-sm">
      <table className="w-full text-xs text-left">
        <thead className="bg-slate-800 text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-700">
          <tr>
            <th className="py-3 px-4">Estudiante</th>
            <th className="py-3 px-3 text-center">Código</th>
            <th className="py-3 px-4 text-center">Aciertos (de {totalPreguntasEvaluadas})</th>
            <th className="py-3 px-3 text-center">% Rendimiento</th>
            <th className="py-3 px-4 text-center">Nota Calculada</th>
            <th className="py-3 px-3 text-center">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800 text-slate-300">
          {estudiantes.map(est => {
            const aciertos = aciertosPorEstudiante[est.id] ?? 0;
            const nota = calcularNota(est.id);
            const pct =
              totalPreguntasEvaluadas > 0 ? Math.round((aciertos / totalPreguntasEvaluadas) * 100) : 0;
            const aprueba = nota >= notaAprobatoria;

            return (
              <tr key={est.id} className="hover:bg-slate-800/50 transition">
                <td className="py-3 px-4 font-semibold text-slate-200">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white text-[10px] font-bold shadow">
                      {est.nombre[0]}
                      {est.apellido[0]}
                    </div>
                    <span>
                      {est.apellido}, {est.nombre}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-3 text-center text-slate-400 font-mono">{est.codigo}</td>
                <td className="py-3 px-4 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeAciertos(est.id, Math.max(0, aciertos - 1))}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="0"
                      max={totalPreguntasEvaluadas}
                      value={aciertosPorEstudiante[est.id] ?? ''}
                      placeholder="0"
                      onChange={e => {
                        const val = parseInt(e.target.value) || 0;
                        onChangeAciertos(est.id, Math.max(0, Math.min(totalPreguntasOriginal, val)));
                      }}
                      className="w-16 px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-sm text-center font-bold text-sky-300 outline-none focus:border-sky-500"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeAciertos(est.id, Math.min(totalPreguntasOriginal, aciertos + 1))
                      }
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                </td>
                <td className="py-3 px-3 text-center font-mono">
                  <span className={`font-bold ${pct >= 60 ? 'text-emerald-400' : 'text-slate-400'}`}>
                    {pct}%
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  <span
                    className={`inline-block px-3 py-1 rounded-xl text-sm font-black border ${
                      aprueba
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    {nota.toFixed(2)}
                  </span>
                </td>
                <td className="py-3 px-3 text-center">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                      aprueba ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                    }`}
                  >
                    {aprueba ? 'Aprobado' : 'Reprobado'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
