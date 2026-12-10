import React from 'react';
import { RefreshCw } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { obtenerMensajeError } from '../../utils/errores';
import type { UpdateInfo } from '../UpdateBanner';

interface AjustesActualizacionesProps {
  infoActualizacion: UpdateInfo | null;
  setInfoActualizacion: (v: UpdateInfo | null) => void;
  instalandoActualizacion: boolean;
  setInstalandoActualizacion: (v: boolean) => void;
  comprobandoActualizacion: boolean;
  setComprobandoActualizacion: (v: boolean) => void;
  backupStatus: string | null;
  setBackupStatus: (v: string | null) => void;
  esAppTauri: boolean;
}

export const AjustesActualizaciones: React.FC<AjustesActualizacionesProps> = ({
  infoActualizacion,
  setInfoActualizacion,
  instalandoActualizacion,
  setInstalandoActualizacion,
  comprobandoActualizacion,
  setComprobandoActualizacion,
  backupStatus,
  setBackupStatus,
  esAppTauri,
}) => {
  const handleBuscarActualizacion = async () => {
    if (!esAppTauri) return;
    setComprobandoActualizacion(true);
    try {
      const res = await invoke<UpdateInfo>('comprobar_actualizacion');
      setInfoActualizacion(res);
      if (res?.disponible) {
        setBackupStatus(`✓ Nueva versión disponible: ${res.versionNueva} (actual: ${res.versionActual})`);
      } else {
        setBackupStatus(`✓ EvMIM está actualizado (${res.versionActual}).`);
        setTimeout(() => setBackupStatus(null), 3500);
      }
    } catch (err: unknown) {
      const mensaje = obtenerMensajeError(err);
      setBackupStatus(`❌ ${mensaje || 'Error al comprobar actualizaciones'}`);
    } finally {
      setComprobandoActualizacion(false);
    }
  };

  const handleInstalarActualizacion = async () => {
    if (!infoActualizacion?.urlDescarga) return;
    setInstalandoActualizacion(true);
    try {
      await invoke('instalar_actualizacion', {
        urlDescarga: infoActualizacion.urlDescarga,
        sha256Esperado: infoActualizacion.sha256Esperado,
      });
    } catch (err: unknown) {
      setInstalandoActualizacion(false);
      setBackupStatus(`❌ ${obtenerMensajeError(err)}`);
    }
  };

  return (
    <section className="bg-slate-900/60 p-4 rounded-xl border border-slate-700">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          Comprobación de Actualizaciones
        </h3>
      </div>
      <div className="mt-3 p-3.5 bg-slate-800/70 border border-slate-700 rounded-xl space-y-2.5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <RefreshCw
              className={`w-4 h-4 ${comprobandoActualizacion || instalandoActualizacion ? 'animate-spin' : ''}`}
            />
            <div>
              <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
                Actualizaciones de EvMIM
              </div>
              <div className="text-[11px] text-slate-400">
                Comprueba nuevas versiones publicadas en GitHub Releases y actualiza automáticamente
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {infoActualizacion?.disponible && (
              <button
                type="button"
                disabled={instalandoActualizacion}
                onClick={handleInstalarActualizacion}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow transition">
                <span className="w-3.5 h-3.5" /> Instalar {infoActualizacion.versionNueva}
              </button>
            )}

            <button
              type="button"
              disabled={comprobandoActualizacion || instalandoActualizacion}
              onClick={handleBuscarActualizacion}
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-60 text-slate-200 text-xs font-semibold transition border border-slate-600">
                {comprobandoActualizacion ? 'Buscando...' : 'Buscar actualizaciones'}
              </button>
          </div>
        </div>
      </div>
    </section>
  );
};