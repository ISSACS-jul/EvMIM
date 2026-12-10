import type ExcelJS from 'exceljs';
import type { Actividad, Calificacion, ConfiguracionSistema, Estudiante } from '../types';
import { bordeFino, letraColumna, fontBase, fontBold } from './estilosExcel';
import { crearRelleno, type InfoCategoria } from './cuadrosPlanilla';
import { obtenerResumenEstudiante } from './analytics';

interface ReferenciaDefecto {
  letra: string;
  peso: number;
}

function obtenerNota(
  calificaciones: Calificacion[],
  estudianteId: string,
  actividadId: string
): number | undefined {
  return calificaciones.find(
    (calificacion) =>
      calificacion.estudianteId === estudianteId && calificacion.actividadId === actividadId
  )?.nota;
}

function escribirIdentificacion(
  hoja: ExcelJS.Worksheet,
  fila: number,
  estudiante: Estudiante,
  indice: number
): void {
  const celdaNumero = hoja.getCell(fila, 1);
  celdaNumero.value = indice + 1;
  celdaNumero.fill = crearRelleno('FFFFF2CC');
  celdaNumero.font = fontBold;
  celdaNumero.alignment = { horizontal: 'center', vertical: 'middle' };
  celdaNumero.border = bordeFino;

  const celdaApellido = hoja.getCell(fila, 2);
  celdaApellido.value = estudiante.apellido || '';
  celdaApellido.font = fontBase;
  celdaApellido.alignment = { horizontal: 'left', vertical: 'middle' };
  celdaApellido.border = bordeFino;

  const celdaNombre = hoja.getCell(fila, 3);
  celdaNombre.value = estudiante.nombre || '';
  celdaNombre.font = fontBase;
  celdaNombre.alignment = { horizontal: 'left', vertical: 'middle' };
  celdaNombre.border = bordeFino;
}

function escribirNotaActividad(
  celda: ExcelJS.Cell,
  nota: number,
  notaAprobatoria: number,
  relleno?: ExcelJS.Fill
): void {
  celda.value = Number(nota.toFixed(2));
  celda.numFmt = '0.0';
  celda.font =
    nota < notaAprobatoria ? { ...fontBold, color: { argb: 'FFCC0000' } } : fontBold;
  if (relleno && nota < notaAprobatoria) celda.fill = relleno;
}

function escribirCategoriaUnica(
  hoja: ExcelJS.Worksheet,
  fila: number,
  estudiante: Estudiante,
  info: InfoCategoria,
  calificaciones: Calificacion[],
  config: ConfiguracionSistema
): void {
  const actividad = info.actividades[0];
  const nota = obtenerNota(calificaciones, estudiante.id, actividad.id);
  const celda = hoja.getCell(fila, info.colInicioActividades);
  celda.border = bordeFino;
  celda.alignment = { horizontal: 'center', vertical: 'middle' };
  celda.fill = crearRelleno(info.paleta.body);
  if (nota !== undefined) {
    escribirNotaActividad(celda, nota, config.notaAprobatoria);
  } else {
    celda.font = fontBase;
  }
}

function escribirCategoriaMultiple(
  hoja: ExcelJS.Worksheet,
  fila: number,
  estudiante: Estudiante,
  info: InfoCategoria,
  calificaciones: Calificacion[],
  config: ConfiguracionSistema
): number | undefined {
  let suma = 0;
  let cantidad = 0;
  info.actividades.forEach((actividad, indice) => {
    const nota = obtenerNota(calificaciones, estudiante.id, actividad.id);
    const celda = hoja.getCell(fila, info.colInicioActividades + indice);
    celda.border = bordeFino;
    celda.alignment = { horizontal: 'center', vertical: 'middle' };
    if (nota === undefined) {
      celda.font = fontBase;
      return;
    }
    escribirNotaActividad(celda, nota, config.notaAprobatoria, crearRelleno('FFFEE2E2'));
    suma += nota;
    cantidad++;
  });
  return cantidad > 0 ? Number((suma / cantidad).toFixed(2)) : undefined;
}

