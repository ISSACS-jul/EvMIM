import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Save, CheckCircle, AlertCircle, X } from 'lucide-react';
import { ConfiguracionSistema, CategoriaEvaluacion, TemaVisual } from '../types';
import { DatabaseService } from '../services/db';
import { aplicarTemaVisual, aplicarEscalaUI } from '../services/theme';
import type { UpdateInfo } from './UpdateBanner';
import { AjustesGenerales } from './ajustes/AjustesGenerales';
import { AjustesPeriodos } from './ajustes/AjustesPeriodos';
import { AjustesCategorias } from './ajustes/AjustesCategorias';
import { AjustesRespaldos } from './ajustes/AjustesRespaldos';
import { AjustesServidorWeb } from './ajustes/AjustesServidorWeb';
import { AjustesActualizaciones } from './ajustes/AjustesActualizaciones';
import pkg from '../../package.json';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSaved }) => {
  const [config, setConfig] = useState<ConfiguracionSistema>(DatabaseService.obtenerConfiguracion());
  const [categorias, setCategorias] = useState<CategoriaEvaluacion[]>(DatabaseService.obtenerCategorias());
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);

  const [urlServidorWeb, setUrlServidorWeb] = useState<string | null>(null);
  const [versionApp, setVersionApp] = useState<string>(`v${pkg.version}`);
  const [infoActualizacion, setInfoActualizacion] = useState<UpdateInfo | null>(null);
  const [comprobandoActualizacion, setComprobandoActualizacion] = useState(false);
  const [instalandoActualizacion, setInstalandoActualizacion] = useState(false);

  const esAppTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

  useEffect(() => {
    if (!isOpen || !esAppTauri) return;
    invoke<string | null>('estado_servidor_web')
      .then(url => setUrlServidorWeb(url || null))
      .catch(() => {});
    invoke<string>('obtener_version_actual')
      .then(v => setVersionApp(v))
      .catch(() => {});
  }, [isOpen, esAppTauri]);

  const [temaActivo, setTemaActivo] = useState<TemaVisual>(
    config.temaVisual || (localStorage.getItem('evaluador_tema_visual') as TemaVisual) || 'orquidea'
  );
  const [escalaActiva, setEscalaActiva] = useState<number>(
    config.escalaUI || Number(localStorage.getItem('evaluador_ui_scale')) || 1
  );

  if (!isOpen) return null;

  const sumaPesosCategorias = categorias.reduce((sum, c) => sum + Number(c.pesoPorcentaje || 0), 0);
  const sumaPesosPeriodos = config.pesosPeriodos.reduce((sum, p) => sum + Number(p || 0), 0);

  const handleCambiarTema = (tema: TemaVisual) => {
    setTemaActivo(tema);
    setConfig(prev => ({ ...prev, temaVisual: tema }));
    aplicarTemaVisual(tema);
    const currentCfg = DatabaseService.obtenerConfiguracion();
    DatabaseService.guardarConfiguracion({ ...currentCfg, temaVisual: tema });
  };

  const handleCambiarEscala = (factor: number) => {
    setEscalaActiva(factor);
    setConfig(prev => ({ ...prev, escalaUI: factor }));
    aplicarEscalaUI(factor);
    const currentCfg = DatabaseService.obtenerConfiguracion();
    DatabaseService.guardarConfiguracion({ ...currentCfg, escalaUI: factor });
  };

  const handleGuardar = () => {
    if (config.minNota >= config.maxNota) {
      setMensaje({ tipo: 'error', texto: 'La nota mínima debe ser menor que la nota máxima.' });
      return;
    }
    if (sumaPesosPeriodos !== 100) {
      setMensaje({ tipo: 'error', texto: 'La suma de los porcentajes de los periodos debe ser 100%.' });
      return;
    }
    if (sumaPesosCategorias !== 100) {
      setMensaje({ tipo: 'error', texto: 'La suma de los porcentajes de las categorías debe ser 100%.' });
      return;
    }

    DatabaseService.guardarConfiguracion({
      ...config,
      temaVisual: temaActivo,
      escalaUI: escalaActiva,
    });
    DatabaseService.guardarCategorias(categorias);

    setMensaje({ tipo: 'ok', texto: '¡Configuración guardada!' });
    setTimeout(() => {
      onSaved();
      onClose();
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6 border-b border-slate-700 pb-3">
          <div>
            <h2 className="text-xl font-bold text-slate-100">Parámetros del Sistema</h2>
            <p className="text-xs text-slate-500 mt-0.5">Escala de notas, periodos, categorías y respaldos</p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-200 transition p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {mensaje && (
          <div
            className={`p-3 rounded-lg mb-4 flex items-center gap-2 text-sm ${
              mensaje.tipo === 'ok'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            }`}
          >
            {mensaje.tipo === 'ok' ? (
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
            )}
            <span>{mensaje.texto}</span>
          </div>
        )}

        <div className="space-y-5">
          <AjustesGenerales
            temaActivo={temaActivo}
            onCambiarTema={handleCambiarTema}
            escalaActiva={escalaActiva}
            onCambiarEscala={handleCambiarEscala}
            config={config}
            setConfig={setConfig}
          />

          <AjustesPeriodos
            config={config}
            setConfig={setConfig}
            sumaPesosPeriodos={sumaPesosPeriodos}
          />

          <AjustesCategorias categorias={categorias} setCategorias={setCategorias} />

          <AjustesRespaldos
            esAppTauri={esAppTauri}
            backupStatus={backupStatus}
            setBackupStatus={setBackupStatus}
            onDatosRestaurados={() => {
              setConfig(DatabaseService.obtenerConfiguracion());
              setCategorias(DatabaseService.obtenerCategorias());
              setTimeout(() => onSaved(), 1000);
            }}
          >
            <AjustesServidorWeb
              urlServidorWeb={urlServidorWeb}
              setUrlServidorWeb={setUrlServidorWeb}
              esAppTauri={esAppTauri}
              setBackupStatus={setBackupStatus}
            />
          </AjustesRespaldos>

          <AjustesActualizaciones
            infoActualizacion={infoActualizacion}
            setInfoActualizacion={setInfoActualizacion}
            instalandoActualizacion={instalandoActualizacion}
            setInstalandoActualizacion={setInstalandoActualizacion}
            comprobandoActualizacion={comprobandoActualizacion}
            setComprobandoActualizacion={setComprobandoActualizacion}
            backupStatus={backupStatus}
            setBackupStatus={setBackupStatus}
            esAppTauri={esAppTauri}
          />
        </div>

        <div className="flex items-center justify-between gap-2 mt-6 pt-4 border-t border-slate-700">
          <span className="text-[11px] font-mono text-slate-500 select-none">EvMIM {versionApp}</span>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-700 rounded-xl text-sm text-slate-400 hover:bg-slate-700 transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleGuardar}
              className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-sm font-medium flex items-center gap-2 shadow transition"
            >
              <Save className="w-4 h-4" /> Guardar Parámetros
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
