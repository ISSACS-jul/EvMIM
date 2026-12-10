import React from 'react';
import { X, Award, AlertTriangle, XCircle, BookOpen, Edit3 } from 'lucide-react';
import { Asignatura, Curso, Estudiante } from '../../types';
import { DatabaseService } from '../../services/db';

interface FichaCabeceraProps {
  estudiante: Estudiante;
  estadoAprobacion: 'aprobado' | 'en_riesgo' | 'reprobado';
  cursos: Curso[];
  activeCursoId: string;
  onSelectCurso: (cursoId: string) => void;
  asignaturasCurso: Asignatura[];
  activeAsignaturaId: string;
  onSelectAsignatura: (asigId: string) => void;
  onOpenEditar: () => void;
  onOpenExpediente: () => void;
  onClose: () => void;
}

export const FichaCabecera: React.FC<FichaCabeceraProps> = ({
  estudiante,
  estadoAprobacion,
  cursos,
  activeCursoId,
  onSelectCurso,
  asignaturasCurso,
  activeAsignaturaId,
  onSelectAsignatura,
  onOpenEditar,
  onOpenExpediente,
  onClose,
}) => {
  const statusConfig = {
    aprobado: {
      icon: Award,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/20 border-emerald-500/40',
      label: 'Aprobado',
    },
    en_riesgo: {
      icon: AlertTriangle,
      color: 'text-amber-400',
      bg: 'bg-amber-500/20 border-amber-500/40',
      label: 'En Riesgo',
    },
    reprobado: {
      icon: XCircle,
      color: 'text-rose-400',
      bg: 'bg-rose-500/20 border-rose-500/40',
      label: 'Reprobado',
    },
  };

  const sc = statusConfig[estadoAprobacion] || statusConfig.en_riesgo;
  const StatusIcon = sc.icon;
  const estudianteCursoIds = estudiante.cursoIds || [];

  return (
    <>
      {/* Header */}
      <div className="flex justify-between items-start mb-4 pb-4 border-b border-slate-700">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white text-xl font-bold shadow">
            {estudiante.nombre?.[0] || 'E'}
            {estudiante.apellido?.[0] || ''}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-100">
                {estudiante.apellido}, {estudiante.nombre}
              </h2>
              <button
                type="button"
                onClick={onOpenEditar}
                className="p-1 text-slate-400 hover:text-sky-400 hover:bg-slate-700/50 rounded-lg transition"
                title="Modificar datos del estudiante"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-500">{estudiante.codigo}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenExpediente}
            className="px-3 py-1.5 bg-sky-950/80 hover:bg-sky-900 border border-sky-700/60 rounded-xl text-xs font-semibold text-sky-300 flex items-center gap-1.5 transition shadow-sm"
            title="Consultar historial académico completo a lo largo de los distintos años"
          >
            <Award className="w-3.5 h-3.5 text-sky-400" />
            Historial Multianual
          </button>
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-sm font-semibold ${sc.bg} ${sc.color}`}
          >
            <StatusIcon className="w-4 h-4" /> {sc.label}
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-200 p-1 transition">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Trayectoria Académica */}
      {estudianteCursoIds.length > 0 ? (
        <div className="mb-6 bg-slate-900/60 p-3 rounded-xl border border-slate-700/60">
          <span className="text-xs text-slate-400 font-semibold flex items-center gap-1.5 mb-2">
            <BookOpen className="w-3.5 h-3.5 text-sky-400" />
            Historial y Trayectoria Académica (Año y Curso):
          </span>
          <div className="flex gap-2 flex-wrap">
            {estudianteCursoIds.map(cId => {
              const c = cursos.find(x => x.id === cId);
              if (!c) return null;
              const anio = DatabaseService.obtenerAnios().find(a => a.id === c.anioId);
              const isSelected = c.id === activeCursoId;
              return (
                <button
                  key={cId}
                  type="button"
                  onClick={() => onSelectCurso(c.id)}
                  className={`text-xs px-3 py-1.5 rounded-xl font-medium transition flex items-center gap-1.5 border ${
                    isSelected
                      ? 'bg-sky-600 border-sky-500 text-white shadow font-semibold'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <span className="opacity-70 text-[10px] uppercase font-bold tracking-wider">
                    Año {anio?.nombre || c.anioId}:
                  </span>
                  <span>{c.nombre}</span>
                </button>
              );
            })}
          </div>
          {asignaturasCurso.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-slate-700/60 flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-400">Asignatura analizada:</span>
              {asignaturasCurso.map(asig => {
                const activa = asig.id === activeAsignaturaId;
                return (
                  <button
                    key={asig.id}
                    type="button"
                    onClick={() => onSelectAsignatura(asig.id)}
                    className={`text-xs px-2.5 py-1 rounded-lg font-medium border transition ${
                      activa
                        ? 'bg-sky-600/30 border-sky-500 text-sky-200 font-bold'
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {asig.nombre}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="mb-6 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300">
          Este estudiante no tiene ningún curso o año asignado actualmente.
        </div>
      )}
    </>
  );
};
