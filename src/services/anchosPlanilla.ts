import type ExcelJS from 'exceljs';

/**
 * Aplica los anchos de columna definidos en la planilla de evaluación.
 * Debe llamarse después de añadir todas las filas y celdas.
 */
export function aplicarAnchosColumna(ws: ExcelJS.Worksheet, totalColsPlanilla: number, finalCol: number, metaCol: number, sideCol1: number, sideCol2: number): void {
  // Columnas base
  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 24;
  ws.getColumn(3).width = 24;

  // Columnas de categorías (4 hasta totalColsPlanilla)
  for (let c = 4; c <= totalColsPlanilla; c++) {
    ws.getColumn(c).width = c === finalCol || c === metaCol ? 11 : 7;
  }

  // Columnas extras (firma/fecha)
  ws.getColumn(totalColsPlanilla + 1).width = 4;
  ws.getColumn(totalColsPlanilla + 2).width = 4;

  // Cuadro lateral
  ws.getColumn(sideCol1).width = 18;
  ws.getColumn(sideCol2).width = 44;

  // Altura de filas de encabezado
  ws.getRow(1).height = 22;
  ws.getRow(2).height = 20;
}