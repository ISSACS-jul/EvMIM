import React from 'react';
import { ConfiguracionSistema, CriterioRubrica, Estudiante } from '../../types';

interface TablaRubricaProps {
  estudiantes: Estudiante[];
  criteriosRubrica: CriterioRubrica[];
  notasRubrica: Record<string, Record<string, number>>;
  config: ConfiguracionSistema;
  calcularNota: (estId: string) => number;
  onChangeNotaCriterio: (estId: string, critId: string, nota: number) => void;
}

export const TablaRubrica: React.FC<TablaRubricaProps> = ({
  estudiantes,
  criteriosRubrica,
  notasRubrica,
  config,
  calcularNota,
  onChangeNotaCriterio,
}) => {
  return (
    <div className="rounded-xl border border-slate-700/80 overflow-x-auto shadow-sm">
      <table className="w-full text-xs text-left">
        <thead className="bg-slate-800 text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-700">
          <tr>
            <th className="py-3 px-4 min-w-[180px]">Estudiante</th>
            <th className="py-3 px-3 text-center">Código</th>
            {criteriosRubrica.map(crit => (
              <th key={crit.id} className="py-3 px-3 text-center min-w-[120px] border-l border-slate-700/70">
                <div className="truncate max-w-[140px] mx-auto" title={crit.nombre}>
                  {crit.nombre || 'Apartado'}
                </div>
                <div className="text-[10px] text-sky-400 font-semibold mt-0.5">
                  Peso: {crit.pesoPorcentaje}%
                </div>
              </th>
            ))}
            <th className="py-3 px-4 text-center border-l border-slate-700/70">Nota Calculada</th>
            <th className="py-3 px-3 text-center">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {estudiantes.map(est => {
            const nota = calcularNota(est.id);
            const aprueba = nota >= config.notaAprobatoria;
            return (
              <tr key={est.id} className="hover:bg-slate-800/40 transition-colors">
                <td className="py-2.5 px-4 font-medium text-slate-200">
                  {est.apellido}, {est.nombre}
                </td>
                <td className="py-2.5 px-3 text-center text-slate-400 font-mono">{est.codigo}</td>
                {criteriosRubrica.map(crit => {
                  const valor = notasRubrica[est.id]?.[crit.id];
                  return (
                    <td key={crit.id} className="py-2 px-2 text-center border-l border-slate-800/70">
                      <input
                        type="number"
                        step="0.1"
                        min={config.minNota}
                        max={config.maxNota}
                        value={valor !== undefined ? valor : ''}
                        onChange={e => {
                          const raw = parseFloat(e.target.value);
                          const clamped = isNaN(raw)
                            ? config.minNota
                            : Math.min(config.maxNota, Math.max(config.minNota, raw));
                          onChangeNotaCriterio(
                            est.id,
                            crit.id,
                            e.target.value === '' ? config.minNota : clamped
                          );
                        }}
                        placeholder={String(config.minNota)}
                        className="w-20 px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs text-center font-bold text-slate-100 outline-none focus:border-sky-500"
                      />
                    </td>
                  );
                })}
                <td className="py-2.5 px-4 text-center border-l border-slate-800/70">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-black border ${
                      aprueba
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    {nota.toFixed(2)}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-center">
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
