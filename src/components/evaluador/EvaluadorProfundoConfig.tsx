import React from 'react';
import { BookOpen, Calendar, TrendingUp, Plus, Trash2 } from 'lucide-react';
import {
  Actividad,
  AnioLectivo,
  Asignatura,
  ConfiguracionSistema,
  CriterioRubrica,
  Curso,
  Estudiante,
} from '../../types';
import { ModoEvaluacionProfunda } from '../../services/evaluadorProfundoCalculo';

interface EvaluadorProfundoConfigProps {
  anios: AnioLectivo[];
  selectedAnioId: string;
  onSelectAnio: (id: string) => void;
  cursosDelAnio: Curso[];
  selectedCursoId: string;
  onSelectCurso: (id: string) => void;
  asignaturasDelCurso: Asignatura[];
  selectedAsignaturaId: string;
  onSelectAsignatura: (id: string) => void;
  actividadesDisponibles: Actividad[];
  selectedActividadId: string;
  onSelectActividad: (id: string) => void;
  estudiantes: Estudiante[];
  modo: ModoEvaluacionProfunda;
  onChangeModo: (modo: ModoEvaluacionProfunda) => void;
  totalPreguntasOriginal: number;
  onChangeTotalPreguntas: (total: number) => void;
  totalPreguntasEvaluadas: number;
  preguntasExcluidasCount: number;
  bonificacionPuntos: number;
  onChangeBonificacion: (pts: number) => void;
  normalizacionActiva: boolean;
  onChangeNormalizacion: (activa: boolean) => void;
  estudianteReferenciaId: string;
  onChangeEstudianteReferencia: (id: string) => void;
  mejorAciertoGrupo: number;
  getAciertosEst: (estId: string) => number;
  criteriosRubrica: CriterioRubrica[];
  onChangeCriteriosRubrica: React.Dispatch<React.SetStateAction<CriterioRubrica[]>>;
  sumaPesosRubrica: number;
  config: ConfiguracionSistema;
}

