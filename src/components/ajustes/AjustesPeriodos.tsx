import React from 'react';
import { DatabaseService } from '../../services/db';

interface AjustesPeriodosProps {
  config: any;
  setConfig: (c: any) => void;
  sumaPesosPeriodos: number;
}

export const AjustesPeriodos: React.FC<AjustesPeriodosProps> = ({
  config,
  setConfig,
  sumaPesosPeriodos,
}) => {
  const handleCambiarCantidadPeriodos = (count: number) => {
    if (count < 1 || count > 6) return;
    let pesos = [...config.pesosPeriodos];
    while (pesos.length < count) pesos.push(Math.round(100 / count));
    pesos = pesos.slice(0, count);
    setConfig({ ...config, cantidadPeriodos: count, pesosPeriodos: pesos });
  };

  return (
    <section className="bg-slate-900/60 p-4 rounded-xl border border-slate-700">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          4. Periodos Escolares
        </h3>
        <span className={`text-xs font-bold px-2 py-1 rounded ${sumaPesosPeriodos === 100 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
          Suma: {sumaPesosPeriodos}% {sumaPesosPeriodos === 100 ? '✓' : '⚠️'}
        </span>
      </div>
      <div className="flex items-center gap-3 mb-3">
        <label className="text-xs text-slate-400 font-semibold">Cantidad:</label>
        <select
          value={config.cantidadPeriodos}
          onChange={e => handleCambiarCantidadPeriodos(parseInt(e.target.value))}
          className="bg-slate-800 border border-slate-600 rounded-xl px-3 py-1.5 text-sm text-slate-100 outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
        >
          {[1, 2, 3, 4, 5, 6].map(n => (
            <option key={n} value={n} className="bg-slate-800 text-slate-100">
              {n} periodo{n > 1 ? 's' : ''}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {config.pesosPeriodos.map((peso: number, i: number) => (
          <div key={i} className="bg-slate-800 p-2.5 rounded-lg border border-slate-700">
            <span className="text-xs text-slate-500 block">Periodo {i + 1} (%)</span>
            <input
              type="number"
              value={peso}
              onChange={e => {
                const p = [...config.pesosPeriodos];
                p[i] = parseFloat(e.target.value) || 0;
                setConfig({ ...config, pesosPeriodos: p });
              }}
              className="w-full mt-1 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-sm text-slate-100 text-center outline-none"
            />
          </div>
        ))}
      </div>
    </section>
  );
};