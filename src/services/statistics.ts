/**
 * Estadística descriptiva usada por los gráficos de analytics (antes incrustada en
 * Charts.tsx). Funciones puras para que puedan ser testeadas.
 */

const MULTIPLICADOR_IQR = 1.5;

/** Cuantil de interpolación lineal (método R-7, mismo que Excel/NumPy). La entrada debe estar ordenada. */
export function cuantil(valoresOrdenados: number[], q: number): number {
  if (valoresOrdenados.length === 0) return 0;
  const posicion = (valoresOrdenados.length - 1) * q;
  const base = Math.floor(posicion);
  const resto = posicion - base;
  const siguiente = valoresOrdenados[base + 1];
  if (resto === 0 || siguiente === undefined) return valoresOrdenados[base];
  return valoresOrdenados[base] + resto * (siguiente - valoresOrdenados[base]);
}

export interface ResumenBoxPlot {
  bigoteInferior: number;
  q1: number;
  mediana: number;
  q3: number;
  bigoteSuperior: number;
  atipicos: number[];
}

/** Resumen Tukey box-plot: cuartiles más 1.5·IQR bigotes y valores atípicos. */
export function calcularBoxPlot(valores: number[]): ResumenBoxPlot | null {
  if (valores.length === 0) return null;
  const ordenados = [...valores].sort((a, b) => a - b);
  const q1 = cuantil(ordenados, 0.25);
  const mediana = cuantil(ordenados, 0.5);
  const q3 = cuantil(ordenados, 0.75);
  const iqr = q3 - q1;
  const limiteInferior = q1 - MULTIPLICADOR_IQR * iqr;
  const limiteSuperior = q3 + MULTIPLICADOR_IQR * iqr;

  const dentroDeBigotes = ordenados.filter(
    (valor) => valor >= limiteInferior && valor <= limiteSuperior
  );
  const atipicos = ordenados.filter(
    (valor) => valor < limiteInferior || valor > limiteSuperior
  );

  return {
    bigoteInferior: dentroDeBigotes[0] ?? mediana,
    q1,
    mediana,
    q3,
    bigoteSuperior: dentroDeBigotes[dentroDeBigotes.length - 1] ?? mediana,
    atipicos,
  };
}
