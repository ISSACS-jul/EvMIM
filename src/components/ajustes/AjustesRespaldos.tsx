import React, { useState, useRef } from 'react';
import JSZip from 'jszip';
import { invoke } from '@tauri-apps/api/core';
import {
  Database,
  Download,
  Upload,
  FolderOpen,
  FileJson,
  FileArchive,
  Filter,
  X,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { BackupData } from '../../types';
import { DatabaseService } from '../../services/db';
import { guardarArchivoConDialogo } from '../../services/fileSaver';
import { obtenerMensajeError } from '../../utils/errores';

interface AjustesRespaldosProps {
  esAppTauri: boolean;
  backupStatus: string | null;
  setBackupStatus: (v: string | null) => void;
  onDatosRestaurados: () => void;
  children?: React.ReactNode;
}

export const AjustesRespaldos: React.FC<AjustesRespaldosProps> = ({
  esAppTauri,
  backupStatus,
  setBackupStatus,
  onDatosRestaurados,
  children,
}) => {
  const [exportPanelOpen, setExportPanelOpen] = useState(false);
  const [exportEspecificaOpen, setExportEspecificaOpen] = useState(false);
  const [selectedCursoIds, setSelectedCursoIds] = useState<string[]>([]);
  const [selectedAsigIds, setSelectedAsigIds] = useState<string[]>([]);
  const [especificaConZip, setEspecificaConZip] = useState(false);
  const [pendienteImportarJson, setPendienteImportarJson] = useState<{
    jsonText: string;
    nombreArchivo: string;
    esEspecifica: boolean;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const cursosDisponibles = DatabaseService.obtenerCursos();
  const asignaturasDisponibles = DatabaseService.obtenerAsignaturas();
  const aniosDisponibles = DatabaseService.obtenerAnios();

  const generarZipDesdeBackup = async (dataConAdjuntos: BackupData, filename: string) => {
    const zip = new JSZip();
    const adjuntosFolder = zip.folder('Adjuntos');
    let countAdjuntos = 0;

    const actividadesLimpias = (dataConAdjuntos.actividades || []).map(act => {
      if (act.archivoAdjuntoBase64 && act.archivoAdjuntoNombre && adjuntosFolder) {
        const base64Parts = act.archivoAdjuntoBase64.split(',');
        const rawBase64 = base64Parts.length > 1 ? base64Parts[1] : base64Parts[0];
        const nombreSeguro = `${act.id}__${act.archivoAdjuntoNombre}`;
        adjuntosFolder.file(nombreSeguro, rawBase64, { base64: true });
        countAdjuntos++;
      }
      const copia = { ...act };
      delete copia.archivoAdjuntoBase64;
      return copia;
    });

    const jsonParaZip: BackupData = {
      ...dataConAdjuntos,
      actividades: actividadesLimpias,
    };

    zip.file('backup.json', JSON.stringify(jsonParaZip, null, 2));
    const zipBytes = await zip.generateAsync({ type: 'uint8array' });
    const guardado = await guardarArchivoConDialogo(zipBytes, filename, 'zip', 'Archivo ZIP');
    return { countAdjuntos, guardado };
  };

  const handleExportarSoloJson = async () => {
    try {
      const data = DatabaseService.exportarBackupCompleto();
      const hoy = new Date().toISOString().split('T')[0];
      const guardado = await guardarArchivoConDialogo(
        JSON.stringify(data, null, 2),
        `evaluador-respaldo-${hoy}.json`,
        'json',
        'Archivo JSON'
      );
      if (guardado) {
        setBackupStatus('✓ Respaldo solo JSON guardado correctamente.');
        setTimeout(() => setBackupStatus(null), 3500);
      }
    } catch (err: unknown) {
      setBackupStatus(`❌ Error al exportar JSON: ${obtenerMensajeError(err)}`);
    }
  };

  const handleExportarZipCompleto = async () => {
    try {
      const data = DatabaseService.exportarBackupCompleto();
      const hoy = new Date().toISOString().split('T')[0];
      const { countAdjuntos, guardado } = await generarZipDesdeBackup(
        data,
        `evaluador-respaldo-completo-${hoy}.zip`
      );
      if (guardado) {
        setBackupStatus(`✓ ZIP completo guardado (JSON + ${countAdjuntos} archivo(s) adjunto(s)).`);
        setTimeout(() => setBackupStatus(null), 4000);
      }
    } catch (err: unknown) {
      setBackupStatus(`❌ Error al generar ZIP: ${obtenerMensajeError(err)}`);
    }
  };

  const handleExportarEspecifica = async () => {
    if (selectedCursoIds.length === 0 && selectedAsigIds.length === 0) {
      setBackupStatus('❌ Selecciona al menos un curso o una asignatura para exportar.');
      return;
    }
    try {
      const data = DatabaseService.exportarBackupEspecifico({
        cursoIds: selectedCursoIds,
        asignaturaIds: selectedAsigIds,
        incluirAdjuntos: especificaConZip,
      });
      const hoy = new Date().toISOString().split('T')[0];

      if (especificaConZip) {
        const { countAdjuntos, guardado } = await generarZipDesdeBackup(
          data,
          `evmim-especifico-${hoy}.zip`
        );
        if (guardado) {
          setBackupStatus(
            `✓ Exportación específica en ZIP guardada (${data.cursos.length} curso(s), ${data.asignaturas.length} asignatura(s), ${countAdjuntos} adjunto(s)).`
          );
          setTimeout(() => setBackupStatus(null), 4000);
        }
      } else {
        const guardado = await guardarArchivoConDialogo(
          JSON.stringify(data, null, 2),
          `evmim-especifico-${hoy}.json`,
          'json',
          'Archivo JSON'
        );
        if (guardado) {
          setBackupStatus(
            `✓ Exportación específica JSON guardada (${data.cursos.length} curso(s), ${data.asignaturas.length} asignatura(s), ${data.actividades.length} actividad(es)).`
          );
          setTimeout(() => setBackupStatus(null), 4000);
        }
      }
    } catch (err: unknown) {
      setBackupStatus(`❌ Error en exportación específica: ${obtenerMensajeError(err)}`);
    }
  };

  const handleAbrirCarpetaDatos = async () => {
    try {
      if (!esAppTauri) {
        setBackupStatus(
          'En modo navegador web, los datos se guardan en el almacenamiento interno (localStorage). Usa la app de escritorio para abrir la carpeta local.'
        );
        return;
      }
      const ruta = await invoke<string>('abrir_carpeta_datos');
      setBackupStatus(`✓ Carpeta de almacenamiento local abierta: ${ruta}`);
      setTimeout(() => setBackupStatus(null), 5000);
    } catch (err: unknown) {
      setBackupStatus(`❌ No se pudo abrir la carpeta local: ${obtenerMensajeError(err)}`);
    }
  };

  const handleImportarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    try {
      let jsonText = '';
      if (file.name.toLowerCase().endsWith('.zip')) {
        const zip = await JSZip.loadAsync(file);
        const jsonEntry =
          zip.file('backup.json') ||
          Object.values(zip.files).find(f => !f.dir && f.name.toLowerCase().endsWith('.json'));

        if (!jsonEntry) {
          setBackupStatus('❌ El archivo ZIP no contiene un archivo JSON de respaldo válido.');
          return;
        }

        const rawJson = await jsonEntry.async('string');
        const parsed = JSON.parse(rawJson) as BackupData;

        if (Array.isArray(parsed.actividades)) {
          for (const act of parsed.actividades) {
            if (!act.archivoAdjuntoBase64 && act.archivoAdjuntoNombre) {
              const adjEntry =
                zip.file(`Adjuntos/${act.id}__${act.archivoAdjuntoNombre}`) ||
                zip.file(`Adjuntos/${act.archivoAdjuntoNombre}`);
              if (adjEntry) {
                const base64 = await adjEntry.async('base64');
                const ext = act.archivoAdjuntoNombre.split('.').pop()?.toLowerCase() || '';
                const mime =
                  ext === 'pdf'
                    ? 'application/pdf'
                    : ext === 'png'
                    ? 'image/png'
                    : ext === 'jpg' || ext === 'jpeg'
                    ? 'image/jpeg'
                    : 'application/octet-stream';
                act.archivoAdjuntoBase64 = `data:${mime};base64,${base64}`;
              }
            }
          }
        }
        jsonText = JSON.stringify(parsed);
      } else {
        jsonText = await file.text();
      }

      if (!jsonText) return;
      const parsedCheck = JSON.parse(jsonText) as BackupData;
      const esEspecifica = String(parsedCheck?.sistema || '').includes('Específica');

      setPendienteImportarJson({
        jsonText,
        nombreArchivo: file.name,
        esEspecifica,
      });
    } catch (err: unknown) {
      setBackupStatus(`❌ Error al procesar el archivo: ${obtenerMensajeError(err)}`);
    }
  };

  const ejecutarImportacion = (modo: 'combinar' | 'reemplazar') => {
    if (!pendienteImportarJson) return;
    const res =
      modo === 'combinar'
        ? DatabaseService.fusionarBackup(pendienteImportarJson.jsonText)
        : DatabaseService.importarBackup(pendienteImportarJson.jsonText);

    setPendienteImportarJson(null);

    if (res.ok) {
      setBackupStatus(
        modo === 'combinar'
          ? `✓ ${res.mensaje} (+${res.count?.cursos || 0} curso(s), +${res.count?.estudiantes || 0} estudiante(s), +${res.count?.actividades || 0} actividad(es), +${res.count?.calificaciones || 0} nota(s)).`
          : `✓ ${res.mensaje} (${res.count?.estudiantes || 0} estudiantes, ${res.count?.cursos || 0} cursos, ${res.count?.calificaciones || 0} calificaciones restauradas).`
      );
      onDatosRestaurados();
    } else {
      setBackupStatus(`❌ ${res.mensaje}`);
    }
  };

  return (
    <section className="bg-slate-900/60 p-4 rounded-xl border border-slate-700 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <Database className="w-4 h-4 text-sky-400" /> 6. Copia de Seguridad y Sistema
        </h3>
      </div>
      <p className="text-xs text-slate-400">
        Exporta toda tu base de datos en JSON o ZIP con adjuntos, realiza una exportación específica o restaura un respaldo existente.
      </p>

      {backupStatus && (
        <div
          className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
            backupStatus.startsWith('✓')
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
          }`}
        >
          {backupStatus.startsWith('✓') ? (
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{backupStatus}</span>
        </div>
      )}

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportarFile}
        accept=".json,.zip,application/json,application/zip"
        className="hidden"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setExportPanelOpen(prev => !prev)}
          className={`h-full min-h-[72px] p-3.5 border rounded-xl flex items-center gap-3 transition text-left group ${
            exportPanelOpen
              ? 'bg-sky-600/20 border-sky-500'
              : 'bg-slate-800 hover:bg-slate-750 border-slate-700 hover:border-sky-500'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 group-hover:scale-105 transition flex-shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-200 group-hover:text-sky-300">Exportar Respaldo</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Solo JSON, ZIP completo o Específica</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="h-full min-h-[72px] p-3.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-amber-500 rounded-xl flex items-center gap-3 transition text-left group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-105 transition flex-shrink-0">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-200 group-hover:text-amber-300">
              Importar / Restaurar (.json / .zip)
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Carga solo JSON o un ZIP con adjuntos</div>
          </div>
        </button>
      </div>

      <button
        type="button"
        onClick={handleAbrirCarpetaDatos}
        className="w-full p-3 bg-slate-800/70 hover:bg-slate-800 border border-slate-700 hover:border-sky-500/70 rounded-xl flex items-center justify-between gap-3 transition text-left group"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-700/70 border border-slate-600 flex items-center justify-center text-sky-400 group-hover:scale-105 transition flex-shrink-0">
            <FolderOpen className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-200 group-hover:text-sky-300">
              Abrir ubicación de almacenamiento local
            </div>
            <div className="text-[11px] text-slate-400">
              Abre el explorador de archivos en la carpeta donde se guardan los datos
            </div>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-sky-400 px-2 py-1 rounded bg-sky-500/10 border border-sky-500/20 flex-shrink-0">
          Abrir carpeta
        </span>
      </button>

      {pendienteImportarJson && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/40 rounded-xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h5 className="text-xs font-bold text-amber-300">
                Archivo listo para importar: {pendienteImportarJson.nombreArchivo}
              </h5>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {pendienteImportarJson.esEspecifica
                  ? 'Se detectó una Exportación Específica. Se recomienda combinarla para unir estos cursos sin borrar tus datos.'
                  : 'Elige si deseas unir este respaldo con tus datos actuales o reemplazar toda tu base de datos.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPendienteImportarJson(null)}
              className="p-1 text-slate-400 hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2 justify-end">
            <button
              type="button"
              onClick={() => ejecutarImportacion('combinar')}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shadow transition"
            >
              Unir / Combinar con datos actuales
            </button>
            <button
              type="button"
              onClick={() => ejecutarImportacion('reemplazar')}
              className="px-3.5 py-2 bg-rose-600/80 hover:bg-rose-600 text-white rounded-lg text-xs font-semibold transition"
            >
              Reemplazar todo el sistema
            </button>
          </div>
        </div>
      )}

      {exportPanelOpen && (
        <div className="p-3.5 bg-slate-800/80 border border-slate-700 rounded-xl space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleExportarSoloJson}
              className="p-3 bg-slate-900/70 hover:bg-slate-900 border border-slate-700 hover:border-sky-500 rounded-xl flex flex-col gap-1.5 text-left transition"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <FileJson className="w-4 h-4" /> Solo JSON
              </div>
              <span className="text-[11px] text-slate-400 leading-snug">
                Base de datos ligera sin archivos adjuntos.
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportarZipCompleto}
              className="p-3 bg-slate-900/70 hover:bg-slate-900 border border-slate-700 hover:border-emerald-500 rounded-xl flex flex-col gap-1.5 text-left transition"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <FileArchive className="w-4 h-4" /> ZIP (JSON + Adjuntos)
              </div>
              <span className="text-[11px] text-slate-400 leading-snug">
                Archivo .zip con JSON y todos los adjuntos.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setExportEspecificaOpen(prev => !prev)}
              className={`p-3 border rounded-xl flex flex-col gap-1.5 text-left transition ${
                exportEspecificaOpen
                  ? 'bg-sky-600/20 border-sky-500'
                  : 'bg-slate-900/70 hover:bg-slate-900 border-slate-700 hover:border-sky-400'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <Filter className="w-4 h-4 text-sky-400" /> Exportación Específica
              </div>
              <span className="text-[11px] text-slate-400 leading-snug">
                Elige cursos, asignaturas o una materia puntual.
              </span>
            </button>
          </div>

          {exportEspecificaOpen && (
            <div className="p-3 bg-slate-900/90 border border-slate-700/80 rounded-xl space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h5 className="text-xs font-bold text-slate-200">Selecciona qué datos deseas exportar</h5>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={especificaConZip}
                    onChange={e => setEspecificaConZip(e.target.checked)}
                    className="rounded border-slate-600"
                  />
                  Incluir adjuntos en archivo .zip
                </label>
              </div>

              {cursosDisponibles.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No hay cursos registrados aún.</p>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                  {cursosDisponibles.map(c => {
                    const anio = aniosDisponibles.find(a => a.id === c.anioId);
                    const asigsCurso = asignaturasDisponibles.filter(a => a.cursoId === c.id);
                    return (
                      <div
                        key={c.id}
                        className="p-2 bg-slate-800/70 border border-slate-700/70 rounded-lg space-y-1.5"
                      >
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedCursoIds.includes(c.id)}
                            onChange={() =>
                              setSelectedCursoIds(prev =>
                                prev.includes(c.id) ? prev.filter(id => id !== c.id) : [...prev, c.id]
                              )
                            }
                            className="rounded border-slate-600"
                          />
                          <span>{c.nombre}</span>
                          <span className="text-[10px] font-normal text-slate-400">
                            (Año {anio?.nombre || c.anioId}) — Curso completo
                          </span>
                        </label>
                        {asigsCurso.length > 0 && (
                          <div className="pl-5 flex flex-wrap gap-2">
                            {asigsCurso.map(asig => (
                              <label
                                key={asig.id}
                                className="flex items-center gap-1.5 text-[11px] text-slate-300 bg-slate-900/70 border border-slate-700 px-2 py-0.5 rounded-md cursor-pointer hover:border-sky-500/60"
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedAsigIds.includes(asig.id)}
                                  onChange={() =>
                                    setSelectedAsigIds(prev =>
                                      prev.includes(asig.id)
                                        ? prev.filter(id => id !== asig.id)
                                        : [...prev, asig.id]
                                    )
                                  }
                                  className="rounded border-slate-600"
                                />
                                <span>{asig.nombre}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCursoIds([]);
                    setSelectedAsigIds([]);
                  }}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200"
                >
                  Limpiar selección
                </button>
                <button
                  type="button"
                  onClick={handleExportarEspecifica}
                  className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar Exportación ({especificaConZip ? 'ZIP' : 'JSON'})
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {children}
    </section>
  );
};
