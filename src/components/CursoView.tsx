import React, { useState } from 'react';
import { Plus, BookOpen, FileSpreadsheet } from 'lucide-react';
import { Curso, Actividad, Estudiante } from '../types';
import { DatabaseService } from '../services/db';
import { exportarPlanillaExcel } from '../services/excelExport';
import { Planilla } from './Planilla';
import { IngresarNotasModal } from './IngresarNotasModal';
import { NuevaActividadModal } from './NuevaActividadModal';
import { EditarCursoModal } from './EditarCursoModal';
import { FichaEstudiante } from './FichaEstudiante';
import { EstudiantesManager } from './EstudiantesManager';
import { EditarEstudianteModal } from './EditarEstudianteModal';
import { EvaluadorProfundoModal } from './EvaluadorProfundoModal';
import { CursoCabecera, TabCurso } from './curso/CursoCabecera';
import { CursoTabActividades } from './curso/CursoTabActividades';
import { CursoTabEstudiantes } from './curso/CursoTabEstudiantes';
import { CursoTabAnalitica } from './curso/CursoTabAnalitica';

interface CursoViewProps {
  curso: Curso;
  onCursoUpdated: (curso: Curso) => void;
  onCursoDeleted?: () => void;
}

export const CursoView: React.FC<CursoViewProps> = ({
  curso,
  onCursoUpdated,
  onCursoDeleted,
}) => {
  const [tab, setTab] = useState<TabCurso>('planilla');
  const [actividadModal, setActividadModal] = useState<Actividad | null>(null);
  const [actividadParaEditar, setActividadParaEditar] = useState<Actividad | null>(null);
  const [nuevaActividadAbierta, setNuevaActividadAbierta] = useState(false);
  const [fichaEstudianteId, setFichaEstudianteId] = useState<string | null>(null);
  const [gestorEstudiantesAbierto, setGestorEstudiantesAbierto] = useState(false);
  const [editarCursoAbierto, setEditarCursoAbierto] = useState(false);
  const [estudianteParaEditar, setEstudianteParaEditar] = useState<Estudiante | null>(null);
  const [evaluadorProfundoAbierto, setEvaluadorProfundoAbierto] = useState(false);
  const [actividadParaEvaluadorProfundo, setActividadParaEvaluadorProfundo] = useState<Actividad | null>(null);
  const [periodo, setPeriodo] = useState<number>(curso.periodoActual || 1);
  const [filtroReporte, setFiltroReporte] = useState<'todos' | 'pierden' | 'basico'>('todos');
  const [creandoAsignatura, setCreandoAsignatura] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const asignaturas = DatabaseService.obtenerAsignaturas(curso.id);
  const [asignaturaSeleccionadaId, setAsignaturaSeleccionadaId] = useState<string | null>(
    asignaturas[0]?.id || null
  );

  const activeAsignatura =
    asignaturas.find(a => a.id === asignaturaSeleccionadaId) || asignaturas[0] || null;
  const currentTargetId = activeAsignatura?.id || curso.id;

  const config = DatabaseService.obtenerConfiguracion();
  const categorias = DatabaseService.obtenerCategorias();
  const estudiantes = DatabaseService.obtenerEstudiantes(curso.id);
  const actividades = DatabaseService.obtenerActividades(currentTargetId, periodo);

  const handleRefresh = () => setRefresh(r => r + 1);

  const handlePeriodoChange = (nuevoPeriodo: number) => {
    setPeriodo(nuevoPeriodo);
    const cursoActualizado = { ...curso, periodoActual: nuevoPeriodo };
    DatabaseService.actualizarCurso(cursoActualizado);
    onCursoUpdated(cursoActualizado);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900">
      <CursoCabecera
        curso={curso}
        asignaturas={asignaturas}
        activeAsignatura={activeAsignatura}
        onSeleccionarAsignatura={setAsignaturaSeleccionadaId}
        periodo={periodo}
        cantidadPeriodos={config.cantidadPeriodos}
        onCambiarPeriodo={handlePeriodoChange}
        totalEstudiantes={estudiantes.length}
        totalActividades={actividades.length}
        tab={tab}
        onCambiarTab={setTab}
        onEditarCurso={() => setEditarCursoAbierto(true)}
        onCursoDeleted={onCursoDeleted}
        onRefresh={handleRefresh}
        creandoAsignatura={creandoAsignatura}
        setCreandoAsignatura={setCreandoAsignatura}
      />

      <div className="flex-1 overflow-y-auto p-5">
        {tab === 'planilla' && (
          <div>
            {!activeAsignatura ? (
              <div className="text-center py-20 bg-slate-800/40 border border-slate-800 rounded-2xl text-slate-500">
                <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-25 text-sky-400" />
                <p className="font-semibold text-slate-300">No hay asignaturas en este curso</p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Crea primero una asignatura en la barra superior para poder registrar actividades y calificaciones.
                </p>
                <button
                  onClick={() => setCreandoAsignatura(true)}
                  className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition shadow"
                >
                  <Plus className="w-4 h-4" /> Nueva Asignatura
                </button>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                  <h3 className="text-sm font-semibold text-slate-400">
                    Planilla — {activeAsignatura.nombre} (Periodo {periodo}) &nbsp;
                    <span className="text-slate-600">
                      · Clic en celda para calificar · Enter/Tab para avanzar
                    </span>
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        exportarPlanillaExcel(curso, periodo, activeAsignatura, filtroReporte)
                      }
                      className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-sm font-medium transition shadow"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      {filtroReporte === 'todos'
                        ? 'Exportar Excel'
                        : filtroReporte === 'pierden'
                        ? 'Exportar Excel (Pierden)'
                        : 'Exportar Excel (Básico)'}
                    </button>
                    <button
                      onClick={() => {
                        setActividadParaEditar(null);
                        setNuevaActividadAbierta(true);
                      }}
                      className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
                    >
                      <Plus className="w-4 h-4" /> Nueva Actividad
                    </button>
                  </div>
                </div>
                <Planilla
                  key={`${curso.id}-${currentTargetId}-${periodo}`}
                  curso={curso}
                  periodo={periodo}
                  asignaturaId={activeAsignatura.id}
                  refreshTrigger={refresh}
                  filtroReporte={filtroReporte}
                  onFiltroReporteChange={setFiltroReporte}
                  onRefresh={handleRefresh}
                />
              </>
            )}
          </div>
        )}

        {tab === 'actividades' && (
          <CursoTabActividades
            activeAsignatura={activeAsignatura}
            periodo={periodo}
            actividades={actividades}
            categorias={categorias}
            totalEstudiantes={estudiantes.length}
            notaAprobatoria={config.notaAprobatoria}
            onCrearAsignatura={() => setCreandoAsignatura(true)}
            onNuevaActividad={() => {
              setActividadParaEditar(null);
              setNuevaActividadAbierta(true);
            }}
            onEditarActividad={act => {
              setActividadParaEditar(act);
              setNuevaActividadAbierta(true);
            }}
            onCalificarActividad={setActividadModal}
            onAbrirEvaluadorProfundo={act => {
              setActividadParaEvaluadorProfundo(act);
              setEvaluadorProfundoAbierto(true);
            }}
            onRefresh={handleRefresh}
          />
        )}

        {tab === 'estudiantes' && (
          <CursoTabEstudiantes
            curso={curso}
            estudiantes={estudiantes}
            asignaturas={asignaturas}
            currentTargetId={currentTargetId}
            onAbrirGestor={() => setGestorEstudiantesAbierto(true)}
            onVerFicha={setFichaEstudianteId}
            onEditarEstudiante={setEstudianteParaEditar}
            onRefresh={handleRefresh}
          />
        )}

        {tab === 'analitica' && (
          <CursoTabAnalitica
            curso={curso}
            activeAsignatura={activeAsignatura}
            periodo={periodo}
            config={config}
            categorias={categorias}
            estudiantes={estudiantes}
            actividades={actividades}
          />
        )}
      </div>

      {/* Modales */}
      {actividadModal && (
        <IngresarNotasModal
          isOpen={true}
          onClose={() => {
            setActividadModal(null);
            handleRefresh();
          }}
          actividad={actividadModal}
          cursoId={curso.id}
          asignaturaId={activeAsignatura?.id}
        />
      )}

      {nuevaActividadAbierta && (
        <NuevaActividadModal
          isOpen={nuevaActividadAbierta}
          onClose={() => {
            setNuevaActividadAbierta(false);
            setActividadParaEditar(null);
          }}
          onSaved={() => {
            setNuevaActividadAbierta(false);
            setActividadParaEditar(null);
            handleRefresh();
          }}
          onDeleted={() => {
            setNuevaActividadAbierta(false);
            setActividadParaEditar(null);
            handleRefresh();
          }}
          curso={{ ...curso, id: currentTargetId, periodoActual: periodo }}
          actividadParaEditar={actividadParaEditar}
        />
      )}

      {editarCursoAbierto && (
        <EditarCursoModal
          isOpen={editarCursoAbierto}
          onClose={() => setEditarCursoAbierto(false)}
          curso={curso}
          onSaved={c => {
            onCursoUpdated(c);
            handleRefresh();
          }}
        />
      )}

      {estudianteParaEditar && (
        <EditarEstudianteModal
          isOpen={estudianteParaEditar !== null}
          estudiante={estudianteParaEditar}
          onClose={() => setEstudianteParaEditar(null)}
          onSaved={() => {
            setEstudianteParaEditar(null);
            handleRefresh();
          }}
        />
      )}

      {fichaEstudianteId && (
        <FichaEstudiante
          estudianteId={fichaEstudianteId}
          cursoId={curso.id}
          asignaturaId={activeAsignatura?.id}
          periodo={periodo}
          onClose={() => setFichaEstudianteId(null)}
          onUpdated={handleRefresh}
        />
      )}

      {gestorEstudiantesAbierto && (
        <EstudiantesManager
          isOpen={gestorEstudiantesAbierto}
          onClose={() => setGestorEstudiantesAbierto(false)}
          cursoFiltro={curso}
          onChanged={handleRefresh}
        />
      )}

      {evaluadorProfundoAbierto && (
        <EvaluadorProfundoModal
          isOpen={evaluadorProfundoAbierto}
          onClose={() => {
            setEvaluadorProfundoAbierto(false);
            setActividadParaEvaluadorProfundo(null);
          }}
          actividadInicial={actividadParaEvaluadorProfundo}
          cursoInicial={curso}
          onSaved={handleRefresh}
        />
      )}
    </div>
  );
};