function escribirCategoria(
  hoja: ExcelJS.Worksheet,
  fila: number,
  estudiante: Estudiante,
  info: InfoCategoria,
  calificaciones: Calificacion[],
  config: ConfiguracionSistema
): ReferenciaDefecto {
  if (info.actividades.length === 1) {
    escribirCategoriaUnica(hoja, fila, estudiante, info, calificaciones, config);
    return { letra: letraColumna(info.colDefecto), peso: info.peso };
  }

  const promedio = escribirCategoriaMultiple(hoja, fila, estudiante, info, calificaciones, config);
  const inicio = letraColumna(info.colInicioActividades);
  const fin = letraColumna(info.colFinActividades);
  const celdaDefecto = hoja.getCell(fila, info.colDefecto);
  celdaDefecto.value = {
    formula: `IF(COUNT(${inicio}${fila}:${fin}${fila})=0,"",ROUND(AVERAGE(${inicio}${fila}:${fin}${fila}),1))`,
    result: promedio,
  };
  celdaDefecto.numFmt = '0.0';
  celdaDefecto.fill = crearRelleno(info.paleta.body);
  celdaDefecto.font =
    promedio !== undefined && promedio < config.notaAprobatoria
      ? { ...fontBold, color: { argb: 'FFCC0000' } }
      : fontBold;
  celdaDefecto.alignment = { horizontal: 'center', vertical: 'middle' };
  celdaDefecto.border = bordeFino;
  return { letra: letraColumna(info.colDefecto), peso: info.peso };
}

function calcularNotaFinal(
  infoCategorias: InfoCategoria[],
  calificaciones: Calificacion[],
  estudianteId: string
): number | undefined {
  let suma = 0;
  let pesoTotal = 0;
  for (const info of infoCategorias) {
    const notas = info.actividades
      .map((actividad) => obtenerNota(calificaciones, estudianteId, actividad.id))
      .filter((nota): nota is number => nota !== undefined);
    if (notas.length === 0) continue;
    const promedioCategoria = notas.reduce((total, nota) => total + nota, 0) / notas.length;
    suma += promedioCategoria * info.peso;
    pesoTotal += info.peso;
  }
  return pesoTotal > 0 ? Number((suma / pesoTotal).toFixed(2)) : undefined;
}

function construirFormulaFinal(referencias: ReferenciaDefecto[], fila: number): string {
  const celdas = referencias.map((referencia) => `${referencia.letra}${fila}`).join(',');
  const numeradores = referencias
    .map(
      (referencia) =>
        `IF(ISNUMBER(${referencia.letra}${fila}),${referencia.letra}${fila}*${referencia.peso},0)`
    )
    .join('+');
  const denominadores = referencias
    .map((referencia) => `IF(ISNUMBER(${referencia.letra}${fila}),${referencia.peso},0)`)
    .join('+');
  return `IF(COUNT(${celdas})=0,"",ROUND((${numeradores})/(${denominadores}),1))`;
}

function escribirCeldaFinal(
  hoja: ExcelJS.Worksheet,
  fila: number,
  referencias: ReferenciaDefecto[],
  columnaFinal: number,
  notaFinal: number | undefined,
  config: ConfiguracionSistema
): void {
  const celda = hoja.getCell(fila, columnaFinal);
  if (referencias.length > 0) {
    celda.value = { formula: construirFormulaFinal(referencias, fila), result: notaFinal };
  }
  celda.numFmt = '0.0';
  celda.fill = crearRelleno('FFF4E6EC');
  celda.font =
    notaFinal !== undefined && notaFinal < config.notaAprobatoria
      ? { ...fontBold, color: { argb: 'FFCC0000' } }
      : fontBold;
  celda.alignment = { horizontal: 'center', vertical: 'middle' };
  celda.border = bordeFino;
}

