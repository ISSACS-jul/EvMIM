import React, { useState, useEffect } from 'react';
import { DatabaseService } from '../services/db';
import { ResumenEstudiante } from '../types';
import { EditarEstudianteModal } from './EditarEstudianteModal';
import { ExpedienteEstudianteModal } from './ExpedienteEstudianteModal';
import { FichaCabecera } from './ficha/FichaCabecera';
import { FichaKPIs } from './ficha/FichaKPIs';
import { FichaRecuperaciones } from './ficha/FichaRecuperaciones';
import { FichaGraficosHistorial, ItemHistorialCalificacion } from './ficha/FichaGraficosHistorial';

interface FichaEstudianteProps {
  estudianteId: string | null;
  cursoId?: string;
  asignaturaId?: string;
  periodo?: number;
  onClose: () => void;
  onUpdated?: () => void;
}

export const FichaEstudiante: React.FC<FichaEstudianteProps> = ({
  estudianteId,
  cursoId,
  asignaturaId,
  periodo,
  onClose,
  onUpdated,
}) => {
  const [editingModalOpen, setEditingModalOpen] = useState(false);
  const [expedienteModalOpen, setExpedienteModalOpen] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const [selectedCursoId, setSelectedCursoId] = useState<string>('');
  const [selectedAsignaturaId, setSelectedAsignaturaId] = useState<string>(asignaturaId || '');

  useEffect(() => {
    if (asignaturaId) {
      setSelectedAsignaturaId(asignaturaId);
    }
  }, [asignaturaId]);

  useEffect(() => {
    if (cursoId) {
      setSelectedCursoId(cursoId);
    } else if (estudianteId) {
      const est = DatabaseService.obtenerEstudiantes().find(e => e.id === estudianteId);
      const cIds = est?.cursoIds || [];
      if (cIds.length > 0) {
        setSelectedCursoId(prev => (prev && cIds.includes(prev) ? prev : cIds[0]));
      }
    }
  }, [cursoId, estudianteId, refreshCount]);

  if (!estudianteId) return null;

  const estudiantes = DatabaseService.obtenerEstudiantes();
  const estudiante = estudiantes.find(e => e.id === estudianteId);
  if (!estudiante) return null;

  const estudianteCursoIds = estudiante.cursoIds || [];
  const activeCursoId = selectedCursoId || cursoId || estudianteCursoIds[0] || '';
  const cursos = DatabaseService.obtenerCursos();
  const asignaturasCurso = DatabaseService.obtenerAsignaturas(activeCursoId).filter(
    a =>
      !estudiante.asignaturaIds ||
      estudiante.asignaturaIds.length === 0 ||
      estudiante.asignaturaIds.includes(a.id)
  );
  const activeAsignaturaId =
    selectedAsignaturaId && asignaturasCurso.some(a => a.id === selectedAsignaturaId)
      ? selectedAsignaturaId
      : asignaturasCurso[0]?.id || '';
  const activeAsignaturaObj = asignaturasCurso.find(a => a.id === activeAsignaturaId);
  const targetEvaluacionId = activeAsignaturaId || activeCursoId;

  const config = DatabaseService.obtenerConfiguracion();
  const categorias = DatabaseService.obtenerCategorias();
  const resumen = DatabaseService.obtenerResumenEstudiante(
    estudianteId,
    targetEvaluacionId,
    periodo
  );

  const fallbackResumen: ResumenEstudiante = {
    estudiante,
    cursoId: activeCursoId,
    cursoNombre: cursos.find(c => c.id === activeCursoId)?.nombre || '',
    promedioPeriodoActual: 0,
    promediosPorPeriodo: {},
    promediosPorCategoria: {},
    cantidadCalificaciones: 0,
    estadoAprobacion: 'en_riesgo',
  };

  const datosResumen = resumen || fallbackResumen;

  const actividades = DatabaseService.obtenerActividades(targetEvaluacionId);
  const calificaciones = DatabaseService.obtenerCalificaciones().filter(
    c => c.estudianteId === estudianteId && actividades.some(a => a.id === c.actividadId)
  );

  const historial = calificaciones
    .map(cal => {
      const act = actividades.find(a => a.id === cal.actividadId);
      const cat = categorias.find(c => c.id === act?.categoriaId);
      return act ? ({ ...cal, actividad: act, categoria: cat } as ItemHistorialCalificacion) : null;
    })
    .filter((item): item is ItemHistorialCalificacion => item !== null)
    .sort((a, b) =>
      (a.actividad?.fechaCalificacion || '').localeCompare(b.actividad?.fechaCalificacion || '')
    );

  const handleUpdated = () => {
    setRefreshCount(c => c + 1);
    onUpdated?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full p-6 my-4">
        <FichaCabecera
          estudiante={estudiante}
          estadoAprobacion={datosResumen.estadoAprobacion}
          cursos={cursos}
          activeCursoId={activeCursoId}
          onSelectCurso={setSelectedCursoId}
          asignaturasCurso={asignaturasCurso}
          activeAsignaturaId={activeAsignaturaId}
          onSelectAsignatura={setSelectedAsignaturaId}
          onOpenEditar={() => setEditingModalOpen(true)}
          onOpenExpediente={() => setExpedienteModalOpen(true)}
          onClose={onClose}
        />

        <FichaKPIs
          datosResumen={datosResumen}
          totalActividades={historial.length}
          config={config}
        />

        <FichaRecuperaciones
          estudianteId={estudianteId}
          targetEvaluacionId={targetEvaluacionId}
          activeAsignaturaObj={activeAsignaturaObj}
          periodoInicial={periodo}
          config={config}
          refreshTrigger={refreshCount}
          onSaved={handleUpdated}
        />

        <FichaGraficosHistorial
          datosResumen={datosResumen}
          categorias={categorias}
          historial={historial}
          config={config}
        />
      </div>

      {editingModalOpen && (
        <EditarEstudianteModal
          isOpen={editingModalOpen}
          estudiante={estudiante}
          onClose={() => setEditingModalOpen(false)}
          onSaved={() => {
            setEditingModalOpen(false);
            handleUpdated();
          }}
        />
      )}

      {expedienteModalOpen && (
        <ExpedienteEstudianteModal
          isOpen={expedienteModalOpen}
          estudianteId={estudiante.id}
          onClose={() => setExpedienteModalOpen(false)}
        />
      )}
    </div>
  );
};
