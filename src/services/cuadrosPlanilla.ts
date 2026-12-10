import type ExcelJS from 'exceljs';
import type { Actividad, CategoriaEvaluacion, Estudiante } from '../types';
import { bordeFino, bordeMedioInferior, fontBase, fontBold, PALETA_CATEGORIAS } from './estilosExcel';

export interface PaletaCategoria {
  header: string;
  body: string;
}

export interface InfoCategoria {
  categoriaId: string;
  categoriaNombre: string;
  peso: number;
  colInicioActividades: number;
  colFinActividades: number;
  colDefecto: number;
  actividades: Actividad[];
  paleta: PaletaCategoria;
}

export function crearRelleno(argb: string): ExcelJS.Fill {
  return { type: 'pattern', pattern: 'solid', fgColor: { argb } };
}

/** Ordena estudiantes por apellido y luego por nombre. */
export function ordenarPorApellido(lista: Estudiante[]): Estudiante[] {
  return [...lista].sort((a, b) => {
    const comparacion = (a.apellido || '').localeCompare(b.apellido || '', 'es', {
      sensitivity: 'base',
    });
    if (comparacion !== 0) return comparacion;
    return (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' });
  });
}

function escribirTituloEstudiante(hoja: ExcelJS.Worksheet): void {
  hoja.mergeCells(1, 1, 1, 3);
  const celda = hoja.getCell(1, 1);
  celda.value = 'Estudiante';
  celda.fill = crearRelleno('FFFCE59B');
  celda.font = fontBold;
  celda.alignment = { horizontal: 'center', vertical: 'middle' };
  for (let columna = 1; columna <= 3; columna++) hoja.getCell(1, columna).border = bordeFino;
}

function escribirSubcabecerasEstudiante(hoja: ExcelJS.Worksheet): void {
  const subcabeceras = ['#', 'Apellido', 'Nombre'];
  subcabeceras.forEach((texto, indice) => {
    const celda = hoja.getCell(2, indice + 1);
    celda.value = texto;
    celda.fill = crearRelleno('FFFFF2CC');
    celda.font = fontBold;
    celda.alignment = { horizontal: indice === 0 ? 'center' : 'left', vertical: 'middle' };
    celda.border = bordeMedioInferior;
  });
}

/** Construye la cabecera de la planilla y retorna la última columna del bloque estudiante. */
export function construirEncabezadoPlanilla(hoja: ExcelJS.Worksheet): number {
  escribirTituloEstudiante(hoja);
  escribirSubcabecerasEstudiante(hoja);
  return 3;
}

function escribirCabeceraCategoriaUnica(
  hoja: ExcelJS.Worksheet,
  columna: number,
  categoria: CategoriaEvaluacion,
  paleta: PaletaCategoria
): void {
  hoja.mergeCells(1, columna, 2, columna);
  const celda = hoja.getCell(1, columna);
  celda.value = `${categoria.nombre} (${categoria.pesoPorcentaje}%)`;
  celda.fill = crearRelleno(paleta.header);
  celda.font = fontBold;
  celda.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  hoja.getCell(1, columna).border = bordeFino;
  hoja.getCell(2, columna).border = bordeMedioInferior;
}

function escribirSubcabecerasActividades(
  hoja: ExcelJS.Worksheet,
  columnaInicial: number,
  cantidad: number,
  paleta: PaletaCategoria
): number {
  let columna = columnaInicial;
  for (let indice = 0; indice < cantidad; indice++) {
    const celda = hoja.getCell(2, columna);
    celda.value = `#${indice + 1}`;
    celda.fill = crearRelleno(paleta.body);
    celda.font = fontBold;
    celda.alignment = { horizontal: 'center', vertical: 'middle' };
    celda.border = bordeMedioInferior;
    columna++;
  }
  return columna;
}

function escribirCabeceraCategoriaMultiple(
  hoja: ExcelJS.Worksheet,
  columnaInicial: number,
  categoria: CategoriaEvaluacion,
  paleta: PaletaCategoria,
  cantidadActividades: number
): number {
  const columnaDefecto = escribirSubcabecerasActividades(
    hoja,
    columnaInicial,
    cantidadActividades,
    paleta
  );
  const celdaDefecto = hoja.getCell(2, columnaDefecto);
  celdaDefecto.value = 'DEF';
  celdaDefecto.fill = crearRelleno(paleta.header);
  celdaDefecto.font = fontBold;
  celdaDefecto.alignment = { horizontal: 'center', vertical: 'middle' };
  celdaDefecto.border = bordeMedioInferior;
  if (columnaDefecto > columnaInicial) hoja.mergeCells(1, columnaInicial, 1, columnaDefecto);
  const celda = hoja.getCell(1, columnaInicial);
  celda.value = `${categoria.nombre} (${categoria.pesoPorcentaje}%)`;
  celda.fill = crearRelleno(paleta.header);
  celda.font = fontBold;
  celda.alignment = { horizontal: 'center', vertical: 'middle' };
  for (let columna = columnaInicial; columna <= columnaDefecto; columna++) {
    hoja.getCell(1, columna).border = bordeFino;
  }
  return columnaDefecto;
}

function crearInfoCategoria(
  categoria: CategoriaEvaluacion,
  paleta: PaletaCategoria,
  actividades: Actividad[],
  inicio: number,
  columnaDefecto: number
): InfoCategoria {
  const esUnica = actividades.length === 1;
  return {
    categoriaId: categoria.id,
    categoriaNombre: categoria.nombre,
    peso: categoria.pesoPorcentaje,
    colInicioActividades: inicio,
    colFinActividades: esUnica ? inicio : columnaDefecto - 1,
    colDefecto: columnaDefecto,
    actividades,
    paleta,
  };
}

function registrarCategoria(
  hoja: ExcelJS.Worksheet,
  categoria: CategoriaEvaluacion,
  actividades: Actividad[],
  columnaInicial: number,
  paleta: PaletaCategoria
): { info: InfoCategoria; siguienteColumna: number } {
  const actividadesCategoria = actividades.filter(
    (actividad) => actividad.categoriaId === categoria.id
  );
  const inicio = columnaInicial;
  const esUnica = actividadesCategoria.length === 1;

  if (esUnica) escribirCabeceraCategoriaUnica(hoja, inicio, categoria, paleta);

  const columnaDefecto = esUnica
    ? inicio
    : escribirCabeceraCategoriaMultiple(
        hoja,
        inicio,
        categoria,
        paleta,
        actividadesCategoria.length
      );

  return {
    info: crearInfoCategoria(categoria, paleta, actividadesCategoria, inicio, columnaDefecto),
    siguienteColumna: columnaDefecto + 1,
  };
}

/** Construye las columnas de categorías con sus cabeceras y metadatos. */
export function construirColumnasCategorias(
  hoja: ExcelJS.Worksheet,
  actividades: Actividad[],
  categorias: CategoriaEvaluacion[],
  columnaInicial: number
): { infoCategorias: InfoCategoria[]; columnaFinal: number } {
  const infoCategorias: InfoCategoria[] = [];
  let columna = columnaInicial;

  categorias.forEach((categoria, indice) => {
    const paleta = PALETA_CATEGORIAS[indice % PALETA_CATEGORIAS.length];
    const { info, siguienteColumna } = registrarCategoria(
      hoja,
      categoria,
      actividades,
      columna,
      paleta
    );
    infoCategorias.push(info);
    columna = siguienteColumna;
  });

  return { infoCategorias, columnaFinal: columna - 1 };
}

function escribirCabeceraMeta(hoja: ExcelJS.Worksheet, columna: number): void {
  hoja.mergeCells(1, columna, 2, columna);
  const celda = hoja.getCell(1, columna);
  celda.value = 'Meta Año';
  celda.fill = crearRelleno('FFBAE6FD');
  celda.font = fontBold;
  celda.alignment = { horizontal: 'center', vertical: 'middle' };
  hoja.getCell(1, columna).border = bordeFino;
  hoja.getCell(2, columna).border = bordeMedioInferior;
}

/** Construye la columna 'Final' (y la de meta anual cuando corresponde). */
export function construirColumnaFinal(
  hoja: ExcelJS.Worksheet,
  totalColumnasPlanilla: number,
  esUltimoPeriodo: boolean,
  referenciaMeta: number[]
): number {
  const columnaFinal = totalColumnasPlanilla + 1;
  hoja.mergeCells(1, columnaFinal, 2, columnaFinal);
  const cabecera = hoja.getCell(1, columnaFinal);
  cabecera.value = 'Final';
  cabecera.fill = crearRelleno('FFEC4899');
  cabecera.font = { ...fontBold, color: { argb: 'FFFFFFFF' } };
  cabecera.alignment = { horizontal: 'center', vertical: 'middle' };
  hoja.getCell(1, columnaFinal).border = bordeFino;
  hoja.getCell(2, columnaFinal).border = bordeMedioInferior;
  referenciaMeta[0] = -1;
  if (!esUltimoPeriodo) return columnaFinal;

  referenciaMeta[0] = columnaFinal + 1;
  escribirCabeceraMeta(hoja, referenciaMeta[0]);
  return columnaFinal;
}

/** Reexporta la fuente base para que los módulos de filas compartan el estilo. */
export { fontBase };
