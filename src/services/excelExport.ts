import ExcelJS from 'exceljs';
import type { Asignatura, Curso, Estudiante, Actividad, Calificacion, CategoriaEvaluacion, ConfiguracionSistema } from '../types';
import { obtenerEstudiantes } from './collections/studentsStore';
import { obtenerActividades } from './collections/activitiesStore';
import { obtenerCalificaciones } from './collections/scoresStore';
import { obtenerConfiguracion, obtenerCategorias } from './collections/configStore';
import { guardarArchivoConDialogo } from './fileSaver';
import {
  construirEncabezadoPlanilla,
  construirColumnasCategorias,
  construirColumnaFinal,
  type InfoCategoria,
} from './cuadrosPlanilla';
import { llenarFilasEstudiantes, construirCuadroLateral } from './filasPlanilla';
import { aplicarAnchosColumna } from './anchosPlanilla';

interface DatosPlanilla {
  estudiantes: Estudiante[];
  actividades: Actividad[];
  calificaciones: Calificacion[];
  categorias: CategoriaEvaluacion[];
  esUltimoPeriodo: boolean;
  config: ConfiguracionSistema;
}

interface ColumnasPlanilla {
  total: number;
  final: number;
  meta: number;
  lateral1: number;
  lateral2: number;
  infoCategorias: InfoCategoria[];
}

function filtrarEstudiantes(
  asignatura: Asignatura | null | undefined,
  todosEstudiantes: Estudiante[]
): Estudiante[] {
  if (!asignatura) return todosEstudiantes;
  return todosEstudiantes.filter(
    (estudiante) =>
      !estudiante.asignaturaIds ||
      estudiante.asignaturaIds.length === 0 ||
      estudiante.asignaturaIds.includes(asignatura.id)
  );
}

function construirNombreHoja(
  asignatura: Asignatura | null | undefined,
  curso: Curso,
  periodo: number
): string {
  const base = `${asignatura?.nombre || curso.nombre} P${periodo}`.replace(/[:\\/?*[\]]/g, '');
  return base.slice(0, 31) || `Periodo ${periodo}`;
}

function construirSufijoFiltro(filtroReporte: 'todos' | 'pierden' | 'basico'): string {
  if (filtroReporte === 'pierden') return '_Pierden';
  if (filtroReporte === 'basico') return '_Basico';
  return '';
}

function construirNombreArchivo(
  curso: Curso,
  asignatura: Asignatura | null | undefined,
  periodo: number,
  filtroReporte: 'todos' | 'pierden' | 'basico'
): string {
  const cursoSeguro = curso.nombre.replace(/[^a-zA-Z0-9_-]/g, '_');
  const asignaturaSegura = (asignatura?.nombre || 'General').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `Planilla_${cursoSeguro}_${asignaturaSegura}_P${periodo}${construirSufijoFiltro(filtroReporte)}.xlsx`;
}

function obtenerDatosPlanilla(
  curso: Curso,
  periodo: number,
  asignatura: Asignatura | null | undefined
): DatosPlanilla {
  const config = obtenerConfiguracion();
  const objetivoId = asignatura?.id || curso.id;
  const actividades = obtenerActividades(objetivoId, periodo);
  const categorias = obtenerCategorias().filter((categoria) =>
    actividades.some((actividad) => actividad.categoriaId === categoria.id)
  );
  return {
    estudiantes: filtrarEstudiantes(asignatura, obtenerEstudiantes()),
    actividades,
    calificaciones: obtenerCalificaciones(),
    categorias,
    esUltimoPeriodo: periodo >= config.cantidadPeriodos,
    config,
  };
}

function construirColumnas(
  hoja: ExcelJS.Worksheet,
  actividades: Actividad[],
  categorias: CategoriaEvaluacion[],
  esUltimoPeriodo: boolean
): ColumnasPlanilla {
  const cursor = construirEncabezadoPlanilla(hoja);
  const { infoCategorias, columnaFinal: ultimaColumnaCategoria } = construirColumnasCategorias(
    hoja,
    actividades,
    categorias,
    cursor
  );
  const referenciaMeta = [0];
  const columnaFinal = construirColumnaFinal(hoja, ultimaColumnaCategoria, esUltimoPeriodo, referenciaMeta);
  return {
    total: columnaFinal,
    final: columnaFinal,
    meta: referenciaMeta[0],
    lateral1: columnaFinal + 3,
    lateral2: columnaFinal + 4,
    infoCategorias,
  };
}

function escribirContenidoEstudiantes(
  hoja: ExcelJS.Worksheet,
  datos: DatosPlanilla,
  columnas: ColumnasPlanilla
): void {
  llenarFilasEstudiantes(
    hoja,
    datos.estudiantes,
    columnas.infoCategorias,
    datos.calificaciones,
    columnas.final,
    columnas.meta,
    datos.esUltimoPeriodo,
    datos.config
  );
  construirCuadroLateral(
    hoja,
    columnas.infoCategorias,
    columnas.lateral1,
    columnas.lateral2
  );
}

function rellenarPlanilla(
  hoja: ExcelJS.Worksheet,
  datos: DatosPlanilla
): void {
  const columnas = construirColumnas(
    hoja,
    datos.actividades,
    datos.categorias,
    datos.esUltimoPeriodo
  );
  escribirContenidoEstudiantes(hoja, datos, columnas);
  aplicarAnchosColumna(
    hoja,
    columnas.total,
    columnas.final,
    columnas.meta,
    columnas.lateral1,
    columnas.lateral2
  );
}

/**
 * Exporta la planilla de calificaciones a un archivo Excel.
 */
export async function exportarPlanillaExcel(
  curso: Curso,
  periodo: number,
  asignatura?: Asignatura | null,
  filtroReporte: 'todos' | 'pierden' | 'basico' = 'todos'
): Promise<void> {
  const libro = new ExcelJS.Workbook();
  libro.creator = 'EvMIM';
  const hoja = libro.addWorksheet(construirNombreHoja(asignatura, curso, periodo));
  rellenarPlanilla(hoja, obtenerDatosPlanilla(curso, periodo, asignatura));

  const buffer = await libro.xlsx.writeBuffer();
  await guardarArchivoConDialogo(
    new Uint8Array(buffer),
    construirNombreArchivo(curso, asignatura, periodo, filtroReporte),
    'xlsx',
    'Libro de Excel'
  );
}
