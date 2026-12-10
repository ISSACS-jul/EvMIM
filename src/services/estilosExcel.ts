import type ExcelJS from 'exceljs';

// Bordes
export const bordeFino: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF334155' } },
  left: { style: 'thin', color: { argb: 'FF334155' } },
  bottom: { style: 'thin', color: { argb: 'FF334155' } },
  right: { style: 'thin', color: { argb: 'FF334155' } },
};

export const bordeMedioInferior: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF334155' } },
  left: { style: 'thin', color: { argb: 'FF334155' } },
  bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
  right: { style: 'thin', color: { argb: 'FF334155' } },
};

// Letras de columna
export function letraColumna(col1Based: number): string {
  let temp = col1Based;
  let letter = '';
  while (temp > 0) {
    const rem = (temp - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    temp = Math.floor((temp - 1) / 26);
  }
  return letter;
}

// Paleta pastel inspirada en la planilla de referencia para fácil lectura
export const PALETA_CATEGORIAS = [
  { header: 'FFB4C6E7', body: 'FFD9E1F2' }, // Azul acero suave
  { header: 'FFD9D2E9', body: 'FFEFEBF7' }, // Lavanda / Lila
  { header: 'FFEAD1DC', body: 'FFF4E6EC' }, // Rosa pastel
  { header: 'FFF9CB9C', body: 'FFFCE5CD' }, // Durazno / Naranja claro
  { header: 'FFB6D7A8', body: 'FFD9EAD3' }, // Verde menta suave
  { header: 'FFA2C4C9', body: 'FFD0E0E3' }, // Turquesa suave
];

// Fuente base
export const fontBase: Partial<ExcelJS.Font> = { name: 'Arial', size: 10, color: { argb: 'FF0F172A' } };

// Fuente en negrita
export const fontBold: Partial<ExcelJS.Font> = { ...fontBase, bold: true };