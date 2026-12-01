import React, { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { Download, RefreshCw, Sparkles, X, AlertCircle } from 'lucide-react';

export interface UpdateInfo {
  disponible: boolean;
  versionActual: string;
  versionNueva: string;
  notas: string;
  downloadUrl: string;
  sha256: string | null;
  nombreAsset: string;
  tamanoBytes: number;
}

interface UpdateProgress {
  porcentaje: number;
  descargados: number;
  total: number;
}

export const UpdateBanner: React.FC = () => {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [visible, setVisible] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [progreso, setProgreso] = useState<UpdateProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isTauriApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

  useEffect(() => {
    if (!isTauriApp) return;

    const timer = setTimeout(async () => {
      try {
        const res = await invoke<UpdateInfo>('comprobar_actualizacion');
        if (res.disponible) {
          setInfo(res);
          setVisible(true);
        }
      } catch {
        // Silencioso al iniciar si no hay internet
      }
    }, 2200);

    return () => clearTimeout(timer);
  }, [isTauriApp]);

  useEffect(() => {
    if (!isTauriApp) return;
    let unlisten: (() => void) | undefined;

    listen<UpdateProgress>('update-progress', event => {
      setProgreso(event.payload);
    }).then(fn => {
      unlisten = fn;
    });

    return () => {
      unlisten?.();
    };
  }, [isTauriApp]);

  if (!isTauriApp || !visible || !info) return null;

  const handleActualizar = async () => {
    setError(null);
    setDescargando(true);
    setProgreso({ porcentaje: 0, descargados: 0, total: info.tamanoBytes });
    try {
      await invoke('instalar_actualizacion', {
        downloadUrl: info.downloadUrl,
        sha256Esperado: info.sha256,
      });
    } catch (err: any) {
      setDescargando(false);
      setError(typeof err === 'string' ? err : err?.message || 'Error al actualizar');
    }
  };

  const tamanoMB = info.tamanoBytes > 0 ? `${(info.tamanoBytes / (1024 * 1024)).toFixed(1)} MB` : '';

  return (
    <div className="fixed bottom-4 left-4 z-50 w-[21rem] sm:w-[24rem] bg-slate-800 border border-sky-500/50 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="bg-slate-900/90 border-b border-slate-700 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-100">
              Nueva versión disponible ({info.versionNueva})
            </h4>
            <p className="text-[10px] text-slate-400">
              Actual: {info.versionActual} {tamanoMB ? `· ${tamanoMB}` : ''}
            </p>
          </div>
        </div>
        {!descargando && (
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="p-1 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-700/60 transition"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-3.5 space-y-3">
        {info.notas && (
          <div className="max-h-28 overflow-y-auto bg-slate-900/70 border border-slate-700/70 rounded-xl p-2.5 text-[11px] text-slate-300 whitespace-pre-wrap leading-relaxed">
            {info.notas}
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[11px] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {descargando ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-sky-300 font-semibold">
              <span className="flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Descargando actualización...
              </span>
              <span>{progreso?.porcentaje ?? 0}%</span>
            </div>
            <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
              <div
                className="h-full bg-sky-500 transition-all duration-150"
                style={{ width: `${progreso?.porcentaje ?? 0}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setVisible(false)}
              className="px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition"
            >
              Más tarde
            </button>
            <button
              type="button"
              onClick={handleActualizar}
              className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 shadow transition"
            >
              <Download className="w-3.5 h-3.5" /> Actualizar ahora
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
