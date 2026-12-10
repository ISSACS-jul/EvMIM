import type { Actividad, Asignatura, BackupData, Curso, Estudiante } from '../../types';
import { obtenerConfiguracion, obtenerCategorias } from './configStore';
import { obtenerAnios } from './schoolYearsStore';
import { obtenerCursos } from './coursesStore';
import { obtenerAsignaturas } from './subjectsStore';
import { obtenerEstudiantes } from './studentsStore';
import { obtenerActividades } from './activitiesStore';
import { obtenerCalificaciones } from './scoresStore';
import { obtenerTodasEvaluacionesProfundas } from './deepEvaluationsStore';
import { obtenerRecuperaciones } from './recoveriesStore';

interface OpcionesExportacion {
  cursoIds?: string[];
  asignaturaIds?: string[];
  incluirAdjuntos?: boolean;
}

interface FiltrosExportacion {
  conjuntoCursoIds: Set<string>;
  conjuntoAsignaturaIds: Set<string>;
}

interface CursosYAnios {
  cursos: Curso[];
  anios: BackupData['anios'];
  cursoIds: Set<string>;
}

function normalizarActividadParaBackup(actividad: Actividad): Actividad {
  const copia = { ...actividad };
  delete copia.archivoAdjuntoBase64;
  return copia;
}

export function exportarBackupCompleto(incluirAdjuntos: boolean = false): BackupData {
  const actividadesCrudas = obtenerActividades();
  const actividades = incluirAdjuntos
    ? actividadesCrudas
    : actividadesCrudas.map(normalizarActividadParaBackup);

  return {
    version: '0.1.0',
    fechaExportacion: new Date().toISOString(),
    sistema: 'Evaluador - Academic Management System',
    config: obtenerConfiguracion(),
    categorias: obtenerCategorias(),
    anios: obtenerAnios(),
    cursos: obtenerCursos(),
    asignaturas: obtenerAsignaturas(),
    estudiantes: obtenerEstudiantes(),
    actividades,
    calificaciones: obtenerCalificaciones(),
    evaluacionesProfundas: obtenerTodasEvaluacionesProfundas(),
    recuperaciones: obtenerRecuperaciones(),
  };
}

function filtrarAsignaturas(
  asignaturas: Asignatura[],
  filtros: FiltrosExportacion
): Asignatura[] {
  return asignaturas.filter((asignatura) => {
    const cursoId = asignatura.cursoId || '';
    if (filtros.conjuntoAsignaturaIds.has(asignatura.id)) return true;
    return filtros.conjuntoAsignaturaIds.size === 0 && filtros.conjuntoCursoIds.has(cursoId);
  });
}

function filtrarCursosYAnios(
  todosLosCursos: Curso[],
  todosLosAnios: BackupData['anios'],
  asignaturasFiltradas: Asignatura[],
  conjuntoCursoIds: Set<string>
): CursosYAnios {
  const cursoIds = new Set<string>(conjuntoCursoIds);
  for (const asignatura of asignaturasFiltradas) {
    if (asignatura.cursoId) cursoIds.add(asignatura.cursoId);
  }
  const cursos = todosLosCursos.filter((curso) => cursoIds.has(curso.id));
  const anioIds = new Set(cursos.map((curso) => curso.anioId || '').filter(Boolean));
  const anios = todosLosAnios.filter((anio) => anioIds.has(anio.id));
  return { cursos, anios, cursoIds };
}

function perteneceActividad(
  actividad: Actividad,
  filtros: FiltrosExportacion,
  cursoIds: Set<string>,
  asignaturaIds: Set<string>
): boolean {
  const cursoId = actividad.cursoId || '';
  const asignaturaId = actividad.asignaturaId;
  const coincideAsignatura = Boolean(asignaturaId) && asignaturaIds.has(asignaturaId!);
  if (filtros.conjuntoAsignaturaIds.size > 0) {
    return coincideAsignatura || asignaturaIds.has(cursoId);
  }
  return cursoIds.has(cursoId) || coincideAsignatura;
}

function filtrarEstudiantes(
  estudiantes: Estudiante[],
  filtros: FiltrosExportacion,
  cursoIds: Set<string>,
  asignaturaIds: Set<string>
): Estudiante[] {
  return estudiantes.filter((estudiante) => {
    const enCurso = (estudiante.cursoIds || []).some((cursoId) => cursoIds.has(cursoId));
    if (!enCurso) return false;
    const propias = estudiante.asignaturaIds || [];
    if (filtros.conjuntoAsignaturaIds.size > 0 && propias.length > 0) {
      return propias.some((asignaturaId) => asignaturaIds.has(asignaturaId));
    }
    return true;
  });
}

interface SeleccionExportacion extends CursosYAnios {
  asignaturas: Asignatura[];
  asignaturaIds: Set<string>;
  actividades: Actividad[];
  actividadIds: Set<string>;
  estudiantes: Estudiante[];
}

function construirSeleccion(
  opciones: OpcionesExportacion,
  filtros: FiltrosExportacion
): SeleccionExportacion {
  const asignaturas = filtrarAsignaturas(obtenerAsignaturas(), filtros);
  const { cursos, anios, cursoIds } = filtrarCursosYAnios(
    obtenerCursos(),
    obtenerAnios(),
    asignaturas,
    filtros.conjuntoCursoIds
  );
  const asignaturaIds = new Set(asignaturas.map((asignatura) => asignatura.id));
  const actividadesCrudas = obtenerActividades().filter((actividad) =>
    perteneceActividad(actividad, filtros, cursoIds, asignaturaIds)
  );
  const actividades = opciones.incluirAdjuntos
    ? actividadesCrudas
    : actividadesCrudas.map(normalizarActividadParaBackup);
  const estudiantes = filtrarEstudiantes(obtenerEstudiantes(), filtros, cursoIds, asignaturaIds);
  return {
    cursos,
    anios,
    cursoIds,
    asignaturas,
    asignaturaIds,
    actividades,
    actividadIds: new Set(actividades.map((actividad) => actividad.id)),
    estudiantes,
  };
}

export function exportarBackupEspecifico(opciones: OpcionesExportacion): BackupData {
  const filtros: FiltrosExportacion = {
    conjuntoCursoIds: new Set(opciones.cursoIds || []),
    conjuntoAsignaturaIds: new Set(opciones.asignaturaIds || []),
  };
  const seleccion = construirSeleccion(opciones, filtros);
  return {
    version: '0.1.0',
    fechaExportacion: new Date().toISOString(),
    sistema: 'EvMIM - Specific Export',
    config: obtenerConfiguracion(),
    categorias: obtenerCategorias(),
    anios: seleccion.anios,
    cursos: seleccion.cursos,
    asignaturas: seleccion.asignaturas,
    estudiantes: seleccion.estudiantes,
    actividades: seleccion.actividades,
    calificaciones: obtenerCalificaciones().filter((c) =>
      seleccion.actividadIds.has(c.actividadId)
    ),
    evaluacionesProfundas: obtenerTodasEvaluacionesProfundas().filter((e) =>
      seleccion.actividadIds.has(e.actividadId)
    ),
  };
}