function escribirCeldaMeta(
  hoja: ExcelJS.Worksheet,
  fila: number,
  estudianteId: string,
  columnaMeta: number,
  config: ConfiguracionSistema
): void {
  const celda = hoja.getCell(fila, columnaMeta);
  celda.fill = crearRelleno('FFF0F9FF');
  celda.alignment = { horizontal: 'center', vertical: 'middle' };
  celda.border = bordeFino;
  const resumen = obtenerResumenEstudiante(estudianteId, undefined, 1);
  if (!resumen) return;
  if (resumen.yaAproboAnio) {
    celda.value = 'Aprobado';
    celda.font = { ...fontBold, color: { argb: 'FF047857' } };
    return;
  }
  const notaNecesaria = resumen.notaNecesariaAnio ?? 0;
  celda.value = Number(notaNecesaria.toFixed(2));
  celda.numFmt = '0.0';
  celda.font =
    notaNecesaria > config.maxNota ? { ...fontBold, color: { argb: 'FFCC0000' } } : fontBold;
}

/** Llena las filas de estudiantes con sus notas. */
export function llenarFilasEstudiantes(
  hoja: ExcelJS.Worksheet,
  estudiantes: Estudiante[],
  infoCategorias: InfoCategoria[],
  calificaciones: Calificacion[],
  columnaFinal: number,
  columnaMeta: number,
  esUltimoPeriodo: boolean,
  config: ConfiguracionSistema
): void {
  estudiantes.forEach((estudiante, indice) => {
    const fila = indice + 3;
    escribirIdentificacion(hoja, fila, estudiante, indice);
    const referencias = infoCategorias.map((info) =>
      escribirCategoria(hoja, fila, estudiante, info, calificaciones, config)
    );
    const notaFinal = calcularNotaFinal(infoCategorias, calificaciones, estudiante.id);
    escribirCeldaFinal(hoja, fila, referencias, columnaFinal, notaFinal, config);
    if (esUltimoPeriodo && columnaMeta > 0) {
      escribirCeldaMeta(hoja, fila, estudiante.id, columnaMeta, config);
    }
  });
}

function escribirFilaLateral(
  hoja: ExcelJS.Worksheet,
  fila: number,
  columnaId: number,
  columnaDescripcion: number,
  info: InfoCategoria,
  actividad: Actividad,
  indice: number
): void {
  const celdaId = hoja.getCell(fila, columnaId);
  celdaId.value = `N${indice + 1}`;
  celdaId.fill = crearRelleno(info.paleta.body);
  celdaId.font = fontBold;
  celdaId.alignment = { horizontal: 'center', vertical: 'middle' };
  celdaId.border = bordeFino;

  const celdaDescripcion = hoja.getCell(fila, columnaDescripcion);
  celdaDescripcion.value = actividad.descripcion
    ? `${actividad.titulo} — ${actividad.descripcion}`
    : actividad.titulo;
  celdaDescripcion.font = fontBase;
  celdaDescripcion.alignment = { horizontal: 'left', vertical: 'middle' };
  celdaDescripcion.border = bordeFino;
}

function escribirCabeceraLateral(
  hoja: ExcelJS.Worksheet,
  fila: number,
  columnaId: number,
  columnaDescripcion: number,
  info: InfoCategoria
): void {
  const celdaCategoria = hoja.getCell(fila, columnaId);
  celdaCategoria.value = info.categoriaNombre;
  celdaCategoria.fill = crearRelleno(info.paleta.header);
  celdaCategoria.font = fontBold;
  celdaCategoria.alignment = { horizontal: 'center', vertical: 'middle' };
  celdaCategoria.border = bordeFino;

  const celdaTitulo = hoja.getCell(fila, columnaDescripcion);
  celdaTitulo.value = 'Descripcion';
  celdaTitulo.fill = crearRelleno(info.paleta.header);
  celdaTitulo.font = fontBold;
  celdaTitulo.alignment = { horizontal: 'center', vertical: 'middle' };
  celdaTitulo.border = bordeFino;
}

/** Construye el cuadro lateral derecho: categorías y descripción de notas. */
export function construirCuadroLateral(
  hoja: ExcelJS.Worksheet,
  infoCategorias: InfoCategoria[],
  columnaId: number,
  columnaDescripcion: number
): number {
  let fila = 2;
  for (const info of infoCategorias) {
    escribirCabeceraLateral(hoja, fila, columnaId, columnaDescripcion, info);
    fila++;
    info.actividades.forEach((actividad, indice) => {
      escribirFilaLateral(hoja, fila, columnaId, columnaDescripcion, info, actividad, indice);
      fila++;
    });
    fila++;
  }
  return fila;
}
