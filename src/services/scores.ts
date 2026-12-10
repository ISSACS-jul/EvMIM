import type { ConfiguracionSistema } from '../types';

export interface EscalaNotas {
  minimo: number;
  maximo: number;
  aprobatoria: number;
}

export type NivelRendimiento = 'bajo' | 'basico' | 'alto' | 'superior';

export interface UmbralesRendimiento {
  maxBajo: number;
  maxBasico: number;
  maxAlto: number;
}

const PORCIENTO = 100;

export function redondearNota(valor: number): number {
  return Number(valor.toFixed(2));
}

export function obtenerEscalaNotas(config: ConfiguracionSistema): EscalaNotas {
  return {
    minimo: config.minNota,
    maximo: config.maxNota,
    aprobatoria: config.notaAprobatoria,
  };
}

export function acotarNota(valor: number, escala: EscalaNotas): number {
  return Math.min(escala.maximo, Math.max(escala.minimo, valor));
}

/**
 * Fuente única de verdad para promedios ponderados en toda la app
 * (antes duplicado en db.ts, CursoView, Planilla y excelExport).
 * `pesoTotal` se expresa en puntos porcentuales (p. ej. 60 para pesos que suman 60%).
 */
export function promedioPonderado(sumaPonderada: number, pesoTotal: number): number | null {
  if (pesoTotal <= 0) return null;
  return redondearNota(sumaPonderada / (pesoTotal / PORCIENTO));
}

export function promedio(valores: number[]): number | null {
  if (valores.length === 0) return null;
  return valores.reduce((total, valor) => total + valor, 0) / valores.length;
}

/**
 * Umbrales de rendimiento institucional con regla de respaldo consistente
 * (antes cada pantalla tenía su propio respaldo, produciendo reportes divergentes).
 */
export function obtenerUmbralesRendimiento(config: ConfiguracionSistema): UmbralesRendimiento {
  return {
    maxBajo: config.rangoBajoMax ?? redondearNota(config.notaAprobatoria - 0.1),
    maxBasico: config.rangoBasicoMax ?? redondearNota(config.notaAprobatoria + 0.9),
    maxAlto: config.rangoAltoMax ?? redondearNota(config.notaAprobatoria + 1.5),
  };
}

export function obtenerNivelRendimiento(
  nota: number,
  config: ConfiguracionSistema
): NivelRendimiento {
  const umbrales = obtenerUmbralesRendimiento(config);
  if (nota > umbrales.maxAlto) return 'superior';
  if (nota > umbrales.maxBasico) return 'alto';
  if (nota >= config.notaAprobatoria) return 'basico';
  return 'bajo';
}

export function estaAprobando(nota: number, config: ConfiguracionSistema): boolean {
  return nota >= config.notaAprobatoria;
}
