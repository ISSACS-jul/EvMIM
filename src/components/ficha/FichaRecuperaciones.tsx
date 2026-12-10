import React, { useState, useEffect } from 'react';
import { Check, ShieldCheck, RefreshCw } from 'lucide-react';
import { Asignatura, ConfiguracionSistema } from '../../types';
import { DatabaseService } from '../../services/db';

interface FichaRecuperacionesProps {
  estudianteId: string;
  targetEvaluacionId: string;
  activeAsignaturaObj?: Asignatura;
  periodoInicial?: number;
  config: ConfiguracionSistema;
  refreshTrigger: number;
  onSaved: () => void;
}

export const FichaRecuperaciones: React.FC<FichaRecuperacionesProps> = ({
  estudianteId,
  targetEvaluacionId,
  activeAsignaturaObj,
  periodoInicial,
  config,
  refreshTrigger,
  onSaved,
}) => {
  const [periodoPM, setPeriodoPM] = useState<number>(periodoInicial || 1);

  const [pmPresenta, setPmPresenta] = useState(false);
  const [pmAprobo, setPmAprobo] = useState(false);
  const [pmNotaStr, setPmNotaStr] = useState('');
  const [pmSavedMsg, setPmSavedMsg] = useState(false);

  const [habPresenta, setHabPresenta] = useState(false);
  const [habAprobo, setHabAprobo] = useState(false);
  const [habNotaStr, setHabNotaStr] = useState('');
  const [habSavedMsg, setHabSavedMsg] = useState(false);

  useEffect(() => {
    if (periodoInicial) {
      setPeriodoPM(periodoInicial);
    }
  }, [periodoInicial]);

  useEffect(() => {
    if (!estudianteId || !targetEvaluacionId) return;
    const rec = DatabaseService.obtenerRecuperacion(estudianteId, targetEvaluacionId);

    const pm = rec?.planesMejora?.[periodoPM];
    setPmPresenta(Boolean(pm?.presenta));
    setPmAprobo(Boolean(pm?.aprobo));
    setPmNotaStr(pm?.nota !== undefined ? String(pm.nota) : String(config.notaAprobatoria));

    const hab = rec?.habilitacion;
    setHabPresenta(Boolean(hab?.presenta));
    setHabAprobo(Boolean(hab?.aprobo));
    setHabNotaStr(hab?.nota !== undefined ? String(hab.nota) : String(config.notaAprobatoria));
  }, [estudianteId, targetEvaluacionId, periodoPM, refreshTrigger, config.notaAprobatoria]);

  const recuperacion = DatabaseService.obtenerRecuperacion(estudianteId, targetEvaluacionId);
  const habilitacionActual = recuperacion?.habilitacion || {
    presenta: false,
    aprobo: false,
    nota: config.notaAprobatoria,
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
      {/* Card: Plan de Mejora por Periodo */}
      <div className="bg-slate-900/70 rounded-2xl p-4 border border-slate-700/80 flex flex-col justify-between gap-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <RefreshCw className="w-3.5 h-3.5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100 leading-tight">Plan de Mejora</h4>
              <p className="text-[10px] text-slate-400 leading-tight">
                {activeAsignaturaObj?.nombre || 'Materia'} · Periodo {periodoPM}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
            {Array.from({ length: config.cantidadPeriodos || 4 }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriodoPM(p)}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition ${
                  periodoPM === p
                    ? 'bg-sky-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                P{p}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-300 font-medium">¿Presentó en P{periodoPM}?</span>
            <div className="flex bg-slate-800 p-0.5 rounded-xl border border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setPmPresenta(false);
                  setPmAprobo(false);
                }}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                  !pmPresenta
                    ? 'bg-slate-700 text-slate-100 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                No
              </button>
              <button
                type="button"
                onClick={() => setPmPresenta(true)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                  pmPresenta
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sí presentó
              </button>
            </div>
          </div>

          {pmPresenta && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300 font-medium">Resultado:</span>
              <div className="flex bg-slate-800 p-0.5 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => setPmAprobo(false)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                    !pmAprobo
                      ? 'bg-rose-600/80 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  No aprobó
                </button>
                <button
                  type="button"
                  onClick={() => setPmAprobo(true)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                    pmAprobo
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Aprobó
                </button>
              </div>
            </div>
          )}

          {pmPresenta && pmAprobo && (
            <div className="flex items-center justify-between gap-3 bg-slate-800/70 border border-slate-700/80 rounded-xl px-3 py-2">
              <span className="text-xs text-slate-300 font-medium">
                Nota definitiva P{periodoPM}:
              </span>
              <input
                type="number"
                step="0.1"
                min={config.minNota}
                max={config.maxNota}
                value={pmNotaStr}
                onChange={e => setPmNotaStr(e.target.value)}
                className="w-20 px-2.5 py-1 bg-slate-900 border border-sky-500/50 rounded-lg text-xs text-center font-black text-emerald-400 outline-none focus:border-sky-400"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
          {pmSavedMsg ? (
            <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Guardado
            </span>
          ) : (
            <span className="text-[10px] text-slate-500">
              {pmPresenta ? (pmAprobo ? 'Reemplaza definitiva' : 'Se marcará PM✗') : 'Sin novedad'}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              const raw = parseFloat(pmNotaStr.replace(',', '.'));
              const clamped = isNaN(raw)
                ? config.notaAprobatoria
                : Math.min(config.maxNota, Math.max(config.minNota, raw));
              DatabaseService.guardarPlanMejora(estudianteId, targetEvaluacionId, periodoPM, {
                presenta: pmPresenta,
                aprobo: pmPresenta ? pmAprobo : false,
                nota: pmPresenta && pmAprobo ? Number(clamped.toFixed(2)) : undefined,
              });
              setPmSavedMsg(true);
              setTimeout(() => setPmSavedMsg(false), 2000);
              onSaved();
            }}
            className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition"
          >
            <Check className="w-3.5 h-3.5" /> Confirmar
          </button>
        </div>
      </div>

      {/* Card: Habilitación Final del Año */}
      <div className="bg-slate-900/70 rounded-2xl p-4 border border-slate-700/80 flex flex-col justify-between gap-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100 leading-tight">Habilitación Anual</h4>
              <p className="text-[10px] text-slate-400 leading-tight">
                Recuperación final de {activeAsignaturaObj?.nombre || 'la materia'}
              </p>
            </div>
          </div>
          {habilitacionActual.presenta && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                habilitacionActual.aprobo
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              }`}
            >
              {habilitacionActual.aprobo ? 'Habilitado ✓' : 'No aprobó ✗'}
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-300 font-medium">¿Presentó Habilitación?</span>
            <div className="flex bg-slate-800 p-0.5 rounded-xl border border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setHabPresenta(false);
                  setHabAprobo(false);
                }}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                  !habPresenta
                    ? 'bg-slate-700 text-slate-100 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                No
              </button>
              <button
                type="button"
                onClick={() => setHabPresenta(true)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                  habPresenta
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sí presentó
              </button>
            </div>
          </div>

          {habPresenta && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300 font-medium">Resultado:</span>
              <div className="flex bg-slate-800 p-0.5 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => setHabAprobo(false)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                    !habAprobo
                      ? 'bg-rose-600/80 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  No aprobó
                </button>
                <button
                  type="button"
                  onClick={() => setHabAprobo(true)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                    habAprobo
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Aprobó
                </button>
              </div>
            </div>
          )}

          {habPresenta && habAprobo && (
            <div className="flex items-center justify-between gap-3 bg-slate-800/70 border border-slate-700/80 rounded-xl px-3 py-2">
              <span className="text-xs text-slate-300 font-medium">Nota final del año:</span>
              <input
                type="number"
                step="0.1"
                min={config.minNota}
                max={config.maxNota}
                value={habNotaStr}
                onChange={e => setHabNotaStr(e.target.value)}
                className="w-20 px-2.5 py-1 bg-slate-900 border border-emerald-500/50 rounded-lg text-xs text-center font-black text-emerald-400 outline-none focus:border-emerald-400"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
          {habSavedMsg ? (
            <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Guardado
            </span>
          ) : (
            <span className="text-[10px] text-slate-500">
              {habPresenta ? (habAprobo ? 'Aprueba el año' : 'Se marcará HAB✗') : 'Sin habilitación'}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              const raw = parseFloat(habNotaStr.replace(',', '.'));
              const clamped = isNaN(raw)
                ? config.notaAprobatoria
                : Math.min(config.maxNota, Math.max(config.minNota, raw));
              DatabaseService.guardarHabilitacion(estudianteId, targetEvaluacionId, {
                presenta: habPresenta,
                aprobo: habPresenta ? habAprobo : false,
                nota: habPresenta && habAprobo ? Number(clamped.toFixed(2)) : undefined,
              });
              setHabSavedMsg(true);
              setTimeout(() => setHabSavedMsg(false), 2000);
              onSaved();
            }}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition"
          >
            <Check className="w-3.5 h-3.5" /> Confirmar
          </button>
        </div>
      </div>
    </div>
  );
};
