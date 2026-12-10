import React, { useState } from 'react';
import {
  Plus,
  ClipboardList,
  BarChart2,
  Users,
  TableIcon,
  Trash2,
  Edit3,
  BookOpen,
  Check,
  X,
  Save,
} from 'lucide-react';
import { Curso, Asignatura } from '../../types';
import { DatabaseService } from '../../services/db';
import { confirmarAccion } from '../ConfirmModal';

export type TabCurso = 'planilla' | 'actividades' | 'estudiantes' | 'analitica';

interface CursoCabeceraProps {
  curso: Curso;
  asignaturas: Asignatura[];
  activeAsignatura: Asignatura | null;
  onSeleccionarAsignatura: (id: string | null) => void;
  periodo: number;
  cantidadPeriodos: number;
  onCambiarPeriodo: (nuevoPeriodo: number) => void;
  totalEstudiantes: number;
  totalActividades: number;
  tab: TabCurso;
  onCambiarTab: (tab: TabCurso) => void;
  onEditarCurso: () => void;
  onCursoDeleted?: () => void;
  onRefresh: () => void;
  creandoAsignatura: boolean;
  setCreandoAsignatura: (v: boolean) => void;
}

export const CursoCabecera: React.FC<CursoCabeceraProps> = ({
  curso,
  asignaturas,
  activeAsignatura,
  onSeleccionarAsignatura,
  periodo,
  cantidadPeriodos,
  onCambiarPeriodo,
  totalEstudiantes,
  totalActividades,
  tab,
  onCambiarTab,
  onEditarCurso,
  onCursoDeleted,
  onRefresh,
  creandoAsignatura,
  setCreandoAsignatura,
}) => {
  const [nuevaAsigNombre, setNuevaAsigNombre] = useState('');
  const [asignaturaEditando, setAsignaturaEditando] = useState<Asignatura | null>(null);
  const [nombreAsignaturaEditada, setNombreAsignaturaEditada] = useState('');

  const handleEliminarCurso = async () => {
    const ok = await confirmarAccion({
      titulo: `Eliminar curso "${curso.nombre}"`,
      mensaje: `¿Eliminar el curso "${curso.nombre}"? Se perderán todas sus asignaturas, actividades y notas asociadas.`,
    });
    if (ok) {
      DatabaseService.eliminarCurso(curso.id);
      onCursoDeleted?.();
    }
  };

  const handleCrearAsignatura = () => {
    if (!nuevaAsigNombre.trim()) return;
    const nueva = DatabaseService.agregarAsignatura(curso.id, nuevaAsigNombre.trim());
    setNuevaAsigNombre('');
    setCreandoAsignatura(false);
    onSeleccionarAsignatura(nueva.id);
    onRefresh();
  };

  const handleGuardarEdicionAsignatura = () => {
    if (!asignaturaEditando || !nombreAsignaturaEditada.trim()) return;
    DatabaseService.actualizarAsignatura({
      ...asignaturaEditando,
      nombre: nombreAsignaturaEditada.trim(),
    });
    setAsignaturaEditando(null);
    onRefresh();
  };

  const handleEliminarAsignatura = async (asigId: string, asigNombre: string) => {
    const ok = await confirmarAccion({
      titulo: `Eliminar asignatura "${asigNombre}"`,
      mensaje: `¿Eliminar la asignatura "${asigNombre}"? Se borrarán sus actividades y calificaciones asociadas.`,
    });
    if (ok) {
      DatabaseService.eliminarAsignatura(asigId);
      if (activeAsignatura?.id === asigId) {
        const restantes = asignaturas.filter(a => a.id !== asigId);
        onSeleccionarAsignatura(restantes[0]?.id || null);
      }
      onRefresh();
    }
  };

  const tabs: { id: TabCurso; label: string; icon: React.ElementType }[] = [
    { id: 'planilla', label: 'Planilla', icon: TableIcon },
    { id: 'actividades', label: `Actividades (${totalActividades})`, icon: ClipboardList },
    { id: 'estudiantes', label: `Estudiantes (${totalEstudiantes})`, icon: Users },
    { id: 'analitica', label: 'Analítica', icon: BarChart2 },
  ];

  return (
    <>
      {/* Header del curso */}
      <div className="bg-gradient-to-r from-sky-700 to-sky-800 px-6 py-4 text-white flex-shrink-0 flex items-center justify-between shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold">{curso.nombre}</h2>
            <button
              onClick={onEditarCurso}
              className="p-1 text-sky-200 hover:text-white hover:bg-sky-600/50 rounded-lg transition"
              title="Modificar nombre y datos del curso"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-3 mt-1 text-sky-200 text-xs">
            <span>Año {curso.anioId}</span>
            <span>·</span>
            <span>{totalEstudiantes} estudiantes</span>
            <span>·</span>
            <span>{asignaturas.length} asignaturas</span>
            {activeAsignatura && (
              <>
                <span>·</span>
                <span className="font-semibold text-white bg-sky-900/60 px-2 py-0.5 rounded">
                  {activeAsignatura.nombre}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-sky-900/60 border border-sky-600/50 rounded-xl px-3 py-1.5">
            <span className="text-sky-200 text-xs font-semibold uppercase tracking-wide">Periodo</span>
            <div className="flex gap-1">
              {Array.from({ length: cantidadPeriodos }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => onCambiarPeriodo(p)}
                  className={`w-7 h-7 rounded-lg text-xs font-bold transition ${
                    periodo === p ? 'bg-white text-sky-800 shadow' : 'text-sky-200 hover:bg-sky-700/60'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {onCursoDeleted && (
            <button
              onClick={handleEliminarCurso}
              className="p-2 bg-sky-900/60 hover:bg-rose-600 border border-sky-600/50 hover:border-rose-500 rounded-xl text-sky-200 hover:text-white transition"
              title="Eliminar este curso"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Barra de asignaturas */}
      <div className="bg-slate-800/95 border-b border-slate-700 px-6 py-2.5 flex items-center justify-between gap-3 overflow-x-auto flex-shrink-0">
        <div className="flex items-center gap-2 flex-wrap flex-1">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mr-1">
            <BookOpen className="w-3.5 h-3.5 text-sky-400" /> Asignaturas:
          </span>

          {asignaturas.length === 0 ? (
            <span className="text-xs text-slate-500 italic">No hay asignaturas creadas aún.</span>
          ) : (
            asignaturas.map(asig => {
              const activa = activeAsignatura?.id === asig.id;
              return (
                <div
                  key={asig.id}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition border ${
                    activa
                      ? 'bg-sky-600 border-sky-500 text-white shadow'
                      : 'bg-slate-700/70 border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <button
                    onClick={() => onSeleccionarAsignatura(asig.id)}
                    className="truncate max-w-[150px]"
                  >
                    {asig.nombre}
                  </button>

                  <button
                    onClick={() => {
                      setAsignaturaEditando(asig);
                      setNombreAsignaturaEditada(asig.nombre);
                    }}
                    className={`p-0.5 rounded hover:bg-black/20 ${
                      activa ? 'text-sky-200' : 'text-slate-400 hover:text-sky-300'
                    }`}
                    title="Modificar nombre de asignatura"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>

                  <button
                    onClick={() => handleEliminarAsignatura(asig.id, asig.nombre)}
                    className={`p-0.5 rounded hover:bg-black/20 ${
                      activa ? 'text-sky-200 hover:text-rose-200' : 'text-slate-400 hover:text-rose-400'
                    }`}
                    title="Eliminar asignatura"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {!creandoAsignatura ? (
            <button
              onClick={() => setCreandoAsignatura(true)}
              className="text-xs bg-slate-700 hover:bg-slate-600 text-sky-300 hover:text-white border border-slate-600 px-3 py-1 rounded-xl font-medium flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Nueva Asignatura
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-slate-700 p-1 rounded-xl border border-sky-500">
              <input
                type="text"
                value={nuevaAsigNombre}
                onChange={e => setNuevaAsigNombre(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCrearAsignatura()}
                placeholder="Nombre materia..."
                className="px-2 py-0.5 bg-slate-800 text-xs text-white rounded outline-none w-36"
                autoFocus
              />
              <button
                onClick={handleCrearAsignatura}
                className="p-1 bg-sky-600 hover:bg-sky-500 text-white rounded"
                title="Guardar"
              >
                <Check className="w-3 h-3" />
              </button>
              <button
                onClick={() => setCreandoAsignatura(false)}
                className="p-1 text-slate-400 hover:text-slate-200"
                title="Cancelar"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Edición rápida de asignatura */}
      {asignaturaEditando && (
        <div className="bg-slate-800 border-b border-sky-600/50 px-6 py-2 flex items-center gap-3">
          <span className="text-xs text-sky-400 font-semibold flex items-center gap-1">
            <Edit3 className="w-3.5 h-3.5" /> Modificar Asignatura:
          </span>
          <input
            type="text"
            value={nombreAsignaturaEditada}
            onChange={e => setNombreAsignaturaEditada(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleGuardarEdicionAsignatura()}
            className="px-3 py-1 bg-slate-700 border border-slate-600 text-xs text-white rounded-lg outline-none w-56"
            autoFocus
          />
          <button
            onClick={handleGuardarEdicionAsignatura}
            className="px-3 py-1 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1 transition shadow"
          >
            <Save className="w-3 h-3" /> Guardar
          </button>
          <button
            onClick={() => setAsignaturaEditando(null)}
            className="px-2 py-1 text-xs text-slate-400 hover:text-slate-200"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Pestañas */}
      <div className="bg-slate-800 border-b border-slate-700 flex-shrink-0">
        <div className="flex gap-0 px-6">
          {tabs.map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => onCambiarTab(t.id)}
                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition ${
                  tab === t.id
                    ? 'border-sky-500 text-sky-400'
                    : 'border-transparent text-slate-500 hover:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
