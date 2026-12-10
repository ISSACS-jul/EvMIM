import React from 'react';
import { Plus, ClipboardList, Trash2, Edit3, BookOpen, Sparkles } from 'lucide-react';
import { Actividad, Asignatura, CategoriaEvaluacion } from '../../types';
import { DatabaseService } from '../../services/db';
import { confirmarAccion } from '../ConfirmModal';

interface CursoTabActividadesProps {
  activeAsignatura: Asignatura | null;
  periodo: number;
  actividades: Actividad[];
  categorias: CategoriaEvaluacion[];
  totalEstudiantes: number;
  notaAprobatoria: number;
  onCrearAsignatura: () => void;
  onNuevaActividad: () => void;
  onEditarActividad: (act: Actividad) => void;
  onCalificarActividad: (act: Actividad) => void;
  onAbrirEvaluadorProfundo: (act: Actividad) => void;
  onRefresh: () => void;
}

export const CursoTabActividades: React.FC<CursoTabActividadesProps> = ({
  activeAsignatura,
  periodo,
  actividades,
  categorias,
  totalEstudiantes,
  notaAprobatoria,
  onCrearAsignatura,
  onNuevaActividad,
  onEditarActividad,
  onCalificarActividad,
  onAbrirEvaluadorProfundo,
  onRefresh,
}) => {
  const handleEliminarActividad = async (actId: string, actTitulo: string) => {
    const ok = await confirmarAccion({
      titulo: `Eliminar actividad "${actTitulo}"`,
      mensaje: `¿Eliminar la actividad "${actTitulo}"? Se borrarán todas sus calificaciones.`,
    });
    if (ok) {
      DatabaseService.eliminarActividad(actId);
      onRefresh();
    }
  };

  if (!activeAsignatura) {
    return (
      <div className="text-center py-20 bg-slate-800/40 border border-slate-800 rounded-2xl text-slate-500">
        <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-25 text-sky-400" />
        <p className="font-semibold text-slate-300">No hay asignaturas en este curso</p>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          Para crear actividades primero debes crear al menos una asignatura.
        </p>
        <button
          onClick={onCrearAsignatura}
          className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition shadow"
        >
          <Plus className="w-4 h-4" /> Nueva Asignatura
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
        <h3 className="text-sm font-semibold text-slate-400">
          Actividades de {activeAsignatura.nombre} — Periodo {periodo}
        </h3>
        <button
          onClick={onNuevaActividad}
          className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
        >
          <Plus className="w-4 h-4" /> Nueva Actividad
        </button>
      </div>

      {actividades.length === 0 ? (
        <div className="text-center py-16 text-slate-600">
          <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium text-slate-500">
            Sin actividades para {activeAsignatura.nombre} en el Periodo {periodo}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Crea una nueva actividad usando el botón superior
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {categorias.map(cat => {
            const actsDeCategoria = actividades.filter(a => a.categoriaId === cat.id);
            if (actsDeCategoria.length === 0) return null;
            return (
              <div key={cat.id} className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {cat.nombre} · {cat.pesoPorcentaje}%
                  </span>
                </div>
                <div className="space-y-1.5">
                  {actsDeCategoria.map(act => {
                    const califs = DatabaseService.obtenerCalificaciones(act.id);
                    const prom =
                      califs.length > 0
                        ? califs.reduce((a, c) => a + c.nota, 0) / califs.length
                        : null;
                    return (
                      <div
                        key={act.id}
                        className="flex items-center gap-3 p-3.5 bg-slate-800 hover:bg-slate-700/80 rounded-xl border border-slate-700 hover:border-sky-700 transition group"
                      >
                        <div
                          className="w-1 h-10 rounded-full flex-shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <div
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={() => onCalificarActividad(act)}
                        >
                          <div className="font-semibold text-slate-200 text-sm group-hover:text-sky-300 transition truncate">
                            {act.titulo}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap gap-2">
                            <span>📅 {act.fechaActividad}</span>
                            <span>· P{act.periodo}</span>
                            <span>
                              · {califs.length}/{totalEstudiantes} calificados
                            </span>
                            {act.archivoAdjuntoNombre && <span>📎 {act.archivoAdjuntoNombre}</span>}
                          </div>
                          {act.descripcion && (
                            <div className="text-xs text-slate-600 mt-0.5 italic truncate">
                              "{act.descripcion}"
                            </div>
                          )}
                        </div>

                        {prom !== null ? (
                          <div
                            onClick={() => onCalificarActividad(act)}
                            className={`text-sm font-bold px-3 py-1 rounded-lg cursor-pointer ${
                              prom >= notaAprobatoria
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-rose-500/20 text-rose-400'
                            }`}
                          >
                            x̄ {prom.toFixed(2)}
                          </div>
                        ) : (
                          <div
                            onClick={() => onCalificarActividad(act)}
                            className="text-xs text-slate-600 bg-slate-700 px-3 py-1 rounded-lg cursor-pointer"
                          >
                            Sin notas
                          </div>
                        )}

                        <div className="flex items-center gap-1 pl-2 border-l border-slate-700/80">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              onAbrirEvaluadorProfundo(act);
                            }}
                            className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-slate-700 rounded-lg transition"
                            title="Calificar con Evaluador Profundo (Aciertos y Curvas)"
                          >
                            <Sparkles className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              onEditarActividad(act);
                            }}
                            className="p-1.5 text-slate-400 hover:text-sky-300 hover:bg-slate-700 rounded-lg transition"
                            title="Modificar actividad"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              handleEliminarActividad(act.id, act.titulo);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-700 rounded-lg transition"
                            title="Borrar actividad"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
