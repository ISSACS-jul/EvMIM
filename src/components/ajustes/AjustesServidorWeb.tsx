import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Globe } from 'lucide-react';
import { obtenerMensajeError } from '../../utils/errores';

interface AjustesServidorWebProps {
  urlServidorWeb: string | null;
  setUrlServidorWeb: (url: string | null) => void;
  esAppTauri: boolean;
  setBackupStatus: (v: string | null) => void;
}

export const AjustesServidorWeb: React.FC<AjustesServidorWebProps> = ({
  urlServidorWeb,
  setUrlServidorWeb,
  esAppTauri,
  setBackupStatus,
}) => {
  const [puertoWeb, setPuertoWeb] = useState<number>(4173);

  const handleToggleServidorWeb = async () => {
    try {
      if (!esAppTauri) {
        setBackupStatus(
          'Ya estás usando EvMIM en modo navegador web. En la app de escritorio (.AppImage / .exe) este botón inicia el servidor SSH.'
        );
        setTimeout(() => setBackupStatus(null), 4500);
        return;
      }
      if (urlServidorWeb) {
        await invoke('detener_servidor_web');
        setUrlServidorWeb(null);
        setBackupStatus('✓ Servidor web detenido.');
      } else {
        const url = await invoke<string>('iniciar_servidor_web', { port: puertoWeb, lan: false });
        setUrlServidorWeb(url);
        setBackupStatus(`✓ Servidor web activo en ${url}`);
      }
      setTimeout(() => setBackupStatus(null), 3500);
    } catch (err: unknown) {
      setBackupStatus(`❌ Error con servidor web: ${obtenerMensajeError(err)}`);
    }
  };

  return (
    <div className="p-3.5 bg-slate-800/70 border border-slate-700 rounded-xl space-y-2.5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 ${
              urlServidorWeb || !esAppTauri
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : 'bg-slate-700/70 border-slate-600 text-slate-400'
            }`}
          >
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
              Modo Servidor Web (Acceso SSH)
              {(urlServidorWeb || !esAppTauri) && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {esAppTauri ? 'Activo' : 'Navegador'}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              Permite usar EvMIM desde otro PC vía túnel SSH o ejecutar con <code className="text-sky-300">--web</code> por terminal
            </div>
          </div>
        </div>

        {esAppTauri ? (
          <div className="flex items-center gap-2">
            {!urlServidorWeb && (
              <input
                type="number"
                min={1024}
                max={65535}
                value={puertoWeb}
                onChange={e => setPuertoWeb(parseInt(e.target.value) || 4173)}
                className="w-20 px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs text-center font-bold text-slate-200 outline-none"
                title="Puerto local del servidor"
              />
            )}
            <button
              type="button"
              onClick={handleToggleServidorWeb}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow ${
                urlServidorWeb
                  ? 'bg-rose-600/80 hover:bg-rose-600 text-white'
                  : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              {urlServidorWeb ? 'Detener' : 'Iniciar Web'}
            </button>
          </div>
        ) : (
          <span className="text-[11px] font-semibold text-emerald-400 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            En ejecución web
          </span>
        )}
      </div>

      {urlServidorWeb && (
        <div className="bg-slate-900/80 border border-slate-700/80 rounded-lg p-2.5 text-[11px] space-y-1">
          <div className="text-slate-300">
            URL local: <code className="text-emerald-400 font-mono font-bold">{urlServidorWeb}</code>
          </div>
          <div className="text-slate-400">
            Túnel desde otro PC:{' '}
            <code className="text-sky-300 font-mono">
              ssh -L {puertoWeb}:127.0.0.1:{puertoWeb} usuario@ip-de-este-equipo
            </code>
          </div>
        </div>
      )}
    </div>
  );
};
