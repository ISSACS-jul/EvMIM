import React from 'react';
import { Palette, Maximize2, Check } from 'lucide-react';
import { ConfiguracionSistema, TemaVisual } from '../../types';
import { TEMAS_INFO, ESCALAS_UI } from '../../services/theme';

interface AjustesGeneralesProps {
  temaActivo: TemaVisual;
  onCambiarTema: (tema: TemaVisual) => void;
  escalaActiva: number;
  onCambiarEscala: (factor: number) => void;
  config: ConfiguracionSistema;
  setConfig: React.Dispatch<React.SetStateAction<ConfiguracionSistema>>;
}

export const AjustesGenerales: React.FC<AjustesGeneralesProps> = ({
  temaActivo,
  onCambiarTema,
  escalaActiva,
  onCambiarEscala,
  config,
  setConfig,
}) => {
  const inputClass =
    'w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none';

  return (
    <>
      {/* 1. Apariencia y Escala Visual */}
      <section className="bg-slate-900/60 p-4 rounded-xl border border-slate-700">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              1. Tema Visual y Escala de Interfaz
            </h3>
          </div>
          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium">
            ✓ Se aplica y guarda al instante con un clic
          </span>
        </div>

        <div className="mb-4">
          <label className="text-xs font-semibold text-slate-400 block mb-2">
            Tema de Color de la Aplicación:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {TEMAS_INFO.map(t => {
              const seleccionado = temaActivo === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onCambiarTema(t.id)}
                  className={`p-3 rounded-xl border text-left transition relative flex flex-col justify-between ${
                    seleccionado
                      ? 'bg-sky-500/15 border-sky-500 ring-2 ring-sky-500/30'
                      : 'bg-slate-800/80 border-slate-700 hover:border-slate-500 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center -space-x-1">
                        <span
                          className="w-4 h-4 rounded-full border border-black/40 shadow-sm"
                          style={{ backgroundColor: t.previewFondo }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/40 shadow-sm"
                          style={{ backgroundColor: t.previewTarjeta }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-white/40 shadow-sm"
                          style={{ backgroundColor: t.previewAcento }}
                        />
                      </div>
                      <span className={`text-xs font-bold ${seleccionado ? 'text-sky-300' : 'text-slate-200'}`}>
                        {t.nombre}
                      </span>
                    </div>
                    {seleccionado && (
                      <span className="flex items-center gap-0.5 text-[10px] font-bold text-sky-400 bg-sky-500/20 px-1.5 py-0.5 rounded-full">
                        <Check className="w-3 h-3" /> Activo
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">{t.descripcion}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-700/60">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
              <label className="text-xs font-semibold text-slate-400">
                Escala de UI (Tamaño de la interfaz sin zoom):
              </label>
            </div>
            <span className="text-[11px] font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded">
              x{escalaActiva} ({ESCALAS_UI.find(e => e.factor === escalaActiva)?.desc || 'Personalizada'})
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {ESCALAS_UI.map(e => {
              const activo = escalaActiva === e.factor;
              return (
                <button
                  key={e.factor}
                  type="button"
                  onClick={() => onCambiarEscala(e.factor)}
                  className={`py-2 px-1 rounded-xl text-xs font-bold transition flex flex-col items-center justify-center ${
                    activo
                      ? 'bg-sky-600 text-white shadow-md ring-2 ring-sky-400/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <span className="text-sm">{e.etiqueta}</span>
                  <span className={`text-[9px] font-normal ${activo ? 'text-sky-100' : 'text-slate-400'}`}>
                    {e.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Escala de Calificaciones */}
      <section className="bg-slate-900/60 p-4 rounded-xl border border-slate-700">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
          2. Escala de Calificaciones
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Nota Mínima', key: 'minNota' as const },
            { label: 'Nota Aprobatoria', key: 'notaAprobatoria' as const },
            { label: 'Nota Máxima', key: 'maxNota' as const },
          ].map(f => (
            <div key={f.key}>
              <label className="text-xs font-medium text-slate-500 block mb-1">{f.label}</label>
              <input
                type="number"
                step="0.1"
                value={config[f.key]}
                onChange={e => setConfig({ ...config, [f.key]: parseFloat(e.target.value) || 0 })}
                className={inputClass}
              />
            </div>
          ))}
        </div>
      </section>

      {/* 3. Rangos de Desempeño */}
      <section className="bg-slate-900/60 p-4 rounded-xl border border-slate-700">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
          3. Rangos de Desempeño (Escala Analítica)
        </h3>
        <p className="text-xs text-slate-500 mb-3">
          Personaliza los límites para clasificar a los estudiantes en Bajo, Básico, Alto y Superior en las analíticas y gráficos.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-slate-800/80 p-3 rounded-lg border border-rose-500/30">
            <span className="text-xs font-bold text-rose-400 block mb-1">Desempeño Bajo</span>
            <span className="text-[11px] text-slate-400 block mb-2">Desde {config.minNota} hasta:</span>
            <input
              type="number"
              step="0.1"
              value={config.rangoBajoMax ?? config.notaAprobatoria - 0.1}
              onChange={e => setConfig({ ...config, rangoBajoMax: parseFloat(e.target.value) || 0 })}
              className={inputClass}
            />
          </div>
          <div className="bg-slate-800/80 p-3 rounded-lg border border-amber-500/30">
            <span className="text-xs font-bold text-amber-400 block mb-1">Desempeño Básico</span>
            <span className="text-[11px] text-slate-400 block mb-2">Aprobatorio hasta:</span>
            <input
              type="number"
              step="0.1"
              value={config.rangoBasicoMax ?? 3.9}
              onChange={e => setConfig({ ...config, rangoBasicoMax: parseFloat(e.target.value) || 0 })}
              className={inputClass}
            />
          </div>
          <div className="bg-slate-800/80 p-3 rounded-lg border border-sky-500/30">
            <span className="text-xs font-bold text-sky-400 block mb-1">Desempeño Alto</span>
            <span className="text-[11px] text-slate-400 block mb-2">Hasta:</span>
            <input
              type="number"
              step="0.1"
              value={config.rangoAltoMax ?? 4.5}
              onChange={e => setConfig({ ...config, rangoAltoMax: parseFloat(e.target.value) || 0 })}
              className={inputClass}
            />
          </div>
        </div>
        <div className="mt-2 text-xs text-emerald-400/90 font-medium bg-emerald-950/40 border border-emerald-500/30 p-2 rounded-lg">
          ★ <b>Desempeño Superior:</b> Abarca automáticamente notas superiores a {config.rangoAltoMax ?? 4.5} hasta {config.maxNota}.
        </div>
      </section>
    </>
  );
};
