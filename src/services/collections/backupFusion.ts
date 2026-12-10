import type {
  Actividad,
  AnioLectivo,
  Asignatura,
  BackupData,
  Calificacion,
  CategoriaEvaluacion,
  Curso,
  Estudiante,
  EvaluacionProfundaDetalle,
} from '../../types';
import { escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';
import { obtenerCategorias, guardarCategorias } from './configStore';
import { obtenerAnios } from './schoolYearsStore';
import { obtenerCursos } from './coursesStore';
import { obtenerAsignaturas } from './subjectsStore';
import { obtenerEstudiantes } from './studentsStore';
import { obtenerActividades } from './activitiesStore';
import { obtenerCalificaciones } from './scoresStore';
import { obtenerTodasEvaluacionesProfundas } from './deepEvaluationsStore';
import { validarBackup, type ResultadoFusion } from './backupTipos';
import { fusionarEstructura } from './backupFusionEstructura';
import {
  fusionarEstudiantes,
  fusionarActividades,
  fusionarCalificaciones,
  fusionarEvaluacionesProfundas,
} from './backupFusionContenido';

interface ContextoFusion {
  anios: AnioLectivo[];
  cursos: Curso[];
  asignaturas: Asignatura[];
  categorias: CategoriaEvaluacion[];
  estudiantes: Estudiante[];
  actividades: Actividad[];
  calificaciones: Calificacion[];
  evaluaciones: EvaluacionProfundaDetalle[];
}

interface ConteoFusion {
  anios: number;
  cursos: number;
  estudiantes: number;
  actividades: number;
  calificaciones: number;
}

function crearContexto(): ContextoFusion {
  return {
    anios: obtenerAnios(),
    cursos: obtenerCursos(),
    asignaturas: obtenerAsignaturas(),
    categorias: obtenerCategorias(),
    estudiantes: obtenerEstudiantes(),
    actividades: obtenerActividades(),
    calificaciones: obtenerCalificaciones(),
    evaluaciones: obtenerTodasEvaluacionesProfundas(),
  };
}

function fusionarContenido(
  datos: BackupData,
  contexto: ContextoFusion,
  mapas: ReturnType<typeof fusionarEstructura>
): Pick<ConteoFusion, 'estudiantes' | 'actividades' | 'calificaciones'> {
  const { mapa: mapaEstudiantes, nuevos: estudiantes } = fusionarEstudiantes(
    datos,
    contexto.estudiantes,
    mapas.cursos,
    mapas.asignaturas
  );
  const { mapa: mapaActividades, nuevas: actividades } = fusionarActividades(
    datos,
    contexto.actividades,
    mapas.cursos,
    mapas.asignaturas,
    mapas.categorias
  );
  const calificaciones = fusionarCalificaciones(
    datos,
    contexto.calificaciones,
    mapaActividades,
    mapaEstudiantes
  );
  fusionarEvaluacionesProfundas(datos, contexto.evaluaciones, mapaActividades, mapaEstudiantes);
  return { estudiantes, actividades, calificaciones };
}

function persistirContexto(contexto: ContextoFusion): void {
  escribirColeccion(STORAGE_KEYS.ANIOS, contexto.anios);
  guardarCategorias(contexto.categorias);
  escribirColeccion(STORAGE_KEYS.CURSOS, contexto.cursos);
  escribirColeccion(STORAGE_KEYS.ASIGNATURAS, contexto.asignaturas);
  escribirColeccion(STORAGE_KEYS.ESTUDIANTES, contexto.estudiantes);
  escribirColeccion(STORAGE_KEYS.ACTIVIDADES, contexto.actividades);
  escribirColeccion(STORAGE_KEYS.CALIFICACIONES, contexto.calificaciones);
  escribirColeccion(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, contexto.evaluaciones);
}

function aplicarFusion(datos: BackupData, contexto: ContextoFusion): ConteoFusion {
  const estructura = fusionarEstructura(
    datos,
    contexto.anios,
    contexto.cursos,
    contexto.categorias,
    contexto.asignaturas
  );
  const contenido = fusionarContenido(datos, contexto, estructura);
  persistirContexto(contexto);
  return {
    anios: estructura.nuevosAnios,
    cursos: estructura.nuevosCursos,
    estudiantes: contenido.estudiantes,
    actividades: contenido.actividades,
    calificaciones: contenido.calificaciones,
  };
}

export function fusionarBackup(json: string): ResultadoFusion {
  try {
    const datos: unknown = JSON.parse(json);
    if (!validarBackup(datos)) {
      return { ok: false, mensaje: 'Formato de respaldo EvMIM / Evaluador inválido.' };
    }
    const contexto = crearContexto();
    const count = aplicarFusion(datos, contexto);
    return { ok: true, mensaje: 'Datos fusionados exitosamente con la base actual.', count };
  } catch (error) {
    const detalle = error instanceof Error ? error.message : 'Formato inválido';
    return { ok: false, mensaje: `Error de fusión: ${detalle}` };
  }
}
