import type {
  AnioLectivo,
  Asignatura,
  BackupData,
  CategoriaEvaluacion,
  Curso,
} from '../../types';
import type { MapasFusion } from './backupFusionHelpers';

export function fusionarAnios(
  datos: BackupData,
  aniosActuales: AnioLectivo[]
): { mapa: Map<string, string>; nuevos: number } {
  const mapa = new Map<string, string>();
  let nuevos = 0;
  for (const anio of datos.anios || []) {
    const existente = aniosActuales.find(
      (actual) =>
        actual.id === anio.id ||
        actual.nombre.trim().toLowerCase() === anio.nombre.trim().toLowerCase()
    );
    mapa.set(anio.id, existente ? existente.id : anio.id);
    if (!existente) {
      aniosActuales.push(anio);
      nuevos++;
    }
  }
  return { mapa, nuevos };
}

export function fusionarCategorias(
  datos: BackupData,
  categoriasActuales: CategoriaEvaluacion[]
): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const categoria of datos.categorias || []) {
    const existente = categoriasActuales.find(
      (actual) =>
        actual.id === categoria.id ||
        actual.nombre.trim().toLowerCase() === categoria.nombre.trim().toLowerCase()
    );
    mapa.set(categoria.id, existente ? existente.id : categoria.id);
    if (!existente) categoriasActuales.push(categoria);
  }
  return mapa;
}

export function fusionarCursos(
  datos: BackupData,
  cursosActuales: Curso[],
  mapaAnios: Map<string, string>
): { mapa: Map<string, string>; nuevos: number } {
  const mapa = new Map<string, string>();
  let nuevos = 0;
  for (const curso of datos.cursos) {
    const anioMapeado = mapaAnios.get(curso.anioId || '') || curso.anioId || '';
    const existente = cursosActuales.find(
      (actual) =>
        actual.id === curso.id ||
        ((actual.anioId || '') === anioMapeado &&
          actual.nombre.trim().toLowerCase() === curso.nombre.trim().toLowerCase())
    );
    mapa.set(curso.id, existente ? existente.id : curso.id);
    if (!existente) {
      cursosActuales.push({ ...curso, anioId: anioMapeado });
      nuevos++;
    }
  }
  return { mapa, nuevos };
}

export function fusionarAsignaturas(
  datos: BackupData,
  asignaturasActuales: Asignatura[],
  mapaCursos: Map<string, string>
): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const asignatura of datos.asignaturas || []) {
    const cursoMapeado = mapaCursos.get(asignatura.cursoId || '') || asignatura.cursoId || '';
    const existente = asignaturasActuales.find(
      (actual) =>
        actual.id === asignatura.id ||
        ((actual.cursoId || '') === cursoMapeado &&
          actual.nombre.trim().toLowerCase() === asignatura.nombre.trim().toLowerCase())
    );
    mapa.set(asignatura.id, existente ? existente.id : asignatura.id);
    if (!existente) {
      asignaturasActuales.push({ ...asignatura, cursoId: cursoMapeado });
    }
  }
  return mapa;
}

export interface ResultadoEstructura extends MapasFusion {
  nuevosAnios: number;
  nuevosCursos: number;
}

export function fusionarEstructura(
  datos: BackupData,
  aniosActuales: AnioLectivo[],
  cursosActuales: Curso[],
  categoriasActuales: CategoriaEvaluacion[],
  asignaturasActuales: Asignatura[]
): ResultadoEstructura {
  const { mapa: anios, nuevos: nuevosAnios } = fusionarAnios(datos, aniosActuales);
  const categorias = fusionarCategorias(datos, categoriasActuales);
  const { mapa: cursos, nuevos: nuevosCursos } = fusionarCursos(datos, cursosActuales, anios);
  const asignaturas = fusionarAsignaturas(datos, asignaturasActuales, cursos);
  return { anios, categorias, cursos, asignaturas, nuevosAnios, nuevosCursos };
}
