import React from 'react';
import { Plus, Users, Edit3, Check } from 'lucide-react';
import { Curso, Asignatura, Estudiante } from '../../types';
import { DatabaseService } from '../../services/db';

interface CursoTabEstudiantesProps {
  curso: Curso;
  estudiantes: Estudiante[];
  asignaturas: Asignatura[];
  currentTargetId: string;
  onAbrirGestor: () => void;
  onVerFicha: (estudianteId: string) => void;
  onEditarEstudiante: (est: Estudiante) => void;
  onRefresh: () => void;
}

export const CursoTabEstudiantes: React.FC<CursoTabEstudiantesProps> = ({
  curso,
  estudiantes,
  asignaturas,
  currentTargetId,
  onAbrirGestor,
  onVerFicha,
  onEditarEstudiante,
  onRefresh,
}) => {
  const handleToggleEstudianteAsignatura = (estudianteId: string, asigId: string) => {
    const est = estudiantes.find(e => e.id === estudianteId);
    if (!est) return;
    const asigIds = est.asignaturaIds || [];
    if (asigIds.includes(asigId)) {
      DatabaseService.desvincularAsignatura(estudianteId, asigId);
    } else {
      DatabaseService.vincularAsignatura(estudianteId, asigId);
    }
    onRefresh();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-300">
            {estudiantes.length} estudiantes en {curso.nombre}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Marca o desmarca las casillas para vincular o desvincular a cada estudiante de las asignaturas.
          </p>
        </div>
        <button
          onClick={onAbrirGestor}
          className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
        >
          <Plus className="w-4 h-4" /> Gestionar Estudiantes
        </button>
      </div>

      {estudiantes.length === 0 ? (
        <div className="text-center py-16 text-slate-600">
          <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium text-slate-500">Sin estudiantes en este curso</p>
          <p className="text-sm mt-1 text-slate-600">Agrega estudiantes con el botón de arriba</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {estudiantes.map(est => {
            const resumen = DatabaseService.obtenerResumenEstudiante(est.id, currentTargetId);
            const prom = resumen?.promedioPeriodoActual || 0;
            const estado =
              (resumen?.estadoAprobacion as 'aprobado' | 'en_riesgo' | 'reprobado') || 'en_riesgo';
            const statusBg: Record<'aprobado' | 'en_riesgo' | 'reprobado', string> = {
              aprobado: 'border-emerald-700/50 bg-emerald-500/10',
              en_riesgo: 'border-amber-700/50 bg-amber-500/10',
              reprobado: 'border-rose-700/50 bg-rose-500/10',
            };
            const promColor = {
              aprobado: 'text-emerald-400',
              en_riesgo: 'text-amber-400',
              reprobado: 'text-rose-400',
            };

            return (
              <div
                key={est.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between transition ${statusBg[estado]}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow cursor-pointer"
                    onClick={() => onVerFicha(est.id)}
                    title="Ver ficha académica detallada"
                  >
                    {est.nombre[0]}
                    {est.apellido[0]}
                  </div>
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => onVerFicha(est.id)}
                    title="Ver ficha académica detallada"
                  >
                    <div className="font-semibold text-slate-200 truncate hover:text-sky-300">
                      {est.apellido}, {est.nombre}
                    </div>
                    <div className="text-xs text-slate-500">{est.codigo}</div>
                  </div>
                  <div
                    className={`text-base font-black ${promColor[estado]} cursor-pointer`}
                    onClick={() => onVerFicha(est.id)}
                    title="Ver ficha académica detallada"
                  >
                    {prom > 0 ? prom.toFixed(1) : '—'}
                  </div>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      onEditarEstudiante(est);
                    }}
                    className="p-1.5 text-slate-400 hover:text-sky-300 hover:bg-slate-700/60 rounded-lg transition"
                    title="Modificar datos de este estudiante"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>

                {asignaturas.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-700/60">
                    <div className="text-[11px] font-semibold text-slate-400 mb-1.5 flex items-center justify-between">
                      <span>Asignaturas inscritas:</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {asignaturas.map(asig => {
                        const estaInscrito =
                          !est.asignaturaIds ||
                          est.asignaturaIds.length === 0 ||
                          est.asignaturaIds.includes(asig.id);

                        return (
                          <button
                            key={asig.id}
                            type="button"
                            onClick={() => handleToggleEstudianteAsignatura(est.id, asig.id)}
                            className={`text-[11px] px-2 py-0.5 rounded-md border font-medium flex items-center gap-1 transition ${
                              estaInscrito
                                ? 'bg-sky-500/20 border-sky-500/50 text-sky-200'
                                : 'bg-slate-800/80 border-slate-700 text-slate-500 hover:border-slate-500'
                            }`}
                            title={
                              estaInscrito
                                ? `Inscrito en ${asig.nombre} (clic para quitar)`
                                : `No inscrito en ${asig.nombre} (clic para vincular)`
                            }
                          >
                            {estaInscrito && <Check className="w-2.5 h-2.5 text-sky-400" />}
                            {asig.nombre}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