export const EvaluadorProfundoConfig: React.FC<EvaluadorProfundoConfigProps> = ({
  anios,
  selectedAnioId,
  onSelectAnio,
  cursosDelAnio,
  selectedCursoId,
  onSelectCurso,
  asignaturasDelCurso,
  selectedAsignaturaId,
  onSelectAsignatura,
  actividadesDisponibles,
  selectedActividadId,
  onSelectActividad,
  estudiantes,
  modo,
  onChangeModo,
  totalPreguntasOriginal,
  onChangeTotalPreguntas,
  totalPreguntasEvaluadas,
  preguntasExcluidasCount,
  bonificacionPuntos,
  onChangeBonificacion,
  normalizacionActiva,
  onChangeNormalizacion,
  estudianteReferenciaId,
  onChangeEstudianteReferencia,
  mejorAciertoGrupo,
  getAciertosEst,
  criteriosRubrica,
  onChangeCriteriosRubrica,
  sumaPesosRubrica,
  config,
}) => {
  return (
    <>
      {/* Barra de Selección de Actividad */}
      <div className="bg-slate-850 px-6 py-3 border-b border-slate-800 flex items-center justify-between flex-wrap gap-3 flex-shrink-0">
        <div className="flex items-center gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 px-2.5 py-1.5 rounded-xl">
            <Calendar className="w-3.5 h-3.5 text-sky-400" />
            <select
              value={selectedAnioId}
              onChange={e => onSelectAnio(e.target.value)}
              className="bg-transparent text-slate-200 outline-none font-semibold cursor-pointer"
            >
              {anios.map(a => (
                <option key={a.id} value={a.id} className="bg-slate-800 text-slate-200">
                  Año {a.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 px-2.5 py-1.5 rounded-xl">
            <BookOpen className="w-3.5 h-3.5 text-sky-400" />
            <select
              value={selectedCursoId}
              onChange={e => onSelectCurso(e.target.value)}
              className="bg-transparent text-slate-200 outline-none font-semibold cursor-pointer"
            >
              {cursosDelAnio.map(c => (
                <option key={c.id} value={c.id} className="bg-slate-800 text-slate-200">
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          {asignaturasDelCurso.length > 0 && (
            <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 px-2.5 py-1.5 rounded-xl">
              <span className="text-slate-400">Materia:</span>
              <select
                value={selectedAsignaturaId}
                onChange={e => onSelectAsignatura(e.target.value)}
                className="bg-transparent text-slate-200 outline-none font-semibold cursor-pointer"
              >
                {asignaturasDelCurso.map(a => (
                  <option key={a.id} value={a.id} className="bg-slate-800 text-slate-200">
                    {a.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 bg-sky-950/60 border border-sky-600/60 px-3 py-1.5 rounded-xl text-sky-200">
            <span className="font-semibold text-sky-400">Actividad:</span>
            {actividadesDisponibles.length === 0 ? (
              <span className="italic text-slate-400">Sin actividades creadas</span>
            ) : (
              <select
                value={selectedActividadId}
                onChange={e => onSelectActividad(e.target.value)}
                className="bg-transparent text-sky-100 font-bold outline-none cursor-pointer max-w-xs truncate"
              >
                {actividadesDisponibles.map(act => (
                  <option key={act.id} value={act.id} className="bg-slate-800 text-slate-200">
                    P{act.periodo} - {act.titulo}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-2">
          <span>{estudiantes.length} estudiantes matriculados</span>
        </div>
      </div>

      {/* Panel de Opciones y Configuración de Curva */}
      <div className="bg-slate-800/70 border-b border-slate-700/80 p-4 px-6 flex-shrink-0 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Modo de Ingreso:</span>
            <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-700">
              {[
                { id: 'aciertos', label: '🔢 Total de Aciertos' },
                { id: 'preguntas', label: '📋 Pregunta por Pregunta' },
                { id: 'rubrica', label: '📐 Rúbrica' },
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeModo(m.id as ModoEvaluacionProfunda)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                    modo === m.id
                      ? 'bg-sky-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {modo !== 'rubrica' && (
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-300">Total Preguntas de la Prueba:</label>
              <input
                type="number"
                min="1"
                max="100"
                value={totalPreguntasOriginal}
                onChange={e => {
                  const val = parseInt(e.target.value) || 1;
                  onChangeTotalPreguntas(Math.max(1, Math.min(100, val)));
                }}
                className="w-16 px-2 py-1 bg-slate-900 border border-slate-600 rounded-lg text-sm text-center text-white font-bold outline-none focus:border-sky-500"
              />
              <span className="text-xs text-slate-500">
                (Evaluadas: <b className="text-sky-400">{totalPreguntasEvaluadas}</b>
                {preguntasExcluidasCount > 0 && (
                  <span className="text-amber-400">, {preguntasExcluidasCount} anuladas</span>
                )}
                )
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-300">Puntos Extra:</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="5"
              value={bonificacionPuntos}
              onChange={e => onChangeBonificacion(parseFloat(e.target.value) || 0)}
              className="w-16 px-2 py-1 bg-slate-900 border border-slate-600 rounded-lg text-sm text-center text-white font-bold outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {modo !== 'rubrica' ? (
          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700/80 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={normalizacionActiva}
                  onChange={e => onChangeNormalizacion(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
              <div>
                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-400" /> Normalizar Notas por Estudiante de Referencia (Curva)
                </span>
                <p className="text-[11px] text-slate-400">
                  Ajusta la escala para que el mejor estudiante obtenga la nota máxima ({config.maxNota}) y escala a los demás proporcionalmente.
                </p>
              </div>
            </div>

            {normalizacionActiva && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-medium">Estudiante de Referencia:</span>
                <select
                  value={estudianteReferenciaId}
                  onChange={e => onChangeEstudianteReferencia(e.target.value)}
                  className="bg-slate-800 border border-amber-500/60 text-xs text-amber-300 px-3 py-1.5 rounded-lg outline-none font-semibold cursor-pointer"
                >
                  <option value="auto">
                    ⭐ Automático: Mejor del Grupo ({mejorAciertoGrupo} aciertos)
                  </option>
                  {estudiantes.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.apellido}, {e.nombre} ({getAciertosEst(e.id)} aciertos)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700/80 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <span className="text-xs font-bold text-slate-200">
                  Apartados de la Rúbrica (Texto, Nota y Peso %)
                </span>
                <span
                  className={`ml-2 text-[11px] font-bold px-2 py-0.5 rounded ${
                    sumaPesosRubrica === 100
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  Suma de pesos: {sumaPesosRubrica}%
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeCriteriosRubrica([
                    ...criteriosRubrica,
                    {
                      id: `crit_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                      nombre: `Apartado ${criteriosRubrica.length + 1}`,
                      pesoPorcentaje: 10,
                    },
                  ])
                }
                className="text-xs bg-sky-600 hover:bg-sky-500 text-white px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar apartado
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {criteriosRubrica.map((crit, idx) => (
                <div
                  key={crit.id}
                  className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg p-1.5"
                >
                  <span className="text-[10px] font-bold text-slate-500 px-1">#{idx + 1}</span>
                  <input
                    type="text"
                    value={crit.nombre}
                    onChange={e =>
                      onChangeCriteriosRubrica(prev =>
                        prev.map(c => (c.id === crit.id ? { ...c, nombre: e.target.value } : c))
                      )
                    }
                    placeholder="Nombre del apartado..."
                    className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 outline-none focus:border-sky-500"
                  />
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={crit.pesoPorcentaje}
                      onChange={e =>
                        onChangeCriteriosRubrica(prev =>
                          prev.map(c =>
                            c.id === crit.id
                              ? { ...c, pesoPorcentaje: Math.max(0, parseFloat(e.target.value) || 0) }
                              : c
                          )
                        )
                      }
                      className="w-12 bg-slate-900 border border-slate-700 rounded px-1 py-1 text-xs text-center font-bold text-sky-300 outline-none focus:border-sky-500"
                    />
                    <span className="text-[11px] text-slate-400">%</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      criteriosRubrica.length > 1 &&
                      onChangeCriteriosRubrica(prev => prev.filter(c => c.id !== crit.id))
                    }
                    disabled={criteriosRubrica.length <= 1}
                    className="p-1 text-slate-500 hover:text-rose-400 disabled:opacity-30 transition"
                    title="Eliminar apartado"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
